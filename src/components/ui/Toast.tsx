import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";

type Tone = "ok" | "error" | "info";
interface ToastItem {
  id: number;
  text: string;
  tone: Tone;
}

interface ToastApi {
  toast: (text: string, tone?: Tone) => void;
  error: (e: unknown) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const seq = useRef(0);

  const toast = useCallback((text: string, tone: Tone = "info") => {
    const id = ++seq.current;
    setItems((prev) => [...prev, { id, text, tone }]);
    setTimeout(() => setItems((prev) => prev.filter((t) => t.id !== id)), 4200);
  }, []);

  const error = useCallback(
    (e: unknown) => {
      const msg =
        e instanceof Error ? e.message : typeof e === "string" ? e : "Something went wrong";
      toast(msg.replace(/^Firebase:\s*/, ""), "error");
    },
    [toast],
  );

  const api = useMemo(() => ({ toast, error }), [toast, error]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      {items.length > 0 &&
        createPortal(
          <div className="toasts" role="status" aria-live="polite">
            {items.map((t) => (
              <div key={t.id} className={`toast${t.tone === "info" ? "" : ` toast--${t.tone}`}`}>
                {t.text}
              </div>
            ))}
          </div>,
          document.body,
        )}
    </ToastContext.Provider>
  );
}
