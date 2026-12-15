// WebAudio-synthesised sound effects: no audio files, no network. One shared context,
// created lazily on the first user gesture, and tiny oscillator envelopes per effect.

let context = null;
let muted = false;

function ensureContext() {
  if (context) {
    if (context.state === 'suspended') context.resume();
    return context;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  context = new AC();
  return context;
}

function tone(freqFrom, freqTo, seconds, type, volume, delay = 0) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(freqTo, 1), t0 + seconds);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(volume, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.05);
}

export const sfx = {
  /** Call from any pointer or key handler so the context is unlocked by a gesture. */
  unlock() { ensureContext(); },
  find() { tone(880, 1320, 0.12, 'sine', 0.22); tone(1320, 1760, 0.16, 'sine', 0.18, 0.07); },
  miss() { tone(220, 140, 0.14, 'square', 0.08); },
  spawn() { tone(1400, 300, 0.18, 'sawtooth', 0.05); },
  telegraph() { tone(1200, 1200, 0.05, 'square', 0.04); },
  hint() { tone(660, 990, 0.14, 'triangle', 0.16); },
  wave() { tone(523, 523, 0.1, 'triangle', 0.16); tone(784, 784, 0.14, 'triangle', 0.16, 0.1); },
  win() { tone(523, 523, 0.12, 'triangle', 0.2); tone(659, 659, 0.12, 'triangle', 0.2, 0.12); tone(784, 784, 0.12, 'triangle', 0.2, 0.24); tone(1046, 1046, 0.3, 'triangle', 0.22, 0.36); },
  lose() { tone(392, 392, 0.18, 'triangle', 0.2); tone(330, 330, 0.18, 'triangle', 0.2, 0.18); tone(262, 196, 0.42, 'triangle', 0.22, 0.36); },
  toggleMute() { muted = !muted; return muted; },
};
