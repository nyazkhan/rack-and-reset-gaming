import { useCallback, useEffect, useRef, useState } from "react";
import { Button, Modal } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import { PHONE_SIGN_IN_ENABLED } from "@/lib/constants";
import {
  COUNTRY_CODE,
  OTP_LENGTH,
  RESEND_AFTER,
  digitsOnly,
  formatE164,
  formatMobile,
  isValidMobile,
} from "@/lib/phone";

type Step = "start" | "otp" | "name";

/** Firebase errors are unreadable; say what the person can actually do. */
function friendlyAuthError(e: unknown): string {
  const raw = e instanceof Error ? e.message : String(e);
  if (raw === "otp-timeout") {
    return "The code is taking too long to send. Check your connection and try again, or call the venue to book.";
  }
  // `operation-not-allowed` covers two very different causes. Firebase puts the
  // real reason in the message text, so split them apart — "provider is off"
  // and "we are not allowed to text this country" need different fixes.
  if (/region/i.test(raw)) {
    return "We can't send codes to this country yet. Sign in with Google, or call the venue to book.";
  }
  const code = raw.match(/auth\/([a-z-]+)/)?.[1];
  switch (code) {
    case "invalid-phone-number":
      return "That number doesn't look right. Check the 10 digits and try again.";
    case "invalid-verification-code":
      return "That code isn't right. Check the SMS and try again.";
    case "code-expired":
      return "That code has expired. Send a new one.";
    case "too-many-requests":
      return "Too many attempts from this device. Wait a few minutes and try again.";
    case "quota-exceeded":
      return "We can't send codes right now. Please call the venue to book.";
    case "popup-closed-by-user":
    case "cancelled-popup-request":
      return "";
    case "popup-blocked":
      return "Your browser blocked the sign-in window. Allow pop-ups for this site, or use your mobile number instead.";
    case "account-exists-with-different-credential":
      return "You've signed in before with a different method. Use your mobile number instead.";
    case "network-request-failed":
      return "No connection. Check your network and try again.";
    case "operation-not-allowed":
      return "This sign-in method isn't switched on yet. Please call the venue to book.";
    default: {
      const cleaned = raw.replace(/^Firebase:\s*/, "").replace(/\(auth\/[^)]+\)\.?/, "").trim();
      // Never surface a bare "Error" — say something, and keep the code for support.
      if (!cleaned || cleaned.toLowerCase() === "error") {
        return code
          ? `Sign-in failed (${code}). Try again, or call the venue to book.`
          : "Sign-in failed. Try again, or call the venue to book.";
      }
      return cleaned;
    }
  }
}

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62Z"/>
      <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18Z"/>
      <path fill="#FBBC05" d="M3.97 10.72a5.4 5.4 0 0 1 0-3.44V4.95H.96a9 9 0 0 0 0 8.1l3.01-2.33Z"/>
      <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58C13.46.9 11.43 0 9 0A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58Z"/>
    </svg>
  );
}

/** Six boxes with auto-advance, paste, and backspace that steps back. */
function OtpInput({
  value,
  onChange,
  onComplete,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  onComplete: (v: string) => void;
  disabled?: boolean;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    refs.current[0]?.focus();
  }, []);

  const set = (next: string) => {
    const clean = next.replace(/\D/g, "").slice(0, OTP_LENGTH);
    onChange(clean);
    if (clean.length === OTP_LENGTH) onComplete(clean);
    else refs.current[clean.length]?.focus();
  };

  return (
    <div className="otp" role="group" aria-label={`${OTP_LENGTH}-digit code`}>
      {Array.from({ length: OTP_LENGTH }, (_, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          className="otp__box"
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={1}
          disabled={disabled}
          aria-label={`Digit ${i + 1}`}
          value={value[i] ?? ""}
          onChange={(e) => {
            const d = e.target.value.replace(/\D/g, "");
            if (!d) return;
            set(value.slice(0, i) + d + value.slice(i + 1));
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace") {
              e.preventDefault();
              if (value[i]) set(value.slice(0, i));
              else if (i > 0) {
                set(value.slice(0, i - 1));
                refs.current[i - 1]?.focus();
              }
            }
            if (e.key === "ArrowLeft" && i > 0) refs.current[i - 1]?.focus();
            if (e.key === "ArrowRight" && i < OTP_LENGTH - 1) refs.current[i + 1]?.focus();
          }}
          onPaste={(e) => {
            e.preventDefault();
            set(e.clipboardData.getData("text"));
          }}
        />
      ))}
    </div>
  );
}

