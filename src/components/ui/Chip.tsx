import type { ButtonHTMLAttributes, ReactNode } from "react";

export interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  size?: "md" | "sm";
  children: ReactNode;
}

export function Chip({ active, size = "md", className = "", children, ...rest }: ChipProps) {
  const cls = ["chip", size === "sm" && "chip--sm", active && "is-on", className]
    .filter(Boolean)
    .join(" ");
  return (
    <button type="button" className={cls} aria-pressed={active} {...rest}>
      {children}
    </button>
  );
}
