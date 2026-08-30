import { createContext, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  GoogleAuthProvider,
  RecaptchaVerifier,
  getAdditionalUserInfo,
  getRedirectResult,
  onAuthStateChanged,
  signInWithPhoneNumber,
  signInWithPopup,
  signInWithRedirect,
  signOut as fbSignOut,
  updateProfile,
  type ConfirmationResult,
  type User,
} from "firebase/auth";
import { auth, isDemo } from "@/services/firebase";
import { ensureUserDirectory, getUserRole } from "@/lib/roles";
import { setCustomerFields } from "@/lib/customers";
import { toE164 } from "@/lib/phone";
import type { Role } from "@/types";

export interface AuthContextValue {
  user: User | null;
  role: Role;
  /** True until the first auth state callback resolves. */
  loading: boolean;
  demo: boolean;
  /** The verified mobile on the account, if they signed in by phone. */
  phone: string | null;
  /** Sends the SMS. Resolves once the code is on its way. */
  sendOtp: (mobile: string) => Promise<void>;
  /** Verifies the code. `isNewUser` tells the UI whether to ask for a name. */
  confirmOtp: (code: string) => Promise<{ isNewUser: boolean }>;
  /** Throws away a pending verification so the next attempt starts clean. */
  cancelOtp: () => void;
  signInWithGoogle: () => Promise<{ isNewUser: boolean }>;
  /** Stores the display name for accounts that arrive without one. */
  saveName: (name: string) => Promise<void>;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

/** Firebase requires a reCAPTCHA container in the DOM before it will send an SMS. */
const RECAPTCHA_ID = "recaptcha-container";

/**
 * Skips the reCAPTCHA challenge so a console-configured test number can be
 * used without one. Double-guarded: `import.meta.env.DEV` is false in every
 * production build, so this cannot ship even if the flag is left set.
 * Real numbers still fail here — Firebase only honours it for test numbers.
 */
const AUTH_TEST_MODE = import.meta.env.DEV && import.meta.env.VITE_AUTH_TEST === "1";

/**
 * signInWithPhoneNumber can hang indefinitely — an unsolvable reCAPTCHA
 * challenge, or a provider that is not switched on, both leave the promise
 * pending rather than rejecting. Without a deadline the button spins forever.
 */
const SEND_TIMEOUT_MS = 40_000;

class OtpTimeout extends Error {
  constructor() {
    super("otp-timeout");
    this.name = "OtpTimeout";
  }
}

function withDeadline<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new OtpTimeout()), ms);
    p.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      (e) => {
        clearTimeout(timer);
        reject(e);
      },
    );
  });
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<Role>("customer");
  const [loading, setLoading] = useState(!isDemo());

  const verifier = useRef<RecaptchaVerifier | null>(null);
  const confirmation = useRef<ConfirmationResult | null>(null);

  useEffect(() => {
    if (isDemo()) {
      setLoading(false);
      return;
    }
    // Completes a redirect sign-in started before the page navigated away.
    void getRedirectResult(auth())
      .then((cred) => {
        if (cred?.user) void ensureUserDirectory(cred.user);
      })
      .catch((e) => console.warn("Redirect sign-in did not complete", e));

    let alive = true;
    const unsub = onAuthStateChanged(auth(), async (u) => {
      if (!alive) return;
      setUser(u);
      if (u) {
        const r = await getUserRole(u.uid, u.email);
        if (!alive) return;
        setRole(r);
        void ensureUserDirectory(u);
      } else {
        setRole("customer");
      }
      setLoading(false);
    });
    return () => {
      alive = false;
      unsub();
    };
  }, []);

  /** A stale verifier silently refuses to send again, so it is torn down after every use. */
  const clearVerifier = useCallback(() => {
    try {
      verifier.current?.clear();
    } catch {
      /* already gone */
    }
    verifier.current = null;
    document.getElementById(RECAPTCHA_ID)?.remove();
  }, []);

  const getVerifier = useCallback(() => {
    clearVerifier();
    if (AUTH_TEST_MODE) {
      // Firebase still wants a verifier object, but will not challenge with it.
      auth().settings.appVerificationDisabledForTesting = true;
    }
    const host = document.createElement("div");
    host.id = RECAPTCHA_ID;
    document.body.appendChild(host);
    verifier.current = new RecaptchaVerifier(auth(), host, { size: "invisible" });
    return verifier.current;
  }, [clearVerifier]);

  const sendOtp = useCallback(
    async (mobile: string) => {
      if (isDemo()) throw new Error("Preview mode — no SMS is sent.");
      try {
        confirmation.current = await withDeadline(
          signInWithPhoneNumber(auth(), toE164(mobile), getVerifier()),
          SEND_TIMEOUT_MS,
        );
      } catch (e) {
        // Firebase will not reuse a verifier that failed; drop it or every
        // subsequent attempt fails too.
        clearVerifier();
        throw e;
      }
    },
    [getVerifier, clearVerifier],
  );

  const confirmOtp = useCallback(async (code: string) => {
    if (!confirmation.current) throw new Error("That code has expired. Send a new one.");
    const cred = await confirmation.current.confirm(code.trim());
    confirmation.current = null;
    clearVerifier();
    const isNewUser = !!getAdditionalUserInfo(cred)?.isNewUser;
    await ensureUserDirectory(cred.user);
    return { isNewUser };
  }, [clearVerifier]);

  const cancelOtp = useCallback(() => {
    confirmation.current = null;
    clearVerifier();
  }, [clearVerifier]);

  const signInWithGoogle = useCallback(async () => {
    if (isDemo()) throw new Error("Preview mode — sign-in is disabled.");
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });

    try {
      const cred = await signInWithPopup(auth(), provider);
      await ensureUserDirectory(cred.user);
      return { isNewUser: !!getAdditionalUserInfo(cred)?.isNewUser };
    } catch (e) {
      const code = e instanceof Error ? e.message.match(/auth\/([a-z-]+)/)?.[1] : null;
      // In-app browsers — WhatsApp and Instagram especially — block popups.
      // Redirect works there, and navigates away, so nothing after this runs.
      if (code === "popup-blocked" || code === "operation-not-supported-in-this-environment") {
        await signInWithRedirect(auth(), provider);
        return { isNewUser: false };
      }
      throw e;
    }
  }, []);

  const saveName = useCallback(async (name: string) => {
    const current = auth().currentUser;
    const trimmed = name.trim();
    if (!current || !trimmed) return;
    await updateProfile(current, { displayName: trimmed });
    await setCustomerFields(current.uid, { name: trimmed });
    // updateProfile does not re-fire onAuthStateChanged, so push it ourselves.
    setUser({ ...current, displayName: trimmed } as User);
  }, []);

  const signOut = useCallback(async () => {
    cancelOtp();
    await fbSignOut(auth());
  }, [cancelOtp]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      role,
      loading,
      demo: isDemo(),
      phone: user?.phoneNumber ?? null,
      sendOtp,
      confirmOtp,
      cancelOtp,
      signInWithGoogle,
      saveName,
      signOut,
    }),
    [user, role, loading, sendOtp, confirmOtp, cancelOtp, signInWithGoogle, saveName, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
