import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Award, CheckCircle2, Rocket, Sparkles, Star, Trophy, Volume2, VolumeX, X, XCircle } from 'lucide-react';

const CONFETTI_PIECES = [
  { x: -72, y: -42, rot: -140, color: 'bg-emerald-500', shape: 'w-2 h-3 rounded-sm' },
  { x: -46, y: -64, rot: 120, color: 'bg-amber-400', shape: 'w-2.5 h-2 rounded-sm' },
  { x: -18, y: -70, rot: -90, color: 'bg-violet-500', shape: 'w-2 h-2 rounded-full' },
  { x: 16, y: -68, rot: 160, color: 'bg-sky-500', shape: 'w-2 h-3 rounded-sm' },
  { x: 48, y: -58, rot: -130, color: 'bg-pink-500', shape: 'w-2.5 h-2 rounded-sm' },
  { x: 74, y: -38, rot: 110, color: 'bg-teal-400', shape: 'w-2 h-2 rounded-full' },
  { x: -60, y: -12, rot: 190, color: 'bg-yellow-400', shape: 'w-2 h-2.5 rounded-sm' },
  { x: 64, y: -10, rot: -175, color: 'bg-indigo-500', shape: 'w-2 h-2.5 rounded-sm' },
  { x: -34, y: -36, rot: 85, color: 'bg-teal-500', shape: 'w-2 h-2 rounded-full' },
  { x: 36, y: -34, rot: -110, color: 'bg-amber-500', shape: 'w-2 h-3 rounded-sm' },
];

const STAR_BURSTS = [
  { x: -32, y: -28, scale: 1.0, color: 'text-amber-400', delay: 0.02 },
  { x: 34, y: -26, scale: 0.9, color: 'text-violet-500', delay: 0.05 },
  { x: -48, y: 2, scale: 0.75, color: 'text-teal-500', delay: 0.08 },
  { x: 48, y: 4, scale: 0.8, color: 'text-emerald-500', delay: 0.06 },
  { x: 0, y: -40, scale: 1.1, color: 'text-yellow-500', delay: 0.0 },
];

const PUFF_CLOUDS = [
  { x: -28, y: -16, size: 'w-6 h-6' },
  { x: 26, y: -14, size: 'w-5 h-5' },
  { x: -12, y: -24, size: 'w-4 h-4' },
  { x: 14, y: -22, size: 'w-5 h-5' },
  { x: 0, y: -12, size: 'w-7 h-7' },
];

const StarGlyph = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M12 2l2.6 6.8L21.5 12l-6.9 3.2L12 22l-2.6-6.8L2.5 12l6.9-3.2L12 2z" />
  </svg>
);

/**
 * Accessible sound mute/unmute toggle for quiz headers.
 */
