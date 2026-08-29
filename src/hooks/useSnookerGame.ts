import { useCallback, useEffect, useRef, useState } from "react";
import { useTheme } from "./useTheme";

const W = 600;
const H = 320;
const R = 7;
const LEFT = 22;
const TOP = 22;
const RIGHT = 578;
const BOT = 298;
/** Pocket radius. */
const PR = 14;

const POCKETS: [number, number][] = [
  [LEFT, TOP],
  [RIGHT, TOP],
  [LEFT, BOT],
  [RIGHT, BOT],
  [300, TOP - 5],
  [300, BOT + 5],
];

const BALL = {
  red: "#C8452F",
  yellow: "#E0B33C",
  green: "#2F8F5B",
  brown: "#8A5A33",
  blue: "#3E6FB0",
  pink: "#D98CA0",
  black: "#1A1A1A",
  cue: "#F2EDE0",
};

interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  c: string;
  cue: boolean;
  dead: boolean;
}

const mk = (x: number, y: number, c: string, cue = false): Ball => ({
  x, y, vx: 0, vy: 0, c, cue, dead: false,
});

export interface SnookerGame {
  canvasRef: React.RefObject<HTMLCanvasElement>;
  potted: number;
  /** False until the player takes their first shot — drives the hint overlay. */
  hasShot: boolean;
  rerack: () => void;
}

/**
 * The playable snooker table from the original hero, as a hook.
 * Physics run in a ref-held loop so React never re-renders per frame; only the
 * pot counter and the first-shot flag surface as state.
 */
