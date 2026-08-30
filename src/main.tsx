import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "@/app/App";

import "@/styles/tokens.css";
import "@/styles/base.css";
import "@/components/ui/ui.css";
import "@/components/layout/layout.css";
import "@/styles/marketing.css";
import "@/styles/dashboard.css";
import "@/styles/counter.css";
import "@/styles/kitchen.css";
import "@/styles/print.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