export const SoundToggle = ({ enabled, onToggle, tone = 'light' }) => {
  const cls =
    tone === 'dark'
      ? 'bg-navy-800 hover:bg-navy-700 text-lavender-100 border-navy-600'
      : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200';
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={enabled}
      aria-label={enabled ? 'Mute quiz sounds' : 'Unmute quiz sounds'}
      title={enabled ? 'Sound on (click to mute)' : 'Sound muted (click to unmute)'}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-accent/30 ${cls}`}
    >
      {enabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5 opacity-70" />}
      <span className="hidden sm:inline">{enabled ? 'Sound' : 'Muted'}</span>
    </button>
  );
};

/**
 * Lightweight confetti + star burst overlay (GPU transform/opacity only).
 */
export const ConfettiStarBurst = () => {
  const reduced = useReducedMotion();
  if (reduced) return null;

  return (
    <span className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible" aria-hidden="true">
      {CONFETTI_PIECES.map((piece, idx) => (
        <motion.span
          key={`c-${idx}`}
          initial={{ opacity: 1, x: 0, y: 0, rotate: 0, scale: 0.6 }}
          animate={{ opacity: [1, 1, 0], x: piece.x, y: piece.y, rotate: piece.rot, scale: [0.6, 1.05, 0.9] }}
          transition={{ duration: 0.78, ease: 'easeOut', delay: (idx % 4) * 0.025 }}
          className={`absolute ${piece.shape} ${piece.color}`}
        />
      ))}
      {STAR_BURSTS.map((star, idx) => (
        <motion.span
          key={`s-${idx}`}
          initial={{ opacity: 0, x: 0, y: 0, scale: 0.3, rotate: 0 }}
          animate={{ opacity: [0, 1, 0], x: star.x, y: star.y, scale: [0.3, star.scale, 0.4], rotate: 45 }}
          transition={{ duration: 0.65, ease: 'easeOut', delay: star.delay }}
          className={`absolute ${star.color}`}
        >
          <StarGlyph className="w-3.5 h-3.5" />
        </motion.span>
      ))}
    </span>
  );
};

/**
 * Subtle coral/red puff cloud effect for wrong answers.
 */
export const CloudPuffEffect = () => {
  const reduced = useReducedMotion();
  if (reduced) return null;

  return (
    <span className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible" aria-hidden="true">
      {PUFF_CLOUDS.map((puff, idx) => (
        <motion.span
          key={idx}
          initial={{ opacity: 0.6, x: 0, y: 0, scale: 0.45 }}
          animate={{ opacity: 0, x: puff.x, y: puff.y, scale: 1.5 }}
          transition={{ duration: 0.55, ease: 'easeOut', delay: idx * 0.03 }}
          className={`absolute rounded-full bg-rose-300/60 blur-[1px] ${puff.size}`}
        />
      ))}
    </span>
  );
};

/**
 * Floating real points indicator (uses server-awarded points, never hardcoded).
 */
export const FloatingPoints = ({ points = 0 }) => {
  const reduced = useReducedMotion();
  if (points <= 0) return null;

  return (
    <motion.span
      initial={reduced ? { opacity: 1 } : { opacity: 0, y: 10, scale: 0.85 }}
      animate={reduced ? { opacity: 1 } : { opacity: [0, 1, 1, 0.92], y: [10, -14, -18, -16], scale: [0.85, 1.08, 1, 1] }}
      transition={{ duration: 0.75, ease: 'easeOut' }}
      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-600 text-white font-mono text-xs font-bold shadow-sm tabular-nums shrink-0"
    >
      +{points} pts
    </motion.span>
  );
};

/**
 * Small original burst accent ticks (subtle radiating lines, zero artwork copied).
 */
const AccentTicks = ({ color = 'bg-amber-400', position = 'top-right' }) => {
  const reduced = useReducedMotion();
  if (reduced) return null;

  const posCls =
    position === 'top-left'
      ? '-top-2 -left-2'
      : position === 'bottom-right'
      ? '-bottom-2 -right-2'
      : '-top-2 -right-2';
  const angles = position === 'top-left' ? [-145, -120, -95] : position === 'bottom-right' ? [15, 40, 65] : [-65, -40, -15];

  return (
    <span className={`pointer-events-none absolute ${posCls} w-5 h-5`} aria-hidden="true">
      {angles.map((deg, idx) => (
        <motion.span
          key={deg}
          initial={{ opacity: 0, scaleY: 0.2 }}
          animate={{ opacity: [0, 1, 0.85], scaleY: [0.2, 1.15, 0.9] }}
          transition={{ duration: 0.34, delay: idx * 0.04, ease: 'easeOut' }}
          style={{ transform: `rotate(${deg}deg)` }}
          className={`absolute left-1/2 top-1/2 -ml-[1.5px] -mt-2 w-[3px] h-2.5 rounded-full origin-bottom ${color}`}
        />
      ))}
    </span>
  );
};

/**
 * Brief soft-lavender confirmation bubble shown when a quiz begins.
 */
export const QuizStartToast = ({ show, title = 'Quiz started!', subtitle = 'Ready when you are.' }) => {
  const reduced = useReducedMotion();

  return (
    <AnimatePresence>
      {show && (
        <div className="flex justify-center pointer-events-none">
          <motion.div
            role="status"
            aria-live="polite"
            initial={reduced ? { opacity: 1 } : { opacity: 0, y: -8, scale: 0.9 }}
            animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0, scale: [0.9, 1.04, 1] }}
            exit={reduced ? undefined : { opacity: 0, y: -6, scale: 0.94 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            className="relative inline-flex items-center gap-2.5 px-4 py-2 rounded-2xl bg-lavender-50 border-2 border-accent/40 shadow-[0_6px_18px_-4px_rgba(85,72,200,0.2)]"
          >
            <AccentTicks color="bg-amber-400" position="top-left" />
            <span className="w-7 h-7 rounded-xl bg-accent text-white flex items-center justify-center shrink-0">
              <Rocket className="w-4 h-4" />
            </span>
            <div className="text-left leading-tight">
              <p className="text-xs font-display font-bold text-navy-900">{title}</p>
              <p className="text-[11px] font-medium text-accent">{subtitle}</p>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

/**
 * Playful original speech-bubble popup anchored directly above a chosen correct answer card.
 * Displays real server-awarded points only when points > 0.
 */
export const CorrectAnswerBubble = ({ points = 0, title = 'Awesome!', subtitle = 'Correct Answer!' }) => {
  const reduced = useReducedMotion();

  return (
    <motion.div
      role="status"
      aria-live="polite"
      initial={reduced ? { opacity: 1 } : { opacity: 0, scale: 0.72, y: 10 }}
      animate={
        reduced
          ? { opacity: 1 }
          : { opacity: 1, scale: [0.72, 1.07, 0.98, 1], y: [10, -4, 0] }
      }
      exit={reduced ? undefined : { opacity: 0, scale: 0.88, y: 4 }}
      transition={{ duration: 0.36, ease: 'easeOut' }}
      className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2.5 z-40 w-max max-w-[min(270px,calc(100vw-2rem))]"
    >
      <div className="relative flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-emerald-50 border-2 border-emerald-500 shadow-[0_10px_24px_-6px_rgba(16,185,129,0.34)]">
        <ConfettiStarBurst />
        <motion.span
          initial={reduced ? false : { scale: 0.65, rotate: -10 }}
          animate={{ scale: [0.65, 1.15, 1], rotate: 0 }}
          transition={{ duration: 0.38, ease: 'easeOut' }}
          className="relative z-10 w-8 h-8 rounded-xl bg-amber-400 text-navy-900 flex items-center justify-center shrink-0 shadow-sm border border-amber-300"
        >
          <Trophy className="w-4 h-4 stroke-[2.3]" />
        </motion.span>
        <div className="relative z-10 text-left leading-tight">
          <p className="text-xs font-display font-bold text-emerald-900 sm:whitespace-nowrap">
            {title} {subtitle}
          </p>
          {points > 0 && (
            <span className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-[11px] font-mono font-bold text-amber-900 tabular-nums">
              <Star className="w-3 h-3 fill-amber-400 text-amber-500" />+{points} pts
            </span>
          )}
        </div>
        {/* Downward-pointing arrow */}
        <span
          aria-hidden="true"
          className="w-3 h-3 bg-emerald-50 border-r-2 border-b-2 border-emerald-500 rotate-45 absolute -bottom-[7px] left-1/2 -translate-x-1/2"
        />
      </div>
    </motion.div>
  );
};

/**
 * Small animated speech-bubble popup anchored directly above the selected wrong answer card.
 * Parent element must use `position: relative` (and higher z-index when visible).
 */
export const WrongAnswerBubble = ({
  message = 'Oops! Not quite!',
  subtitle = 'Check the highlighted answer.',
}) => {
  const reduced = useReducedMotion();

  return (
    <motion.div
      role="alert"
      aria-live="polite"
      initial={reduced ? { opacity: 1 } : { opacity: 0, scale: 0.72, y: 10 }}
      animate={
        reduced
          ? { opacity: 1 }
          : { opacity: 1, scale: [0.72, 1.06, 0.98, 1], y: [10, -3, 0] }
      }
      exit={reduced ? undefined : { opacity: 0, scale: 0.88, y: 4 }}
      transition={{ duration: 0.34, ease: 'easeOut' }}
      className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2.5 z-40 w-max max-w-[min(255px,calc(100vw-2rem))]"
    >
      <div className="relative flex items-center gap-2.5 px-3 py-2 rounded-2xl bg-rose-50 border-2 border-rose-500 shadow-[0_8px_22px_-4px_rgba(225,29,72,0.28)]">
        <AccentTicks color="bg-rose-400" position="top-right" />
        <CloudPuffEffect />
        <span className="relative z-10 w-6 h-6 rounded-full bg-rose-600 text-white flex items-center justify-center shrink-0">
          <X className="w-3.5 h-3.5 stroke-[2.75]" />
        </span>
        <div className="relative z-10 text-left leading-tight">
          <p className="text-xs font-display font-bold text-rose-900 sm:whitespace-nowrap">
            {message}
          </p>
          {subtitle && (
            <p className="text-[11px] font-medium text-rose-700 sm:whitespace-nowrap">
              {subtitle}
            </p>
          )}
        </div>
        {/* Downward-pointing speech-bubble arrow */}
        <span
          aria-hidden="true"
          className="w-3 h-3 bg-rose-50 border-r-2 border-b-2 border-rose-500 rotate-45 absolute -bottom-[7px] left-1/2 -translate-x-1/2"
        />
      </div>
    </motion.div>
  );
};

/**
 * Playful reaction card displayed strictly after server confirmation for correct answers
 * (and subtle locked-in state when hidden). Wrong answers use WrongAnswerBubble anchored
 * directly above the clicked answer card — never a large red banner below options.
 */
export const AnswerReactionCard = ({
  revealNow,
  isCorrect,
  marksEarned = 0,
  speedBonus = 0,
  explanation = '',
  lockedMessage = 'Answer locked in. Results will be shown after the question.',
}) => {
  const reduced = useReducedMotion();
  const totalPoints = (Number(marksEarned) || 0) + (Number(speedBonus) || 0);

  if (!revealNow) {
    return (
      <motion.div
        initial={reduced ? false : { opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="p-4 rounded-xl border bg-lavender-50 border-lavender-200 text-navy-900 text-sm"
      >
        <p className="font-medium text-xs">{lockedMessage}</p>
      </motion.div>
    );
  }

  if (!isCorrect) {
    return null;
  }

  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 8, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.24, ease: 'easeOut' }}
      className="relative p-4 sm:p-5 rounded-xl border-2 bg-emerald-50 border-emerald-400 text-emerald-950 shadow-card"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="relative shrink-0 mt-0.5 w-8 h-8 flex items-center justify-center">
            <ConfettiStarBurst />
            <motion.div
              initial={reduced ? false : { scale: 0.5 }}
              animate={{ scale: [0.5, 1.2, 0.96, 1] }}
              transition={{ duration: 0.42, ease: 'easeOut' }}
              className="relative z-10 w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-sm"
            >
              <CheckCircle2 className="w-5 h-5" />
            </motion.div>
          </div>
          <div className="min-w-0">
            <p className="text-base font-display font-bold text-emerald-900">
              Awesome! Correct Answer!
            </p>
            <p className="text-xs font-medium text-emerald-800 mt-0.5">
              +{marksEarned} marks
              {speedBonus > 0 ? ` • +${speedBonus} speed bonus` : ''}
            </p>
            {explanation && (
              <p className="text-sm text-slate-700 mt-2 leading-relaxed">{explanation}</p>
            )}
          </div>
        </div>

        {totalPoints > 0 && <FloatingPoints points={totalPoints} />}
      </div>
    </motion.div>
  );
};

/**
 * Smooth numeric count-up for scores, percentages, and XP rewards.
 */
export const AnimatedCounter = ({ value = 0, duration = 600, prefix = '', suffix = '' }) => {
  const reduced = useReducedMotion();
  const target = Number.isFinite(Number(value)) ? Number(value) : 0;
  const [display, setDisplay] = useState(reduced ? target : 0);

  useEffect(() => {
    if (reduced) {
      setDisplay(target);
      return;
    }
    let frameId = 0;
    const startTime = performance.now();

    const step = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(target * eased));
      if (t < 1) {
        frameId = requestAnimationFrame(step);
      } else {
        setDisplay(target);
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [target, duration, reduced]);

  return (
    <span className="tabular-nums">
      {prefix}
      {display}
      {suffix}
    </span>
  );
};

/**
 * Smooth XP progress bar toward next level using authoritative server levelProgress.
 */
export const XpProgressBar = ({ level, totalXp, levelProgress, xpEarned = 0 }) => {
  const reduced = useReducedMotion();
  if (!levelProgress || typeof levelProgress.progressPercent !== 'number') return null;

  const pct = Math.min(100, Math.max(0, levelProgress.progressPercent));
  return (
    <div className="surface-card p-5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-navy-900 inline-flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-accent" />
          Level {level} Progress
        </span>
        <span className="font-mono text-slate-600 tabular-nums">
          <AnimatedCounter value={totalXp} duration={650} /> / {levelProgress.nextLevelXp} XP
          {xpEarned > 0 && (
            <span className="ml-2 font-semibold text-accent">
              (+<AnimatedCounter value={xpEarned} duration={550} /> XP)
            </span>
          )}
        </span>
      </div>
      <div className="h-2.5 rounded-full bg-lavender-100 border border-lavender-200/80 overflow-hidden">
        <motion.div
          initial={reduced ? { width: `${pct}%` } : { width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: reduced ? 0 : 0.7, ease: 'easeOut' }}
          className="h-full rounded-full bg-accent"
        />
      </div>
    </div>
  );
};

/**
 * Restrained celebration shown ONLY when the server confirms newly unlocked badge(s).
 */
export const EarnedBadgeCelebration = ({ badges = [] }) => {
  const reduced = useReducedMotion();
  if (!Array.isArray(badges) || badges.length === 0) return null;

  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.28, ease: 'easeOut' }}
      className="lavender-panel p-5 space-y-3"
    >
      <div className="flex items-center gap-2.5">
        <motion.div
          initial={reduced ? false : { scale: 0.7 }}
          animate={{ scale: [0.7, 1.12, 1] }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          className="w-9 h-9 rounded-lg bg-accent text-white flex items-center justify-center shrink-0"
        >
          <Award className="w-5 h-5" />
        </motion.div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-accent">
            {badges.length === 1 ? 'New Badge Earned' : `${badges.length} New Badges Earned`}
          </p>
          <p className="text-xs text-slate-600">Milestone unlocked from this completed session.</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {badges.map((b) => (
          <div
            key={b.code || b.title}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-white border border-lavender-200 text-xs"
          >
            <span className="font-semibold text-navy-900">{b.title}</span>
            {b.xpReward > 0 && (
              <span className="font-mono font-semibold text-accent">+{b.xpReward} XP</span>
            )}
          </div>
        ))}
      </div>
    </motion.div>
  );
};

/**
 * Subtle live status indicator dot for lobbies and active sessions.
 */
export const LivePulseDot = ({ tone = 'emerald', className = '' }) => {
  const reduced = useReducedMotion();
  const base = tone === 'accent' ? 'bg-accent' : tone === 'amber' ? 'bg-amber-400' : 'bg-emerald-400';
  return (
    <span className={`relative inline-flex h-2.5 w-2.5 shrink-0 ${className}`} aria-hidden="true">
      {!reduced && (
        <motion.span
          animate={{ scale: [1, 1.85], opacity: [0.6, 0] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'easeOut' }}
          className={`absolute inline-flex h-full w-full rounded-full ${base}`}
        />
      )}
      <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${base}`} />
    </span>
  );
};

