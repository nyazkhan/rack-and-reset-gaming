import type { ReactNode } from "react";
import { useTheme } from "@/hooks/useTheme";
import { PublicNav } from "./PublicNav";
import { Footer } from "./Footer";
import { DemoBanner } from "./DemoBanner";

/** Public site shell. Sidebar themes wrap in a grid; the rest stack vertically. */
export function MarketingLayout({
  children,
  onSignIn,
}: {
  children: ReactNode;
  onSignIn: () => void;
}) {
  const { theme } = useTheme();
  const sidebar = theme.layout.publicNav === "sidebar-left";

  const body = (
    <>
      <main className="app__main" id="top">
        {children}
      </main>
      <Footer />
    </>
  );

  if (sidebar) {
    return (
      <div className="shell--sidebar">
        <PublicNav onSignIn={onSignIn} />
        <div className="app">
          <DemoBanner />
          {body}
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <DemoBanner />
      <PublicNav onSignIn={onSignIn} />
      {body}
    </div>
  );
}
