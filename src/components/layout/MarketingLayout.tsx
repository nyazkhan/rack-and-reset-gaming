import type { ReactNode } from "react";
import { PublicNav } from "./PublicNav";
import { Footer } from "./Footer";
import { DemoBanner } from "./DemoBanner";

export function MarketingLayout({
  children,
  onSignIn,
}: {
  children: ReactNode;
  onSignIn: () => void;
}) {
  return (
    <div className="app">
      <DemoBanner />
      <PublicNav onSignIn={onSignIn} />
      <main className="app__main" id="top">
        {children}
      </main>
      <Footer />
    </div>
  );
}
