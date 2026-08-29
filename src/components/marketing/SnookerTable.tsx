import { useSnookerGame } from "@/hooks/useSnookerGame";
import { Button } from "@/components/ui";

/** Playable hero table. Brand differentiator — kept from the original site. */
export function SnookerTable() {
  const { canvasRef, potted, hasShot, rerack } = useSnookerGame();

  return (
    <div className="game">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Playable snooker table. Drag back from the cue ball and release to shoot."
      />
      <p className={`game__hint${hasShot ? " is-off" : ""}`}>Drag back from the cue ball → release</p>
      <div className="game__bar">
        <span className="game__pot">
          {potted >= 21 ? "Table cleared · 147 spirit!" : `Potted: ${potted}`}
        </span>
        <Button size="sm" variant="ghost" onClick={rerack}>
          Re-rack
        </Button>
      </div>
    </div>
  );
}
