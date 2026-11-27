// All sound is synthesised with the Web Audio API: no audio files, no network.
// The context is created on the first user gesture (browsers block audio before
// one), and every effect is a short envelope over an oscillator.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  /** A single note: oscillator + gain envelope. */
  function tone({ type = 'sine', from = 440, to = null, seconds = 0.15, volume = 0.16, delay = 0 }) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    if (to !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + seconds);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  }

  return {
    /** Call from any key or click handler so later sounds are allowed. */
    unlock() {
      const ctx = ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get isMuted() {
      return muted;
    },
    /** The turkey's gobble: three fast descending clucks. */
    gobble() {
      [520, 430, 340].forEach((pitch, i) => {
        tone({ type: 'square', from: pitch, to: pitch * 0.55, seconds: 0.09, volume: 0.1, delay: i * 0.09 });
      });
    },
    jump() {
      tone({ type: 'sine', from: 280, to: 620, seconds: 0.16, volume: 0.12 });
    },
    pickup() {
      tone({ type: 'sine', from: 660, seconds: 0.08, volume: 0.14 });
      tone({ type: 'sine', from: 990, seconds: 0.12, volume: 0.14, delay: 0.07 });
    },
    feather() {
      [523, 659, 784, 1047].forEach((pitch, i) => {
        tone({ type: 'triangle', from: pitch, seconds: 0.12, volume: 0.12, delay: i * 0.06 });
      });
    },
    dash() {
      tone({ type: 'sawtooth', from: 180, to: 720, seconds: 0.22, volume: 0.07 });
    },
    hit() {
      tone({ type: 'sine', from: 160, to: 55, seconds: 0.28, volume: 0.22 });
      tone({ type: 'square', from: 90, to: 40, seconds: 0.2, volume: 0.1 });
    },
    /** Short alarm pulse while the farmer is lunging. */
    alarm() {
      tone({ type: 'sawtooth', from: 880, to: 880, seconds: 0.09, volume: 0.06 });
      tone({ type: 'sawtooth', from: 1174, to: 1174, seconds: 0.09, volume: 0.06, delay: 0.1 });
    },
    hide() {
      tone({ type: 'sine', from: 500, to: 240, seconds: 0.2, volume: 0.09 });
    },
    /** A freed turkey joins the flock: a happy little gobble. */
    rescue() {
      [523, 659, 784].forEach((pitch, i) => {
        tone({ type: 'square', from: pitch, to: pitch * 0.6, seconds: 0.09, volume: 0.1, delay: i * 0.08 });
      });
    },
    /** The farmer snatches a follower: a squawk and a thud. */
    grab() {
      tone({ type: 'square', from: 700, to: 180, seconds: 0.25, volume: 0.16 });
      tone({ type: 'sine', from: 120, to: 45, seconds: 0.3, volume: 0.2, delay: 0.08 });
    },
    /** Fanfare for escaping to the woods. */
    fanfare() {
      [523, 659, 784, 1047, 784, 1047].forEach((pitch, i) => {
        tone({ type: 'triangle', from: pitch, seconds: 0.18, volume: 0.13, delay: i * 0.11 });
      });
    },
    /** Sad descending sting for getting caught. */
    caught() {
      [392, 330, 262, 196].forEach((pitch, i) => {
        tone({ type: 'sawtooth', from: pitch, seconds: 0.22, volume: 0.09, delay: i * 0.14 });
      });
    },
  };
}
