import type { HTMLAttributes, ReactNode } from "react";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "elevated" | "interactive";
  flush?: boolean;
  children: ReactNode;
}

export function Card({ variant = "default", flush, className = "", children, ...rest }: CardProps) {
  const cls = [
    "card",
    variant !== "default" && `card--${variant}`,
    flush && "card--flush",
    className,
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <div className={cls} {...rest}>
      {children}
    </div>
  );
}
