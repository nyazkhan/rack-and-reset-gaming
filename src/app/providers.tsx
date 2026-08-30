import type { ReactNode } from "react";
import { AuthProvider } from "./AuthProvider";
import { CartProvider } from "./CartProvider";
import { ToastProvider } from "@/components/ui";
import { VenueSettingsProvider } from "./VenueSettingsProvider";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <VenueSettingsProvider>
        <ToastProvider>
          <CartProvider>{children}</CartProvider>
        </ToastProvider>
      </VenueSettingsProvider>
    </AuthProvider>
  );
}
