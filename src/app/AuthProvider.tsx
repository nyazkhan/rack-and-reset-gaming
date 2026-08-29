import { createContext, useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { auth, isDemo } from "@/services/firebase";
import { ensureUserDirectory, getUserRole } from "@/lib/roles";
import type { Role } from "@/types";

export interface AuthContextValue {
  user: User | null;
  role: Role;
  /** True until the first auth state callback resolves. */
  loading: boolean;
  demo: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<Role>("customer");
  const [loading, setLoading] = useState(!isDemo());

  useEffect(() => {
    if (isDemo()) {
      setLoading(false);
      return;
    }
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

  const signIn = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth(), email.trim(), password);
  }, []);

  const signUp = useCallback(async (name: string, email: string, password: string) => {
    const cred = await createUserWithEmailAndPassword(auth(), email.trim(), password);
    const display = name.trim();
    if (display) await updateProfile(cred.user, { displayName: display });
    await ensureUserDirectory(cred.user);
  }, []);

  const signOut = useCallback(async () => {
    await fbSignOut(auth());
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, role, loading, demo: isDemo(), signIn, signUp, signOut }),
    [user, role, loading, signIn, signUp, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
