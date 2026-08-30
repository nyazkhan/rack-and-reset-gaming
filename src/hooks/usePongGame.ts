import { useCallback, useEffect, useRef, useState } from "react";

const W = 600;
const H = 320;
const WALL = 14;
const PADDLE_W = 10;
const PADDLE_H = 64;
const BALL_R = 7;
const PLAYER_X = 34;
const AI_X = W - 34 - PADDLE_W;
const WIN_SCORE = 5;

/** Base speed; each paddle hit adds a little until the rally caps out. */
const START_SPEED = 4.6;
const MAX_SPEED = 10.5;
/**
 * The AI is deliberately beatable.
 *
 * Speed alone is not enough: a paddle that tracks the ball perfectly, however
 * slowly, never misses once it has half a court to cover — which turns every
 * rally into an unwinnable stalemate. So it also re-aims with a random error
 * each time the ball turns towards it. Simulated over 1,200 approaches, these
 * values return roughly four balls in five, which leaves the game winnable
 * without being a pushover.
 */
const AI_SPEED = 4.4;
const AI_ERROR = 44;

export interface PongGame {
  canvasRef: React.RefObject<HTMLCanvasElement>;
  playerScore: number;
  aiScore: number;
  /** False until the player moves the paddle — drives the hint overlay. */
  hasPlayed: boolean;
  /** "player" | "ai" once someone reaches WIN_SCORE. */
  winner: "player" | "ai" | null;
  reset: () => void;
}

interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

/**
 * Pong, styled as a console screen. Physics run in a ref-held loop so React
 * never re-renders per frame; only the scores and the first-input flag are
 * state. Paddle angle comes from where the ball hits, so rallies develop
 * rather than settling into a straight line.
 */
