import { useEffect, useRef } from "react";

const W = 600;
const H = 320;

interface Puff {
  /** Which cup it rose from. */
  originX: number;
  originY: number;
  /** 0 → 1 over its life. */
  life: number;
  speed: number;
  drift: number;
  sway: number;
  size: number;
}

interface Mote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  a: number;
}

const CUPS = [
  { x: 196, y: 208, r: 20, h: 26 },
  { x: 300, y: 216, r: 24, h: 30 },
  { x: 402, y: 206, r: 18, h: 24 },
];

const rand = (a: number, b: number) => a + Math.random() * (b - a);

/**
 * Ambient lounge scene: a pendant lamp, a table, and steam rising off three
 * cups with dust drifting through the light.
 *
 * Canvas rather than a GIF — it stays crisp at any size, costs a couple of
 * kilobytes instead of several megabytes, and can hold still for anyone who
 * has asked for reduced motion.
 */
export function useLoungeScene(): React.RefObject<HTMLCanvasElement> {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = W * dpr;
    cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

    const puffs: Puff[] = [];
    const motes: Mote[] = Array.from({ length: 26 }, () => ({
      x: rand(120, 480),
      y: rand(40, 250),
      vx: rand(-0.09, 0.09),
      vy: rand(-0.14, -0.03),
      r: rand(0.6, 1.9),
      a: rand(0.08, 0.3),
    }));

    let t = 0;

    const spawn = () => {
      const cup = CUPS[Math.floor(Math.random() * CUPS.length)]!;
      puffs.push({
        originX: cup.x + rand(-2.5, 2.5),
        originY: cup.y - cup.h / 2,
        life: 0,
        speed: rand(0.0042, 0.0085),
        drift: rand(-0.55, 0.55),
        sway: rand(0.9, 2.3),
        size: rand(4.5, 8.5),
      });
    };

    // Prime the scene so the first frame is not empty.
    for (let i = 0; i < 22; i++) {
      spawn();
      const p = puffs[puffs.length - 1]!;
      p.life = Math.random();
    }

    const c = ctx;
    function roundRect(x: number, y: number, w: number, h: number, r: number) {
      c.beginPath();
      if (c.roundRect) c.roundRect(x, y, w, h, r);
      else c.rect(x, y, w, h);
    }

    function drawLamp(pulse: number) {
      // Cord and shade
      ctx!.strokeStyle = "rgba(255,232,196,.22)";
      ctx!.lineWidth = 2;
      ctx!.beginPath();
      ctx!.moveTo(300, 0);
      ctx!.lineTo(300, 44);
      ctx!.stroke();

      ctx!.fillStyle = "#3A2A1C";
      ctx!.beginPath();
      ctx!.moveTo(264, 74);
      ctx!.lineTo(336, 74);
      ctx!.lineTo(320, 44);
      ctx!.lineTo(280, 44);
      ctx!.closePath();
      ctx!.fill();

      // Bulb
      ctx!.fillStyle = `rgba(255,214,150,${0.85 + pulse * 0.15})`;
      ctx!.beginPath();
      ctx!.arc(300, 78, 7, 0, 7);
      ctx!.fill();

      // Light cone
      const cone = ctx!.createLinearGradient(300, 74, 300, 250);
      cone.addColorStop(0, `rgba(255,206,138,${0.2 + pulse * 0.06})`);
      cone.addColorStop(1, "rgba(255,206,138,0)");
      ctx!.fillStyle = cone;
      ctx!.beginPath();
      ctx!.moveTo(286, 76);
      ctx!.lineTo(314, 76);
      ctx!.lineTo(452, 252);
      ctx!.lineTo(148, 252);
      ctx!.closePath();
      ctx!.fill();

      // Pool of light on the table
      const pool = ctx!.createRadialGradient(300, 236, 8, 300, 236, 190);
      pool.addColorStop(0, `rgba(255,198,120,${0.26 + pulse * 0.05})`);
      pool.addColorStop(1, "rgba(255,198,120,0)");
      ctx!.fillStyle = pool;
      ctx!.fillRect(0, 150, W, H - 150);
    }

    function drawCup(cup: (typeof CUPS)[number]) {
      const { x, y, r, h } = cup;
      // Body
      const body = ctx!.createLinearGradient(x - r, y, x + r, y);
      body.addColorStop(0, "#E9DCC8");
      body.addColorStop(0.5, "#FBF3E4");
      body.addColorStop(1, "#D6C7AF");
      ctx!.fillStyle = body;
      roundRect(x - r / 2, y - h / 2, r, h, 4);
      ctx!.fill();

      // Rim
      ctx!.fillStyle = "#FFF8EC";
      ctx!.beginPath();
      ctx!.ellipse(x, y - h / 2, r / 2, 3.4, 0, 0, 7);
      ctx!.fill();
      ctx!.fillStyle = "rgba(90,58,32,.75)";
      ctx!.beginPath();
      ctx!.ellipse(x, y - h / 2 + 1, r / 2 - 2, 2.4, 0, 0, 7);
      ctx!.fill();

      // Saucer
      ctx!.fillStyle = "rgba(255,248,236,.5)";
      ctx!.beginPath();
      ctx!.ellipse(x, y + h / 2 + 2, r * 0.78, 4, 0, 0, 7);
      ctx!.fill();
    }

    function draw() {
      const pulse = reduced ? 0.5 : (Math.sin(t / 90) + 1) / 2;

      // Room
      const room = ctx!.createLinearGradient(0, 0, 0, H);
      room.addColorStop(0, "#20160E");
      room.addColorStop(1, "#120C08");
      ctx!.fillStyle = room;
      ctx!.fillRect(0, 0, W, H);

      drawLamp(pulse);

      // Table
      const top = ctx!.createLinearGradient(0, 244, 0, 300);
      top.addColorStop(0, "#6B4529");
      top.addColorStop(1, "#43291733");
      ctx!.fillStyle = top;
      roundRect(96, 244, W - 192, 22, 8);
      ctx!.fill();
      ctx!.fillStyle = "rgba(0,0,0,.34)";
      ctx!.fillRect(96, 266, W - 192, 30);

      // Steam, drawn soft and additive so overlaps read as thicker vapour
      ctx!.globalCompositeOperation = "lighter";
      for (const p of puffs) {
        const rise = p.life * 96;
        // Sway widens as it rises, so a column of vapour fans out rather than
        // travelling as a rigid line of blobs.
        const x =
          p.originX + Math.sin(p.life * Math.PI * p.sway) * (4 + p.life * 12) + p.drift * rise * 0.2;
        const y = p.originY - rise;
        // Fade in fast, out slow — vapour thins as it disperses.
        const alpha = Math.sin(p.life * Math.PI) ** 1.4 * 0.17;
        const size = p.size * (0.7 + p.life * 2.4);
        const grad = ctx!.createRadialGradient(x, y, 0, x, y, size);
        grad.addColorStop(0, `rgba(255,238,214,${alpha})`);
        grad.addColorStop(1, "rgba(255,238,214,0)");
        ctx!.fillStyle = grad;
        ctx!.beginPath();
        ctx!.arc(x, y, size, 0, 7);
        ctx!.fill();
      }

      // Dust in the light
      for (const m of motes) {
        ctx!.beginPath();
        ctx!.arc(m.x, m.y, m.r, 0, 7);
        ctx!.fillStyle = `rgba(255,222,170,${m.a})`;
        ctx!.fill();
      }
      ctx!.globalCompositeOperation = "source-over";

      for (const cup of CUPS) drawCup(cup);

      // Vignette
      const vig = ctx!.createRadialGradient(300, 170, 120, 300, 170, 380);
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(1, "rgba(0,0,0,.6)");
      ctx!.fillStyle = vig;
      ctx!.fillRect(0, 0, W, H);
    }

    function step() {
      t++;
      if (t % 7 === 0 && puffs.length < 46) spawn();

      for (let i = puffs.length - 1; i >= 0; i--) {
        const p = puffs[i]!;
        p.life += p.speed;
        if (p.life >= 1) puffs.splice(i, 1);
      }

      for (const m of motes) {
        m.x += m.vx;
        m.y += m.vy;
        if (m.y < 30 || m.x < 110 || m.x > 490) {
          m.x = rand(140, 460);
          m.y = rand(200, 258);
          m.a = rand(0.08, 0.3);
        }
      }
    }

    // Reduced motion gets one composed frame rather than a frozen empty scene.
    if (reduced) {
      draw();
      return;
    }

    let raf = 0;
    const frame = () => {
      step();
      draw();
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  return canvasRef;
}