/**
 * Sleek depleting countdown bar synced to server/question remaining seconds.
 */
export const TimerProgressBar = ({ secondsLeft = 0, totalSeconds = 30, paused = false }) => {
  const reduced = useReducedMotion();
  const max = Math.max(1, Number(totalSeconds) || 30);
  const pct = Math.min(100, Math.max(0, (Math.max(0, secondsLeft) / max) * 100));
  const urgent = !paused && secondsLeft > 0 && secondsLeft <= 5;
  const barColor = paused
    ? 'bg-slate-400'
    : urgent
    ? 'bg-amber-500'
    : pct <= 35
    ? 'bg-accent-light'
    : 'bg-accent';

  return (
    <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <motion.div
        animate={{ width: `${pct}%` }}
        transition={{ duration: reduced ? 0 : 0.28, ease: 'linear' }}
        className={`h-full rounded-full transition-colors ${barColor}`}
      />
    </div>
  );
};

const OPTION_THEMES = [
  {
    name: 'Violet',
    base: 'bg-violet-100/80 border-violet-300 border-l-violet-600 text-navy-900 shadow-[0_1px_2px_rgba(15,27,51,0.04)] hover:bg-violet-100 hover:border-violet-500 hover:shadow-card',
    selected: 'bg-violet-100 border-2 border-violet-600 border-l-violet-600 text-navy-900 ring-2 ring-violet-500/25 shadow-sm',
    chip: 'bg-violet-200/85 text-violet-900 border border-violet-300',
    chipActive: 'bg-violet-600 text-white border border-violet-600',
  },
  {
    name: 'Teal',
    base: 'bg-teal-100/75 border-teal-300 border-l-teal-700 text-navy-900 shadow-[0_1px_2px_rgba(15,27,51,0.04)] hover:bg-teal-100 hover:border-teal-500 hover:shadow-card',
    selected: 'bg-teal-100 border-2 border-teal-700 border-l-teal-700 text-navy-900 ring-2 ring-teal-600/20 shadow-sm',
    chip: 'bg-teal-200/85 text-teal-900 border border-teal-300',
    chipActive: 'bg-teal-700 text-white border border-teal-700',
  },
  {
    name: 'Amber',
    base: 'bg-amber-100/80 border-amber-300 border-l-amber-600 text-navy-900 shadow-[0_1px_2px_rgba(15,27,51,0.04)] hover:bg-amber-100 hover:border-amber-500 hover:shadow-card',
    selected: 'bg-amber-100 border-2 border-amber-600 border-l-amber-600 text-navy-900 ring-2 ring-amber-500/25 shadow-sm',
    chip: 'bg-amber-200/90 text-amber-950 border border-amber-300',
    chipActive: 'bg-amber-600 text-white border border-amber-600',
  },
  {
    name: 'Blue',
    base: 'bg-blue-100/80 border-blue-300 border-l-blue-700 text-navy-900 shadow-[0_1px_2px_rgba(15,27,51,0.04)] hover:bg-blue-100 hover:border-blue-500 hover:shadow-card',
    selected: 'bg-blue-100 border-2 border-blue-700 border-l-blue-700 text-navy-900 ring-2 ring-blue-600/20 shadow-sm',
    chip: 'bg-blue-200/85 text-blue-950 border border-blue-300',
    chipActive: 'bg-blue-700 text-white border border-blue-700',
  },
];

