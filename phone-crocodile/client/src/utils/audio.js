let audioCtx = null;

function getAudioContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  return audioCtx;
}

function playTone(frequency, duration, type = 'sine', volume = 0.3, delay = 0) {
  try {
    const ctx = getAudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(frequency, ctx.currentTime + delay);
    gain.gain.setValueAtTime(volume, ctx.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + delay);
    osc.stop(ctx.currentTime + delay + duration);
  } catch {
    // Audio not available
  }
}

export function playDrawStart() {
  playTone(880, 0.15, 'sine', 0.2);
  playTone(1100, 0.1, 'sine', 0.15, 0.05);
}

export function playSubmit() {
  playTone(600, 0.1, 'triangle', 0.25);
  playTone(400, 0.15, 'triangle', 0.2, 0.08);
  playTone(300, 0.2, 'triangle', 0.15, 0.15);
}

export function playRevealStep() {
  playTone(150, 0.3, 'sine', 0.4);
  playTone(100, 0.5, 'sine', 0.3, 0.1);
}

export function playFinalTaDa() {
  const notes = [523, 659, 784, 1047];
  notes.forEach((freq, i) => {
    playTone(freq, 0.4, 'sine', 0.25, i * 0.15);
  });
}

export function playTimerWarning() {
  playTone(440, 0.1, 'square', 0.15);
}

export function resumeAudio() {
  try {
    const ctx = getAudioContext();
    if (ctx.state === 'suspended') {
      ctx.resume();
    }
  } catch {
    // ignore
  }
}