export function AuthModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { sendOtp, confirmOtp, cancelOtp, signInWithGoogle, saveName, demo } = useAuth();

  const [step, setStep] = useState<Step>("start");
  const [mobile, setMobile] = useState("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);

  const reset = useCallback(() => {
    setStep("start");
    setCode("");
    setName("");
    setError("");
    setBusy(false);
    setSecondsLeft(0);
  }, []);

  useEffect(() => {
    if (open) reset();
    else cancelOtp();
  }, [open, reset, cancelOtp]);

  // Resend cooldown.
  useEffect(() => {
    if (secondsLeft <= 0) return;
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [secondsLeft]);

  const send = useCallback(
    async (resend = false) => {
      if (!isValidMobile(mobile)) {
        setError("Enter a 10-digit Indian mobile number.");
        return;
      }
      setBusy(true);
      setError("");
      try {
        await sendOtp(mobile);
        setStep("otp");
        setCode("");
        setSecondsLeft(RESEND_AFTER);
      } catch (e) {
        setError(friendlyAuthError(e) || (resend ? "Could not resend. Try again." : ""));
      } finally {
        setBusy(false);
      }
    },
    [mobile, sendOtp],
  );

  const verify = useCallback(
    async (value: string) => {
      setBusy(true);
      setError("");
      try {
        const { isNewUser } = await confirmOtp(value);
        if (isNewUser) setStep("name");
        else onClose();
      } catch (e) {
        setError(friendlyAuthError(e));
        setCode("");
      } finally {
        setBusy(false);
      }
    },
    [confirmOtp, onClose],
  );

  const google = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      // Google always supplies a display name, so there is nothing left to ask.
      await signInWithGoogle();
      onClose();
    } catch (e) {
      setError(friendlyAuthError(e));
    } finally {
      setBusy(false);
    }
  }, [signInWithGoogle, onClose]);

  const finishName = useCallback(async () => {
    if (!name.trim()) {
      setError("Tell us what to call you.");
      return;
    }
    setBusy(true);
    try {
      await saveName(name);
      onClose();
    } catch (e) {
      setError(friendlyAuthError(e));
    } finally {
      setBusy(false);
    }
  }, [name, saveName, onClose]);

  const titles: Record<Step, string> = {
    start: "Sign in to book",
    otp: "Enter the code",
    name: "One last thing",
  };

  return (
    <Modal open={open} onClose={onClose} title={titles[step]}>
      {demo && (
        <p className="field__hint" style={{ marginTop: -8, marginBottom: 16 }}>
          Preview mode — sign-in is disabled here.
        </p>
      )}

      {step === "start" && (
        <>
          <button
            // Google's branding guidance requires a neutral ground behind the
            // coloured mark, so this stays outlined even when it is the only
            // action; the size is what makes it read as primary.
            className={`btn btn--ghost btn--block google-btn${PHONE_SIGN_IN_ENABLED ? "" : " btn--lg"}`}
            disabled={busy}
            onClick={() => void google()}
          >
            <GoogleMark />
            Continue with Google
          </button>

          {!PHONE_SIGN_IN_ENABLED && error && (
            <p className="field__error" style={{ textAlign: "center", marginTop: 12 }} role="alert">
              {error}
            </p>
          )}

          {PHONE_SIGN_IN_ENABLED && (
            <>
          <div className="or">
            <span>or</span>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
          >
            <label className="field__label" htmlFor="auth-mobile">
              Mobile number
            </label>
            <div className={`phone-field${error ? " is-error" : ""}`}>
              <span className="phone-field__cc">{COUNTRY_CODE}</span>
              <input
                id="auth-mobile"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="98765 43210"
                value={formatMobile(mobile)}
                aria-invalid={!!error}
                onChange={(e) => {
                  setMobile(digitsOnly(e.target.value));
                  setError("");
                }}
              />
            </div>
            {error ? (
              <p className="field__error">{error}</p>
            ) : (
              <p className="field__hint">We'll text you a {OTP_LENGTH}-digit code. No password needed.</p>
            )}

            <Button type="submit" block style={{ marginTop: 16 }} disabled={busy || !isValidMobile(mobile)}>
              {busy ? "Sending…" : "Send code"}
            </Button>
          </form>
            </>
          )}

          <p className="field__hint" style={{ textAlign: "center", marginTop: 16 }}>
            {PHONE_SIGN_IN_ENABLED
              ? "We only use your number to hold your booking and tell you when food is ready."
              : "We only use your account to hold your booking and send you a receipt. We'll ask for a mobile number when you book."}
          </p>
        </>
      )}

      {step === "otp" && (
        <>
          <p className="sub" style={{ fontSize: 14, marginTop: -8, marginBottom: 20 }}>
            Sent to <b style={{ color: "var(--text)" }}>{formatE164(mobile)}</b>.{" "}
            <button
              className="link-btn"
              onClick={() => {
                cancelOtp();
                setStep("start");
                setError("");
              }}
            >
              Change
            </button>
          </p>

          <OtpInput value={code} onChange={setCode} onComplete={(v) => void verify(v)} disabled={busy} />

          {error && (
            <p className="field__error" style={{ textAlign: "center", marginTop: 12 }} role="alert">
              {error}
            </p>
          )}

          <Button
            block
            style={{ marginTop: 20 }}
            disabled={busy || code.length < OTP_LENGTH}
            onClick={() => void verify(code)}
          >
            {busy ? "Checking…" : "Verify and continue"}
          </Button>

          <p className="field__hint" style={{ textAlign: "center", marginTop: 14 }}>
            {secondsLeft > 0 ? (
              <>Didn't get it? Resend in {secondsLeft}s</>
            ) : (
              <button className="link-btn" disabled={busy} onClick={() => void send(true)}>
                Resend code
              </button>
            )}
          </p>
        </>
      )}

      {step === "name" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void finishName();
          }}
        >
          <p className="sub" style={{ fontSize: 14, marginTop: -8, marginBottom: 18 }}>
            Your number is verified. What should we put on the booking?
          </p>
          <label className="field__label" htmlFor="auth-name">
            Your name
          </label>
          <input
            id="auth-name"
            autoFocus
            autoComplete="name"
            placeholder="e.g. Rohan"
            value={name}
            aria-invalid={!!error}
            onChange={(e) => {
              setName(e.target.value);
              setError("");
            }}
          />
          {error && <p className="field__error">{error}</p>}
          <Button type="submit" block style={{ marginTop: 16 }} disabled={busy}>
            {busy ? "Saving…" : "Done"}
          </Button>
        </form>
      )}
    </Modal>
  );
}
