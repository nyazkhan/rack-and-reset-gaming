/** Two-tone chime for a new KOT. Silently no-ops where audio is blocked. */
export function beep(): void {
  try {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.value = 880;
    gain.gain.value = 0.04;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    setTimeout(() => {
      osc.frequency.value = 1175;
    }, 120);
    setTimeout(() => {
      osc.stop();
      void ctx.close();
    }, 320);
  } catch {
    /* autoplay policy or no audio device */
  }
}
