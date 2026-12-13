// audio.js — tiny WebAudio synth for Bellwrack. No audio files: every
// sound is an oscillator envelope, from the keeper's bell toll to the
// wet thud of a barnacle brute. Created lazily on first user gesture so
// browsers never block it; muted state is remembered for the session.

let audioContext = null;
let muted = false;

/** Toggle sound on/off; returns the new muted state. */
export function toggleMute() {
  muted = !muted;
  return muted;
}

/** Whether sound is currently muted (for the top-bar button). */
export function isMuted() {
  return muted;
}

function ensureContext() {
  if (muted) return null;
  if (!audioContext) {
    const Factory = window.AudioContext || window.webkitAudioContext;
    if (!Factory) return null;
    audioContext = new Factory();
  }
  if (audioContext.state === "suspended") audioContext.resume();
  return audioContext;
}

/** One enveloped tone; type/frequency/glide shape the character. */
function tone({ freq, endFreq, type = "sine", seconds = 0.18, gain = 0.12, delay = 0 }) {
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, start + seconds);
  amp.gain.setValueAtTime(gain, start);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(amp).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

/** A struck bell: fundamental plus two inharmonic partials. */
function bellToll(baseFreq = 392, gain = 0.1) {
  tone({ freq: baseFreq, type: "sine", seconds: 0.9, gain });
  tone({ freq: baseFreq * 2.74, type: "sine", seconds: 0.5, gain: gain * 0.4 });
  tone({ freq: baseFreq * 5.43, type: "sine", seconds: 0.25, gain: gain * 0.18 });
}

/** Play a named effect: card, hit, block, poison, death, coin, win... */
export function playSound(name) {
  switch (name) {
    case "card":
      tone({ freq: 660, endFreq: 880, type: "triangle", seconds: 0.09, gain: 0.06 });
      break;
    case "attack":
      tone({ freq: 220, endFreq: 90, type: "sawtooth", seconds: 0.16, gain: 0.09 });
      bellToll(523, 0.05);
      break;
    case "hit":
      tone({ freq: 160, endFreq: 60, type: "square", seconds: 0.14, gain: 0.08 });
      break;
    case "playerHit":
      tone({ freq: 110, endFreq: 55, type: "square", seconds: 0.22, gain: 0.11 });
      break;
    case "block":
      tone({ freq: 340, endFreq: 300, type: "triangle", seconds: 0.12, gain: 0.08 });
      break;
    case "poison":
      tone({ freq: 480, endFreq: 240, type: "sine", seconds: 0.3, gain: 0.07 });
      break;
    case "buff":
      tone({ freq: 440, endFreq: 660, type: "triangle", seconds: 0.2, gain: 0.07 });
      break;
    case "death":
      tone({ freq: 300, endFreq: 50, type: "sawtooth", seconds: 0.45, gain: 0.09 });
      break;
    case "coin":
      tone({ freq: 1320, type: "square", seconds: 0.07, gain: 0.04 });
      tone({ freq: 1760, type: "square", seconds: 0.12, gain: 0.04, delay: 0.07 });
      break;
    case "heal":
      tone({ freq: 523, endFreq: 784, type: "sine", seconds: 0.35, gain: 0.07 });
      break;
    case "turn":
      bellToll(330, 0.06);
      break;
    case "win":
      [392, 494, 587, 784].forEach((freq, i) =>
        tone({ freq, type: "triangle", seconds: 0.4, gain: 0.08, delay: i * 0.13 }),
      );
      bellToll(784, 0.08);
      break;
    case "lose":
      [330, 262, 196].forEach((freq, i) =>
        tone({ freq, type: "sine", seconds: 0.5, gain: 0.09, delay: i * 0.2 }),
      );
      break;
    default:
      break;
  }
}