const OptionShapeSymbol = ({ index = 0 }) => {
  const variant = ((index % 4) + 4) % 4;
  if (variant === 0) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className="w-3.5 h-3.5 shrink-0" aria-hidden="true">
        <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="2.5" />
        <circle cx="12" cy="12" r="2.8" fill="currentColor" />
      </svg>
    );
  }
  if (variant === 1) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className="w-3.5 h-3.5 shrink-0" aria-hidden="true">
        <path d="M12 3.5L20 12L12 20.5L4 12L12 3.5Z" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
        <rect x="9.8" y="9.8" width="4.4" height="4.4" rx="0.8" transform="rotate(45 12 12)" fill="currentColor" />
      </svg>
    );
  }
  if (variant === 2) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className="w-3.5 h-3.5 shrink-0" aria-hidden="true">
        <path d="M10.7 4.7a1.5 1.5 0 0 1 2.6 0l7.2 12.6A1.5 1.5 0 0 1 19.2 19.5H4.8a1.5 1.5 0 0 1-1.3-2.2l7.2-12.6Z" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
        <circle cx="12" cy="14.5" r="1.8" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" className="w-3.5 h-3.5 shrink-0" aria-hidden="true">
      <rect x="4" y="4" width="16" height="16" rx="3.5" stroke="currentColor" strokeWidth="2.4" />
      <rect x="9" y="9" width="6" height="6" rx="1.2" fill="currentColor" />
    </svg>
  );
};

