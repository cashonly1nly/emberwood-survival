// All sound is synthesized with WebAudio — no audio files.

export function createAudio() {
  let ctx = null;
  let muted = false;
  let musicTimer = null;
  let musicNight = false;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, duration, type, volume, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), c.currentTime + duration);
    gain.gain.setValueAtTime(volume || 0.15, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start();
    osc.stop(c.currentTime + duration + 0.02);
  }

  function delayed(delayMs, fn) {
    setTimeout(fn, delayMs);
  }

  const sounds = {
    chop() { tone(180, 0.09, 'square', 0.12, 120); },
    gather() {
      tone(520, 0.12, 'sine', 0.14, 780);
      delayed(110, () => tone(780, 0.12, 'sine', 0.14, 1040));
    },
    build() {
      tone(220, 0.15, 'triangle', 0.16);
      delayed(90, () => tone(330, 0.18, 'triangle', 0.16, 440));
    },
    swing() { tone(300, 0.08, 'sawtooth', 0.08, 140); },
    hit() { tone(140, 0.12, 'sawtooth', 0.16, 70); },
    hurt() { tone(220, 0.25, 'sawtooth', 0.18, 90); },
    eat() { tone(440, 0.12, 'sine', 0.14, 660); },
    wolf() { tone(110, 0.5, 'sawtooth', 0.1, 70); },
    dawn() {
      [523, 659, 784].forEach((f, i) => delayed(i * 120, () => tone(f, 0.3, 'sine', 0.14)));
    },
    win() {
      [523, 659, 784, 1046].forEach((f, i) => delayed(i * 150, () => tone(f, 0.35, 'sine', 0.15)));
    },
  };

  const DAY_NOTES = [261.6, 293.7, 329.6, 392, 440];
  const NIGHT_NOTES = [110, 130.8, 164.8, 196];

  function startMusic(isNight) {
    musicNight = isNight;
    stopMusic();
    const notes = isNight ? NIGHT_NOTES : DAY_NOTES;
    const interval = isNight ? 2600 : 1900;
    let index = 0;
    musicTimer = setInterval(() => {
      if (muted) return;
      const base = notes[index % notes.length];
      index += 1;
      const freq = Math.random() < 0.25 ? base * 2 : base;
      tone(freq, 1.4, 'sine', 0.05);
    }, interval);
  }

  function stopMusic() {
    if (musicTimer !== null) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  return {
    get muted() { return muted; },
    unlock() { ensure(); },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    startMusic,
    stopMusic,
    ...sounds,
  };
}
