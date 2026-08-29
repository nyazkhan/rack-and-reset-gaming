import { useState } from "react";
import { Button, Chip, Modal, TextField } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";

export function AuthModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError("");
    if (!email.trim() || password.length < 6) {
      setError("Enter your email and a password of at least 6 characters.");
      return;
    }
    if (mode === "signup" && !name.trim()) {
      setError("Add your name so staff know who booked.");
      return;
    }
    setBusy(true);
    try {
      if (mode === "signup") await signUp(name, email, password);
      else await signIn(email, password);
      onClose();
      setPassword("");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Sign in failed";
      setError(msg.replace(/^Firebase:\s*/, "").replace(/\(auth\/[^)]+\)\.?/, "").trim());
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={mode === "login" ? "Welcome back" : "Create an account"}>
      <div className="row gap-8" style={{ marginBottom: 16 }}>
        <Chip active={mode === "login"} onClick={() => setMode("login")}>
          Log in
        </Chip>
        <Chip active={mode === "signup"} onClick={() => setMode("signup")}>
          Sign up
        </Chip>
      </div>

      <form
        className="form-grid"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        {mode === "signup" && (
          <TextField
            label="Name"
            value={name}
            autoComplete="name"
            onChange={(e) => setName(e.target.value)}
          />
        )}
        <TextField
          label="Email"
          type="email"
          value={email}
          autoComplete="email"
          onChange={(e) => setEmail(e.target.value)}
        />
        <TextField
          label="Password"
          type="password"
          value={password}
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          onChange={(e) => setPassword(e.target.value)}
          error={error}
        />
        <Button type="submit" block disabled={busy}>
          {busy ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}
        </Button>
      </form>

      <p className="field__hint" style={{ textAlign: "center", marginTop: 12 }}>
        We only use your email to hold your booking and send you a receipt.
      </p>
    </Modal>
  );
}
