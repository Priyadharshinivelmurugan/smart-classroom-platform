const SOUND_STORAGE_KEY = 'quiz_sound_enabled';

let audioCtx = null;

const getAudioContext = () => {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
};

export const isSoundEnabled = () => {
  try {
    const raw = localStorage.getItem(SOUND_STORAGE_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
};

export const setSoundEnabled = (enabled) => {
  try {
    localStorage.setItem(SOUND_STORAGE_KEY, String(Boolean(enabled)));
  } catch {
    // Ignore storage errors in private browsing
  }
};

/**
 * Plays a short, cheerful 3-note success chime using Web Audio API.
 * Safe no-op when muted, unsupported, or blocked by browser autoplay policy.
 */
export const playSuccessSound = () => {
  try {
    if (!isSoundEnabled()) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [
      { freq: 523.25, start: 0, dur: 0.14, gain: 0.08 }, // C5
      { freq: 659.25, start: 0.08, dur: 0.16, gain: 0.09 }, // E5
      { freq: 783.99, start: 0.16, dur: 0.28, gain: 0.1 }, // G5
    ];

    for (const n of notes) {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n.freq, now + n.start);

      gainNode.gain.setValueAtTime(0.0001, now + n.start);
      gainNode.gain.exponentialRampToValueAtTime(n.gain, now + n.start + 0.02);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + n.start + n.dur);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start(now + n.start);
      osc.stop(now + n.start + n.dur + 0.02);
    }
  } catch {
    // Ignore audio errors silently
  }
};
