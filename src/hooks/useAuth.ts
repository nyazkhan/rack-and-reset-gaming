import { useContext } from "react";
import { AuthContext } from "@/app/AuthProvider";
import type { AuthContextValue } from "@/app/AuthProvider";

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