const resolveOptionIndex = (label, index) => {
  if (typeof index === 'number' && Number.isFinite(index)) return ((index % 4) + 4) % 4;
  if (typeof label === 'string' && label.length > 0) {
    const code = label.trim().toLowerCase().charCodeAt(0) - 97;
    if (code >= 0 && code < 26) return code % 4;
  }
  return 0;
};

/**
 * Tactile answer choice button with permanent soft Lectio colour tinting
 * (violet, teal, amber, blue) plus letter & geometric symbol markers.
 */
export const QuizOptionCard = ({
  label,
  text,
  index,
  chosen = false,
  disabled = false,
  submitted = false,
  reveal = false,
  isCorrect = false,
  showWrongBubble = true,
  showCorrectBubble = false,
  pointsEarned = 0,
  onClick,
}) => {
  const reduced = useReducedMotion();
  const displayWrongBubble = Boolean(reveal && chosen && !isCorrect && showWrongBubble);
  const displayCorrectBubble = Boolean(reveal && chosen && isCorrect && showCorrectBubble);
  const themeIdx = resolveOptionIndex(label, index);
  const theme = OPTION_THEMES[themeIdx];

  let containerCls = theme.base;
  let keyCls = theme.chip;

  if (reveal) {
    if (isCorrect) {
      containerCls = 'border-2 border-emerald-500 border-l-emerald-600 bg-emerald-50 text-emerald-950 shadow-sm';
      keyCls = 'bg-emerald-600 text-white border border-emerald-600';
    } else if (chosen) {
      containerCls = 'border-2 border-rose-500 border-l-rose-600 bg-rose-50 text-rose-950';
      keyCls = 'bg-rose-600 text-white border border-rose-600';
    } else {
      containerCls = `${theme.base} opacity-60`;
      keyCls = `${theme.chip} opacity-75`;
    }
  } else if (submitted && chosen) {
    containerCls = theme.selected;
    keyCls = theme.chipActive;
  } else if (chosen) {
    containerCls = theme.selected;
    keyCls = theme.chipActive;
  } else if (disabled) {
    containerCls = `${theme.base} opacity-65 cursor-not-allowed`;
  }

  return (
    <div className={`relative ${displayWrongBubble || displayCorrectBubble ? 'z-30' : ''}`}>
      <AnimatePresence>
        {displayWrongBubble && <WrongAnswerBubble />}
        {displayCorrectBubble && <CorrectAnswerBubble points={pointsEarned} />}
      </AnimatePresence>

      <motion.button
        type="button"
        disabled={disabled}
        onClick={onClick}
        whileHover={!disabled && !reduced ? { y: -1.5 } : undefined}
        whileTap={!disabled && !reduced ? { scale: 0.985, y: 0 } : undefined}
        animate={
          reveal && isCorrect && chosen && !reduced
            ? { y: [0, -7, 1, 0], scale: [1, 1.03, 0.99, 1] }
            : reveal && isCorrect && !reduced
            ? { scale: [1, 1.02, 1] }
            : reveal && chosen && !isCorrect && !reduced
            ? { x: [0, -6, 6, -3.5, 3.5, 0] }
            : undefined
        }
        transition={{ duration: 0.36, ease: 'easeOut' }}
        className={`w-full group p-4 rounded-xl border border-l-4 text-left text-sm font-semibold flex items-center justify-between gap-3 transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-accent/30 ${containerCls}`}
      >
        <span className="flex items-center gap-3 min-w-0">
          <span
            className={`px-2 h-8 rounded-lg font-mono text-xs font-bold inline-flex items-center justify-center gap-1 uppercase shrink-0 transition-colors ${keyCls}`}
          >
            <OptionShapeSymbol index={themeIdx} />
            <span>{label}</span>
          </span>
          <span className="leading-snug">{text}</span>
        </span>

        <span className="shrink-0 flex items-center gap-1.5">
          {reveal && isCorrect && (
            <motion.span
              initial={reduced ? false : { scale: 0.5, opacity: 0 }}
              animate={{ scale: [0.5, 1.15, 1], opacity: 1 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[11px] font-semibold whitespace-nowrap"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Correct Answer</span>
            </motion.span>
          )}
          {reveal && chosen && !isCorrect && (
            <XCircle className="w-[18px] h-[18px] text-rose-600" />
          )}
          {!reveal && submitted && chosen && (
            <span className="text-[11px] font-semibold text-accent">Locked</span>
          )}
        </span>
      </motion.button>
    </div>
  );
};

/**
 * Quick, energetic slide+fade wrapper for switching between quiz questions.
 */
export const QuestionTransition = ({ questionKey, children }) => {
  const reduced = useReducedMotion();
  return (
    <motion.div
      key={questionKey}
      initial={reduced ? false : { opacity: 0, y: 12, scale: 0.992 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={reduced ? undefined : { opacity: 0, y: -10, scale: 0.992 }}
      transition={{ duration: reduced ? 0 : 0.22, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  );
};
