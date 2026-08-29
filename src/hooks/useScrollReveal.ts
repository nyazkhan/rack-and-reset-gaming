import { useEffect } from "react";

/** Fades sections in as they enter the viewport; a no-op under reduced motion. */
export function useScrollReveal(deps: unknown[] = []) {
  useEffect(() => {
    const targets = document.querySelectorAll<HTMLElement>(".sec > .wrap > *, .hero__grid > *");
    if (!targets.length) return;

    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      targets.forEach((t) => t.classList.add("rev", "is-in"));
      return;
    }

    targets.forEach((t, i) => {
      t.classList.add("rev");
      t.style.transitionDelay = `${Math.min(i % 6, 5) * 70}ms`;
    });

    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("is-in");
            io.unobserve(en.target);
          }
        }),
      { threshold: 0.12 },
    );
    targets.forEach((t) => io.observe(t));
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
