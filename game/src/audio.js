// Synthesised arena sound: no audio files, everything is WebAudio.
let ctx = null, master = null, muted = false, slideNodes = null;

export function unlockAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
}
export function toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.5; return muted; }
export const isMuted = () => muted;

function noiseBuffer(seconds) {
  const buf = ctx.createBuffer(1, Math.max(1, ctx.sampleRate * seconds), ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}
function burst({ dur = 0.12, freq = 1800, q = 1, gain = 0.3, type = 'bandpass' }) {
  if (!ctx || muted) return;
  const src = ctx.createBufferSource(); src.buffer = noiseBuffer(dur);
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  src.connect(f).connect(g).connect(master); src.start();
}
function tone({ freq = 440, dur = 0.18, gain = 0.15, type = 'sine', slideTo = null, delay = 0 }) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.05);
}

// Granite clack, pitched by impact strength.
export function clack(strength) {
  const s = Math.min(1, strength / 420);
  burst({ dur: 0.07, freq: 2600 + s * 1800, q: 6, gain: 0.12 + s * 0.4 });
  tone({ freq: 1180 + s * 700, dur: 0.09, gain: 0.05 + s * 0.12, type: 'triangle' });
}
// Broom swish while sweeping.
export function swish() { burst({ dur: 0.16, freq: 3400, q: 0.7, gain: 0.10, type: 'highpass' }); }
export function release() { burst({ dur: 0.25, freq: 700, q: 0.8, gain: 0.12, type: 'lowpass' }); }
export function uiClick() { tone({ freq: 660, dur: 0.07, gain: 0.08, type: 'triangle' }); }
export function scoreChime(points) {
  [523, 659, 784, 1046].slice(0, 2 + Math.min(2, points)).forEach((f, i) =>
    tone({ freq: f, dur: 0.35, gain: 0.12, type: 'triangle', delay: i * 0.09 }));
  burst({ dur: 0.9, freq: 1100, q: 0.4, gain: 0.05 }); // crowd swell
}
export function horn() { tone({ freq: 196, dur: 0.7, gain: 0.14, type: 'sawtooth', slideTo: 185 }); }

// Continuous stone rumble, gain follows speed.
export function setSlide(speed) {
  if (!ctx) return;
  if (speed > 12 && !slideNodes) {
    const src = ctx.createBufferSource(); src.buffer = noiseBuffer(2); src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
    const g = ctx.createGain(); g.gain.value = 0;
    src.connect(f).connect(g).connect(master); src.start();
    slideNodes = { src, g, f };
  }
  if (slideNodes) {
    const target = muted ? 0 : Math.min(0.16, speed / 2600);
    slideNodes.g.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
    slideNodes.f.frequency.setTargetAtTime(300 + speed * 1.1, ctx.currentTime, 0.1);
    if (speed <= 12) {
      const n = slideNodes; slideNodes = null;
      setTimeout(() => { try { n.src.stop(); } catch { /* already stopped */ } }, 350);
    }
  }
}