export function useSnookerGame(): SnookerGame {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [potted, setPotted] = useState(0);
  const [hasShot, setHasShot] = useState(false);

  const balls = useRef<Ball[]>([]);
  const aim = useRef<{ x: number; y: number } | null>(null);
  const potRef = useRef(0);
  const { theme } = useTheme();
  const felt = theme.tokens.colors.felt ?? "#1E7A4E";
  const feltDeep = theme.tokens.colors.feltDeep ?? "#114A2F";
  const wood = theme.tokens.colors.wood ?? "#4A2E1B";

  const rack = useCallback(() => {
    const b: Ball[] = [
      mk(150, 160, BALL.cue, true),
      mk(161, 206, BALL.yellow),
      mk(161, 114, BALL.green),
      mk(161, 160, BALL.brown),
      mk(300, 160, BALL.blue),
      mk(439, 160, BALL.pink),
      mk(531, 160, BALL.black),
    ];
    for (let i = 0; i < 5; i++) {
      for (let j = 0; j <= i; j++) {
        b.push(mk(452 + i * 12.4, 160 + (j - i / 2) * 14.6, BALL.red));
      }
    }
    balls.current = b;
    potRef.current = 0;
    setPotted(0);
  }, []);

  const rerack = useCallback(() => {
    rack();
    setHasShot(false);
  }, [rack]);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = W * dpr;
    cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (!balls.current.length) rack();

    const cueBall = () => balls.current.find((b) => b.cue);
    const settled = () => balls.current.every((b) => b.dead || (b.vx === 0 && b.vy === 0));

    function respot() {
      const c = cueBall();
      if (!c) return;
      c.dead = false;
      c.vx = c.vy = 0;
      c.x = 150;
      c.y = 160;
      let guard = 0;
      while (
        balls.current.some(
          (b) => b !== c && !b.dead && (b.x - c.x) ** 2 + (b.y - c.y) ** 2 < (2 * R + 1) ** 2,
        ) &&
        guard++ < 50
      ) {
        c.y += 6;
        if (c.y > BOT - R) {
          c.y = TOP + R + 4;
          c.x -= 10;
        }
      }
    }

    function step() {
      for (const b of balls.current) {
        if (b.dead) continue;
        b.x += b.vx;
        b.y += b.vy;
        b.vx *= 0.988;
        b.vy *= 0.988;
        if (Math.abs(b.vx) < 0.02) b.vx = 0;
        if (Math.abs(b.vy) < 0.02) b.vy = 0;

        let sunk = b.x < LEFT - 4 || b.x > RIGHT + 4 || b.y < TOP - 4 || b.y > BOT + 4;
        if (!sunk) {
          for (const [px, py] of POCKETS) {
            const dx = b.x - px;
            const dy = b.y - py;
            if (dx * dx + dy * dy < (PR - 2) * (PR - 2)) {
              sunk = true;
              break;
            }
          }
        }
        if (sunk) {
          b.dead = true;
          if (b.cue) {
            setTimeout(respot, 550);
          } else {
            potRef.current++;
            setPotted(potRef.current);
          }
          continue;
        }

        // Cushions do not exist across a pocket mouth.
        const nearPocket = POCKETS.some(([px, py]) => {
          const dx = b.x - px;
          const dy = b.y - py;
          return dx * dx + dy * dy < (PR + 7) * (PR + 7);
        });
        if (!nearPocket) {
          if (b.x < LEFT + R) { b.x = LEFT + R; b.vx = -b.vx * 0.82; }
          if (b.x > RIGHT - R) { b.x = RIGHT - R; b.vx = -b.vx * 0.82; }
          if (b.y < TOP + R) { b.y = TOP + R; b.vy = -b.vy * 0.82; }
          if (b.y > BOT - R) { b.y = BOT - R; b.vy = -b.vy * 0.82; }
        }
      }

      const list = balls.current;
      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
          const a = list[i]!;
          const b = list[j]!;
          if (a.dead || b.dead) continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const d2 = dx * dx + dy * dy;
          const min = 2 * R;
          if (d2 > 0 && d2 < min * min) {
            const d = Math.sqrt(d2);
            const nx = dx / d;
            const ny = dy / d;
            const ov = (min - d) / 2;
            a.x -= nx * ov; a.y -= ny * ov;
            b.x += nx * ov; b.y += ny * ov;
            const dv = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
            if (dv > 0) {
              a.vx -= dv * nx; a.vy -= dv * ny;
              b.vx += dv * nx; b.vy += dv * ny;
            }
          }
        }
      }
    }

    const rr = (x: number, y: number, w: number, h: number, r: number) => {
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
      else ctx.rect(x, y, w, h);
    };

    function draw() {
      ctx!.clearRect(0, 0, W, H);
      // Two-tone rail: the cushion face sits a shade darker than the outer frame.
      ctx!.fillStyle = wood;
      rr(0, 0, W, H, 26);
      ctx!.fill();
      ctx!.fillStyle = "rgba(0,0,0,.22)";
      rr(4, 4, W - 8, H - 8, 23);
      ctx!.fill();

      const g = ctx!.createRadialGradient(300, 60, 40, 300, 170, 430);
      g.addColorStop(0, felt);
      g.addColorStop(1, feltDeep);
      ctx!.fillStyle = g;
      rr(LEFT, TOP, RIGHT - LEFT, BOT - TOP, 10);
      ctx!.fill();

      ctx!.strokeStyle = "rgba(239,233,216,.4)";
      ctx!.lineWidth = 1.5;
      ctx!.beginPath();
      ctx!.moveTo(161, TOP + 4);
      ctx!.lineTo(161, BOT - 4);
      ctx!.stroke();
      ctx!.beginPath();
      ctx!.arc(161, 160, 46, Math.PI / 2, Math.PI * 1.5);
      ctx!.stroke();

      ctx!.fillStyle = "#0A0D0B";
      for (const [px, py] of POCKETS) {
        ctx!.beginPath();
        ctx!.arc(px, py, PR - 2, 0, 7);
        ctx!.fill();
      }

      const c = cueBall();
      const a = aim.current;
      if (a && c && !c.dead) {
        const dx = c.x - a.x;
        const dy = c.y - a.y;
        const d = Math.hypot(dx, dy);
        if (d > 4) {
          const nx = dx / d;
          const ny = dy / d;
          const pw = Math.min(d, 120);
          ctx!.setLineDash([5, 6]);
          ctx!.strokeStyle = "rgba(239,233,216,.7)";
          ctx!.lineWidth = 1.5;
          ctx!.beginPath();
          ctx!.moveTo(c.x + nx * (R + 2), c.y + ny * (R + 2));
          ctx!.lineTo(c.x + nx * (R + 30 + pw * 1.6), c.y + ny * (R + 30 + pw * 1.6));
          ctx!.stroke();
          ctx!.setLineDash([]);

          ctx!.strokeStyle = "#B08856";
          ctx!.lineWidth = 5;
          ctx!.lineCap = "round";
          ctx!.beginPath();
          ctx!.moveTo(c.x - nx * (R + 6), c.y - ny * (R + 6));
          ctx!.lineTo(c.x - nx * (R + 6 + 52), c.y - ny * (R + 6 + 52));
          ctx!.stroke();

          ctx!.strokeStyle = "rgba(203,164,92,.9)";
          ctx!.lineWidth = 2.5;
          ctx!.beginPath();
          ctx!.arc(c.x, c.y, R + 5, -Math.PI / 2, -Math.PI / 2 + (pw / 120) * Math.PI * 2);
          ctx!.stroke();
        }
      }

      for (const b of balls.current) {
        if (b.dead) continue;
        ctx!.beginPath();
        ctx!.arc(b.x, b.y, R, 0, 7);
        ctx!.fillStyle = b.c;
        ctx!.fill();
        ctx!.strokeStyle = "rgba(0,0,0,.3)";
        ctx!.lineWidth = 1;
        ctx!.stroke();
        ctx!.beginPath();
        ctx!.arc(b.x - 2, b.y - 2.4, 1.8, 0, 7);
        ctx!.fillStyle = "rgba(255,255,255,.55)";
        ctx!.fill();
      }
    }

    let raf = 0;
    const frame = () => {
      step();
      step();
      draw();
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    const toTable = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      return { x: ((e.clientX - r.left) * W) / r.width, y: ((e.clientY - r.top) * H) / r.height };
    };

    const onDown = (e: PointerEvent) => {
      if (!settled()) return;
      const c = cueBall();
      if (!c || c.dead) return;
      const p = toTable(e);
      if (Math.hypot(p.x - c.x, p.y - c.y) < 90) {
        aim.current = p;
        cv.setPointerCapture(e.pointerId);
        e.preventDefault();
      }
    };
    const onMove = (e: PointerEvent) => {
      if (aim.current) aim.current = toTable(e);
    };
    const onUp = () => {
      const a = aim.current;
      const c = cueBall();
      if (!a || !c) {
        aim.current = null;
        return;
      }
      const dx = c.x - a.x;
      const dy = c.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d > 8) {
        const power = Math.min(d, 120) * 0.155;
        c.vx = (dx / d) * power;
        c.vy = (dy / d) * power;
        setHasShot(true);
      }
      aim.current = null;
    };
    const onCancel = () => {
      aim.current = null;
    };

    cv.addEventListener("pointerdown", onDown);
    cv.addEventListener("pointermove", onMove);
    cv.addEventListener("pointerup", onUp);
    cv.addEventListener("pointercancel", onCancel);

    return () => {
      cancelAnimationFrame(raf);
      cv.removeEventListener("pointerdown", onDown);
      cv.removeEventListener("pointermove", onMove);
      cv.removeEventListener("pointerup", onUp);
      cv.removeEventListener("pointercancel", onCancel);
    };
  }, [rack, felt, feltDeep, wood]);

  return { canvasRef, potted, hasShot, rerack };
}
