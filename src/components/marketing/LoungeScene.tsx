import { useLoungeScene } from "@/hooks/useLoungeScene";

/** Ambient loop for the lounge page — lamp, table, steam, dust in the light. */
export function LoungeScene() {
  const canvasRef = useLoungeScene();

  return (
    <div className="game game--lounge">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="A warm lounge table under a pendant lamp, with steam rising from three cups."
      />
      <p className="lounge__caption">Open till 2 am · free Wi-Fi · no minimum spend</p>
    </div>
  );
}