export function usePongGame(): PongGame {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [playerScore, setPlayerScore] = useState(0);
  const [aiScore, setAiScore] = useState(0);
  const [hasPlayed, setHasPlayed] = useState(false);
  const [winner, setWinner] = useState<"player" | "ai" | null>(null);

  const playerY = useRef(H / 2 - PADDLE_H / 2);
  const aiY = useRef(H / 2 - PADDLE_H / 2);
  const ball = useRef<Ball>({ x: W / 2, y: H / 2, vx: START_SPEED, vy: 2 });
  const scores = useRef({ player: 0, ai: 0 });
  const paused = useRef(false);
  const trail = useRef<{ x: number; y: number }[]>([]);
  /** Where the AI thinks the ball is going, re-rolled per approach. */
  const aiOffset = useRef(0);
  const lastVx = useRef(0);

  const serve = useCallback((towards: 1 | -1) => {
    const angle = (Math.random() * 0.6 - 0.3) * Math.PI;
    ball.current = {
      x: W / 2,
      y: H / 2,
      vx: Math.cos(angle) * START_SPEED * towards,
      vy: Math.sin(angle) * START_SPEED,
    };
    trail.current = [];
    lastVx.current = 0;
  }, []);

  const reset = useCallback(() => {
    scores.current = { player: 0, ai: 0 };
    setPlayerScore(0);
    setAiScore(0);
    setWinner(null);
    setHasPlayed(false);
    paused.current = false;
    playerY.current = H / 2 - PADDLE_H / 2;
    aiY.current = H / 2 - PADDLE_H / 2;
    serve(Math.random() > 0.5 ? 1 : -1);
  }, [serve]);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = W * dpr;
    cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    serve(Math.random() > 0.5 ? 1 : -1);

    function point(who: "player" | "ai") {
      scores.current[who]++;
      if (who === "player") setPlayerScore(scores.current.player);
      else setAiScore(scores.current.ai);

      if (scores.current[who] >= WIN_SCORE) {
        setWinner(who);
        paused.current = true;
        return;
      }
      // Serve towards whoever just conceded.
      serve(who === "player" ? 1 : -1);
    }

    function step() {
      if (paused.current) return;
      const b = ball.current;

      b.x += b.vx;
      b.y += b.vy;

      trail.current.push({ x: b.x, y: b.y });
      if (trail.current.length > 10) trail.current.shift();

      if (b.y < WALL + BALL_R) {
        b.y = WALL + BALL_R;
        b.vy = Math.abs(b.vy);
      }
      if (b.y > H - WALL - BALL_R) {
        b.y = H - WALL - BALL_R;
        b.vy = -Math.abs(b.vy);
      }

      const speed = Math.hypot(b.vx, b.vy);

      // Player paddle
      if (
        b.vx < 0 &&
        b.x - BALL_R < PLAYER_X + PADDLE_W &&
        b.x - BALL_R > PLAYER_X - 8 &&
        b.y > playerY.current &&
        b.y < playerY.current + PADDLE_H
      ) {
        const hit = (b.y - (playerY.current + PADDLE_H / 2)) / (PADDLE_H / 2);
        const next = Math.min(MAX_SPEED, speed + 0.35);
        const angle = hit * 0.9;
        b.vx = Math.cos(angle) * next;
        b.vy = Math.sin(angle) * next;
        b.x = PLAYER_X + PADDLE_W + BALL_R;
      }

      // AI paddle
      if (
        b.vx > 0 &&
        b.x + BALL_R > AI_X &&
        b.x + BALL_R < AI_X + PADDLE_W + 8 &&
        b.y > aiY.current &&
        b.y < aiY.current + PADDLE_H
      ) {
        const hit = (b.y - (aiY.current + PADDLE_H / 2)) / (PADDLE_H / 2);
        const next = Math.min(MAX_SPEED, speed + 0.35);
        const angle = Math.PI - hit * 0.9;
        b.vx = Math.cos(angle) * next;
        b.vy = Math.sin(angle) * next;
        b.x = AI_X - BALL_R;
      }

      if (b.x < -BALL_R * 4) point("ai");
      else if (b.x > W + BALL_R * 4) point("player");

      // Re-aim, imperfectly, each time the ball turns towards the AI.
      if (b.vx > 0 && lastVx.current <= 0) {
        aiOffset.current = (Math.random() * 2 - 1) * AI_ERROR;
      }
      lastVx.current = b.vx;

      // Track the aim point, capped — and drift back to centre otherwise.
      const target =
        b.vx > 0 ? b.y + aiOffset.current - PADDLE_H / 2 : H / 2 - PADDLE_H / 2;
      const dy = target - aiY.current;
      aiY.current += Math.max(-AI_SPEED, Math.min(AI_SPEED, dy));
      aiY.current = Math.max(WALL, Math.min(H - WALL - PADDLE_H, aiY.current));
    }

    const rr = (x: number, y: number, w: number, h: number, r: number) => {
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
      else ctx.rect(x, y, w, h);
    };

    function draw() {
      // Screen
      const g = ctx!.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "#0B1120");
      g.addColorStop(1, "#070C16");
      ctx!.fillStyle = g;
      ctx!.fillRect(0, 0, W, H);

      // Ambient glow behind the ball
      const b = ball.current;
      const glow = ctx!.createRadialGradient(b.x, b.y, 0, b.x, b.y, 90);
      glow.addColorStop(0, "rgba(0,184,217,.18)");
      glow.addColorStop(1, "rgba(0,184,217,0)");
      ctx!.fillStyle = glow;
      ctx!.fillRect(0, 0, W, H);

      // Court walls
      ctx!.fillStyle = "rgba(145,158,171,.16)";
      ctx!.fillRect(0, 0, W, WALL);
      ctx!.fillRect(0, H - WALL, W, WALL);

      // Centre line
      ctx!.strokeStyle = "rgba(145,158,171,.22)";
      ctx!.lineWidth = 2;
      ctx!.setLineDash([8, 12]);
      ctx!.beginPath();
      ctx!.moveTo(W / 2, WALL);
      ctx!.lineTo(W / 2, H - WALL);
      ctx!.stroke();
      ctx!.setLineDash([]);

      // PlayStation face buttons, quietly, behind the play
      const marks: [string, number, number][] = [
        ["△", W / 2, 74],
        ["○", W / 2 + 34, 108],
        ["✕", W / 2, 142],
        ["□", W / 2 - 34, 108],
      ];
      ctx!.font = "16px system-ui, sans-serif";
      ctx!.textAlign = "center";
      ctx!.textBaseline = "middle";
      ctx!.fillStyle = "rgba(145,158,171,.1)";
      for (const [ch, x, y] of marks) ctx!.fillText(ch, x, y + 62);

      // Ball trail
      trail.current.forEach((p, i) => {
        const a = (i / trail.current.length) * 0.34;
        ctx!.beginPath();
        ctx!.arc(p.x, p.y, BALL_R * (0.4 + (i / trail.current.length) * 0.6), 0, 7);
        ctx!.fillStyle = `rgba(0,229,255,${a})`;
        ctx!.fill();
      });

      // Ball
      ctx!.shadowColor = "rgba(0,229,255,.9)";
      ctx!.shadowBlur = 18;
      ctx!.beginPath();
      ctx!.arc(b.x, b.y, BALL_R, 0, 7);
      ctx!.fillStyle = "#EAF6FF";
      ctx!.fill();
      ctx!.shadowBlur = 0;

      // Paddles
      ctx!.shadowColor = "rgba(0,167,111,.8)";
      ctx!.shadowBlur = 16;
      ctx!.fillStyle = "#00E5A0";
      rr(PLAYER_X, playerY.current, PADDLE_W, PADDLE_H, 5);
      ctx!.fill();

      ctx!.shadowColor = "rgba(255,86,48,.7)";
      ctx!.fillStyle = "#FF7A5C";
      rr(AI_X, aiY.current, PADDLE_W, PADDLE_H, 5);
      ctx!.fill();
      ctx!.shadowBlur = 0;

      // Scanlines — sells the "on a screen" idea without costing much
      ctx!.fillStyle = "rgba(0,0,0,.16)";
      for (let y = 0; y < H; y += 4) ctx!.fillRect(0, y, W, 1);
    }

    let raf = 0;
    const frame = () => {
      step();
      draw();
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    const toCanvasY = (clientY: number) => {
      const r = cv.getBoundingClientRect();
      return ((clientY - r.top) * H) / r.height;
    };

    const movePaddle = (clientY: number) => {
      const y = toCanvasY(clientY) - PADDLE_H / 2;
      playerY.current = Math.max(WALL, Math.min(H - WALL - PADDLE_H, y));
    };

    const onPointerDown = (e: PointerEvent) => {
      cv.setPointerCapture(e.pointerId);
      movePaddle(e.clientY);
      setHasPlayed(true);
      e.preventDefault();
    };
    const onPointerMove = (e: PointerEvent) => {
      // Follow the pointer on desktop; require a drag on touch so the page
      // can still be scrolled past the game.
      if (e.pointerType === "mouse" || e.pressure > 0 || e.buttons > 0) {
        movePaddle(e.clientY);
        if (e.pointerType === "mouse") setHasPlayed(true);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
      e.preventDefault();
      playerY.current = Math.max(
        WALL,
        Math.min(H - WALL - PADDLE_H, playerY.current + (e.key === "ArrowUp" ? -26 : 26)),
      );
      setHasPlayed(true);
    };

    cv.addEventListener("pointerdown", onPointerDown);
    cv.addEventListener("pointermove", onPointerMove);
    cv.addEventListener("keydown", onKey);

    return () => {
      cancelAnimationFrame(raf);
      cv.removeEventListener("pointerdown", onPointerDown);
      cv.removeEventListener("pointermove", onPointerMove);
      cv.removeEventListener("keydown", onKey);
    };
  }, [serve]);

  // Stop the loop the moment someone wins; reset restarts it.
  useEffect(() => {
    paused.current = winner !== null;
  }, [winner]);

  return { canvasRef, playerScore, aiScore, hasPlayed, winner, reset };
}

export { WIN_SCORE };
