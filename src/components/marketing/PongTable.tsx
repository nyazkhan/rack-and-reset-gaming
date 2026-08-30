import { usePongGame, WIN_SCORE } from "@/hooks/usePongGame";
import { Button } from "@/components/ui";

/** Playable Pong on the PlayStation page — the console equivalent of the hero table. */
export function PongTable() {
  const { canvasRef, playerScore, aiScore, hasPlayed, winner, reset } = usePongGame();

  return (
    <div className="game game--pong">
      <canvas
        ref={canvasRef}
        tabIndex={0}
        role="application"
        aria-label={`Pong. Drag or use the arrow keys to move your paddle. You ${playerScore}, machine ${aiScore}. First to ${WIN_SCORE}.`}
      />

      <div className="pong__score" aria-hidden="true">
        <span className="pong__you">{playerScore}</span>
        <span className="pong__vs">–</span>
        <span className="pong__cpu">{aiScore}</span>
      </div>

      {!hasPlayed && !winner && (
        <p className="game__hint">Drag to move your paddle ↕</p>
      )}

      {winner && (
        <div className="pong__over">
          <p className="pong__over-title">
            {winner === "player" ? "You win." : "Machine wins."}
          </p>
          <p className="pong__over-sub">
            {winner === "player"
              ? "Come and try that on a real controller."
              : "Best of five on a PS5 instead?"}
          </p>
          <Button size="sm" onClick={reset}>
            Play again
          </Button>
        </div>
      )}

      <div className="game__bar">
        <span className="game__pot">
          {winner
            ? winner === "player"
              ? "You win"
              : "Machine wins"
            : `First to ${WIN_SCORE} · you ${playerScore}, machine ${aiScore}`}
        </span>
        <Button size="sm" variant="ghost" onClick={reset}>
          Restart
        </Button>
      </div>
    </div>
  );
}
