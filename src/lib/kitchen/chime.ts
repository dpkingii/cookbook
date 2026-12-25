let ctx: AudioContext | null = null;

/** iOS also reports "interrupted", after a call or a locked screen. It may refuse to wake until the next tap. */
function wake() {
  if (ctx && ctx.state !== "running") ctx.resume().catch(() => {});
}

/** Call from a tap or key press: browsers only allow audio after one, and a reload forgets it. */
export function unlockAudio() {
  ctx ??= new AudioContext();
  wake();
}

export function chime() {
  navigator.vibrate?.([200, 100, 200]);
  if (!ctx) return;
  wake();
  const start = ctx.currentTime;
  [880, 1174.66, 1318.51].forEach((freq, i) => {
    const osc = ctx!.createOscillator();
    const gain = ctx!.createGain();
    const t = start + i * 0.18;
    osc.type = "triangle";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.35, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
    osc.connect(gain).connect(ctx!.destination);
    osc.start(t);
    osc.stop(t + 1);
  });
}
