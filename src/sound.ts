// Short rest-over beep via Web Audio. Browsers only allow audio after a user gesture,
// so unlock() must be called from a click. Every failure is reported, never thrown.

let ctx: AudioContext | null = null;

export async function unlock(): Promise<boolean> {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return false;
    ctx ??= new AC();
    if (ctx.state === 'suspended') await ctx.resume();
    return ctx.state === 'running';
  } catch {
    return false;
  }
}

export function beep(): boolean {
  try {
    if (!ctx || ctx.state !== 'running') return false;
    const t0 = ctx.currentTime;
    for (const [offset, freq] of [[0, 880], [0.22, 1175]] as const) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t0 + offset);
      gain.gain.exponentialRampToValueAtTime(0.15, t0 + offset + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + offset + 0.18);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t0 + offset);
      osc.stop(t0 + offset + 0.2);
    }
    return true;
  } catch {
    return false;
  }
}
