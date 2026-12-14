// Tiny synthesized sound effects (WebAudio, no files): a soft click for
// selecting, a thud for melee, a whistle for arrows, a boom for fireballs and
// a chime for healing. Created lazily on the first user gesture.

let ctx = null;
export function unlockAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
}

function tone(freq, dur, type = 'sine', gain = 0.08, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.1, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const amp = ctx.createGain();
  amp.gain.value = gain;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start(t0);
}

export const sfx = {
  select: () => tone(660, 0.07, 'triangle', 0.05),
  move: () => tone(220, 0.12, 'sine', 0.04, 180),
  melee: () => { noise(0.12, 0.14); tone(140, 0.16, 'square', 0.05, 70); },
  arrow: () => tone(1400, 0.18, 'sine', 0.045, 500),
  magic: () => { tone(520, 0.3, 'sawtooth', 0.04, 180); noise(0.35, 0.12, 0.05); },
  heal: () => { tone(523, 0.22, 'sine', 0.06); tone(784, 0.3, 'sine', 0.06, null, 0.12); },
  guard: () => tone(330, 0.18, 'triangle', 0.07, 262),
  miss: () => tone(900, 0.16, 'sine', 0.04, 1400),
  death: () => tone(300, 0.45, 'triangle', 0.08, 60),
  turn: () => tone(440, 0.1, 'triangle', 0.05),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.35, 'triangle', 0.07, null, i * 0.14)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.07, null, i * 0.16)),
};
