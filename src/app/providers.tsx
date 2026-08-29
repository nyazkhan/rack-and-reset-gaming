import type { ReactNode } from "react";
import { ThemeProvider } from "@/themes/ThemeProvider";
import { AuthProvider } from "./AuthProvider";
import { ToastProvider } from "@/components/ui";
import { VenueSettingsProvider } from "./VenueSettingsProvider";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <AuthProvider>
        <VenueSettingsProvider>
          <ToastProvider>{children}</ToastProvider>
        </VenueSettingsProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
