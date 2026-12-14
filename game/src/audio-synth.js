// Synthesised sound: no audio files, just small WebAudio blips.
let ctx = null;
export let muted = false;
export function toggleMute() { muted = !muted; return muted; }
function tone(freq, dur, type = 'sine', gain = 0.08, slide = 0) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type; osc.frequency.value = freq;
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), ctx.currentTime + dur);
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime + dur);
  } catch { /* audio is optional */ }
}
export const sfx = {
  select: () => tone(660, 0.07, 'triangle'),
  move: () => tone(330, 0.09, 'sine', 0.05, 120),
  hit: () => tone(180, 0.16, 'square', 0.07, -90),
  miss: () => tone(520, 0.14, 'sine', 0.05, -260),
  heal: () => { tone(523, 0.14, 'sine', 0.06); setTimeout(() => tone(784, 0.18, 'sine', 0.06), 90); },
  mark: () => tone(988, 0.12, 'triangle', 0.07),
  turn: () => tone(440, 0.12, 'triangle', 0.06, 110),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.08), i * 130)),
  lose: () => [392, 330, 262].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'sine', 0.08), i * 180)),
};
