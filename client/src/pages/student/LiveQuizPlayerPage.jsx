import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Clock,
  CheckCircle2,
  XCircle,
  Trophy,
  Lightbulb,
  Scissors,
  Users,
  ArrowRight,
  WifiOff,
  Lock,
} from 'lucide-react';
import { createQuizSocket } from '../../services/socket';
import { resolveAssetUrl } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Badge, Button, LoadingState } from '../../components/ui';
import { LectioLogo } from '../../components/brand/LectioLogo';
import {
  AnimatedCounter,
  AnswerReactionCard,
  CorrectAnswerBubble,
  EarnedBadgeCelebration,
  LivePulseDot,
  QuestionTransition,
  QuizStartToast,
  TimerProgressBar,
  WrongAnswerBubble,
  XpProgressBar,
} from '../../components/quiz/QuizFeedbackMotion';

// Distinct, original Lectio geometric markers & restrained high-contrast accent palettes
const ChoiceMarker = ({ index, className = 'w-4 h-4' }) => {
  const variant = index % 4;
  if (variant === 0) {
    // Concentric circle marker
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="2.4" />
        <circle cx="12" cy="12" r="3" fill="currentColor" />
      </svg>
    );
  }
  if (variant === 1) {
    // Stepped diamond marker
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path
          d="M12 3L20.5 12L12 21L3.5 12L12 3Z"
          stroke="currentColor"
          strokeWidth="2.3"
          strokeLinejoin="round"
        />
        <rect x="9.75" y="9.75" width="4.5" height="4.5" rx="0.8" transform="rotate(45 12 12)" fill="currentColor" />
      </svg>
    );
  }
  if (variant === 2) {
    // Rounded delta / triangle marker
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path
          d="M10.7 4.7a1.5 1.5 0 0 1 2.6 0l7.2 12.6A1.5 1.5 0 0 1 19.2 19.5H4.8a1.5 1.5 0 0 1-1.3-2.2l7.2-12.6Z"
          stroke="currentColor"
          strokeWidth="2.3"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="14.5" r="1.8" fill="currentColor" />
      </svg>
    );
  }
  // Notched rounded square marker
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="4" width="16" height="16" rx="3.5" stroke="currentColor" strokeWidth="2.3" />
      <rect x="9" y="9" width="6" height="6" rx="1.2" fill="currentColor" />
    </svg>
  );
};

const CHOICE_THEMES = [
  {
    name: 'Violet',
    card: 'bg-violet-100/80 border-violet-300 border-l-violet-600 hover:bg-violet-100 hover:border-violet-500',
    chip: 'bg-violet-200/85 text-violet-900 border-violet-300',
    chipActive: 'bg-violet-600 text-white border-violet-600',
    selected: 'bg-violet-100 border-2 border-violet-600 border-l-violet-600 ring-2 ring-violet-500/25',
    badge: 'bg-violet-200 text-violet-950',
  },
  {
    name: 'Teal',
    card: 'bg-teal-100/75 border-teal-300 border-l-teal-700 hover:bg-teal-100 hover:border-teal-500',
    chip: 'bg-teal-200/85 text-teal-900 border-teal-300',
    chipActive: 'bg-teal-700 text-white border-teal-700',
    selected: 'bg-teal-100 border-2 border-teal-700 border-l-teal-700 ring-2 ring-teal-600/20',
    badge: 'bg-teal-200 text-teal-950',
  },
  {
    name: 'Amber',
    card: 'bg-amber-100/80 border-amber-300 border-l-amber-600 hover:bg-amber-100 hover:border-amber-500',
    chip: 'bg-amber-200/90 text-amber-950 border-amber-300',
    chipActive: 'bg-amber-600 text-white border-amber-600',
    selected: 'bg-amber-100 border-2 border-amber-600 border-l-amber-600 ring-2 ring-amber-500/25',
    badge: 'bg-amber-200 text-amber-950',
  },
  {
    name: 'Blue',
    card: 'bg-blue-100/80 border-blue-300 border-l-blue-700 hover:bg-blue-100 hover:border-blue-500',
    chip: 'bg-blue-200/85 text-blue-950 border-blue-300',
    chipActive: 'bg-blue-700 text-white border-blue-700',
    selected: 'bg-blue-100 border-2 border-blue-700 border-l-blue-700 ring-2 ring-blue-600/20',
    badge: 'bg-blue-200 text-blue-950',
  },
];

const POLYGON_RINGS = [
  { scale: 1.0, rot: 0, opacity: 0.28, width: 1.6 },
  { scale: 0.84, rot: 11, opacity: 0.26, width: 1.5 },
  { scale: 0.69, rot: 22, opacity: 0.25, width: 1.4 },
  { scale: 0.56, rot: 33, opacity: 0.24, width: 1.3 },
  { scale: 0.45, rot: 45, opacity: 0.22, width: 1.2 },
  { scale: 0.35, rot: 56, opacity: 0.2, width: 1.1 },
  { scale: 0.27, rot: 68, opacity: 0.18, width: 1.0 },
];

const StudentQuizBackdrop = ({ reduced }) => (
  <div className="pointer-events-none absolute inset-0 overflow-hidden z-0" aria-hidden="true">
    {/* Faint architectural horizon grid lines behind the polygon tunnel */}
    <div
      className="absolute inset-0 opacity-[0.09]"
      style={{
        backgroundImage:
          'linear-gradient(to right, rgba(244, 180, 230, 0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(244, 180, 230, 0.28) 1px, transparent 1px)',
        backgroundSize: '110px 78px',
        maskImage: 'radial-gradient(ellipse 75% 75% at 50% 50%, black 20%, transparent 90%)',
        WebkitMaskImage: 'radial-gradient(ellipse 75% 75% at 50% 50%, black 20%, transparent 90%)',
      }}
    />

    {/* Layered nested magenta/rose polygon tunnel lines creating depth */}
    <motion.svg
      viewBox="0 0 1000 700"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      animate={reduced ? undefined : { rotate: [0, 360], scale: [1, 1.03, 1] }}
      transition={
        reduced
          ? undefined
          : {
              rotate: { duration: 130, repeat: Infinity, ease: 'linear' },
              scale: { duration: 20, repeat: Infinity, ease: 'easeInOut' },
            }
      }
      className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[135vmax] h-[135vmax]"
    >
      <defs>
        <linearGradient id="polyTunnelGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#d946ef" stopOpacity="0.95" />
          <stop offset="50%" stopColor="#ec4899" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#a855f7" stopOpacity="0.9" />
        </linearGradient>
      </defs>
      <g transform="translate(500 350)">
        {POLYGON_RINGS.map((ring, idx) => (
          <polygon
            key={idx}
            points="0,-460 398,-230 398,230 0,460 -398,230 -398,-230"
            stroke="url(#polyTunnelGrad)"
            strokeWidth={ring.width}
            strokeOpacity={ring.opacity}
            strokeLinejoin="round"
            transform={`rotate(${ring.rot}) scale(${ring.scale})`}
          />
        ))}
      </g>
    </motion.svg>

    {/* Top-left vivid 3D extruded magenta plus sign */}
    <motion.div
      animate={reduced ? undefined : { y: [0, -14, 0], rotate: [-14, -6, -14] }}
      transition={reduced ? undefined : { duration: 11, repeat: Infinity, ease: 'easeInOut' }}
      className="absolute top-[7%] left-[-12px] sm:left-[3%] w-24 h-24 sm:w-32 sm:h-32 drop-shadow-[0_18px_28px_rgba(217,70,239,0.45)]"
    >
      <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
        <defs>
          <linearGradient id="plusFrontL" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ff7ae5" />
            <stop offset="55%" stopColor="#e13cb4" />
            <stop offset="100%" stopColor="#b02291" />
          </linearGradient>
          <linearGradient id="plusSideL" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#a21c84" />
            <stop offset="100%" stopColor="#6b115c" />
          </linearGradient>
        </defs>
        {/* Back extrusion depth */}
        <path
          d="M52 16h24v32h32v24H76v32H52V72H20V48h32z"
          fill="url(#plusSideL)"
          transform="translate(-10, 8)"
        />
        {/* Side bevel connectors */}
        <polygon points="42,24 52,16 52,48 42,56" fill="#9c187f" />
        <polygon points="42,80 52,72 52,104 42,112" fill="#82136b" />
        <polygon points="10,80 20,72 52,72 42,80" fill="#8f1875" />
        <polygon points="66,80 76,72 108,72 98,80" fill="#7c1266" />
        {/* Bright front face */}
        <path
          d="M52 16h24v32h32v24H76v32H52V72H20V48h32z"
          fill="url(#plusFrontL)"
          stroke="#ffbef2"
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />
      </svg>
    </motion.div>

    {/* Small white pearl dot near top-left plus */}
    <motion.span
      animate={reduced ? undefined : { y: [0, -8, 0] }}
      transition={reduced ? undefined : { duration: 9, repeat: Infinity, ease: 'easeInOut' }}
      className="absolute top-[25%] left-[9%] w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full shadow-[0_6px_14px_rgba(0,0,0,0.28)]"
      style={{
        background: 'radial-gradient(circle at 32% 28%, #ffffff 0%, #e5e7eb 58%, #9ca3af 100%)',
      }}
    />

    {/* Upper-left-center vivid 3D cyan triangle (sits well above card on desktop/tablet) */}
    <motion.div
      animate={reduced ? undefined : { y: [0, 10, 0], rotate: [-12, -2, -12] }}
      transition={reduced ? undefined : { duration: 13, repeat: Infinity, ease: 'easeInOut' }}
      className="hidden md:block absolute top-[10%] left-[22%] w-16 h-16 drop-shadow-[0_12px_24px_rgba(56,189,248,0.45)]"
    >
      <svg viewBox="0 0 90 90" className="w-full h-full overflow-visible">
        <defs>
          <linearGradient id="cyanTriFront" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#67e8f9" />
            <stop offset="55%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#818cf8" />
          </linearGradient>
        </defs>
        <path
          d="M45 10 L80 72 L10 72 Z M45 27 L25 62 L65 62 Z"
          fill="#2563eb"
          fillOpacity="0.65"
          fillRule="evenodd"
          transform="translate(-5, 5)"
        />
        <path
          d="M45 10 L80 72 L10 72 Z M45 27 L25 62 L65 62 Z"
          fill="url(#cyanTriFront)"
          fillRule="evenodd"
          stroke="#cffafe"
          strokeOpacity="0.6"
          strokeWidth="1"
          strokeLinejoin="round"
        />
      </svg>
    </motion.div>

    {/* Top-right vivid 3D magenta plus sign */}
    <motion.div
      animate={reduced ? undefined : { y: [0, -11, 0], rotate: [16, 25, 16] }}
      transition={reduced ? undefined : { duration: 12, repeat: Infinity, ease: 'easeInOut' }}
      className="hidden sm:block absolute top-[11%] right-[13%] w-16 h-16 sm:w-20 sm:h-20 drop-shadow-[0_14px_24px_rgba(232,67,183,0.45)]"
    >
      <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
        <path
          d="M48 16h24v32h32v24H72v32H48V72H16V48h32z"
          fill="#7e1268"
          transform="translate(7, 7)"
        />
        <path
          d="M48 16h24v32h32v24H72v32H48V72H16V48h32z"
          fill="url(#plusFrontL)"
          stroke="#ffc4f4"
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />
      </svg>
    </motion.div>

    {/* Right-edge LARGE vivid 3D glossy magenta sphere */}
    <motion.div
      animate={reduced ? undefined : { y: [0, -16, 0], scale: [1, 1.03, 1] }}
      transition={reduced ? undefined : { duration: 14, repeat: Infinity, ease: 'easeInOut' }}
      className="absolute top-[28%] -right-14 sm:-right-10 lg:right-[-24px] w-32 h-32 sm:w-44 sm:h-44 lg:w-52 lg:h-52 rounded-full shadow-[0_24px_60px_rgba(217,70,239,0.48),inset_-18px_-22px_36px_rgba(74,10,82,0.7)]"
      style={{
        background:
          'radial-gradient(circle at 30% 26%, #ffa6ef 0%, #ea42c2 30%, #c026a2 62%, #6d1577 92%, #4a0d54 100%)',
      }}
    >
      {/* Crisp specular highlight */}
      <span className="absolute top-[18%] left-[22%] w-[26%] h-[18%] rounded-full bg-white/30 blur-[8px] -rotate-[25deg]" />
    </motion.div>

    {/* Right-edge medium glossy silver-white pearl sphere */}
    <motion.span
      animate={reduced ? undefined : { y: [0, 12, 0] }}
      transition={reduced ? undefined : { duration: 10, repeat: Infinity, ease: 'easeInOut' }}
      className="hidden sm:block absolute top-[46%] right-[10%] lg:right-[11%] w-10 h-10 lg:w-12 lg:h-12 rounded-full shadow-[0_14px_26px_rgba(0,0,0,0.35),inset_-6px_-8px_14px_rgba(71,85,105,0.42)]"
      style={{
        background:
          'radial-gradient(circle at 32% 28%, #ffffff 0%, #f1f5f9 42%, #cbd5e1 76%, #64748b 100%)',
      }}
    />

    {/* Bottom-left LARGE glossy periwinkle/lavender-blue sphere */}
    <motion.div
      animate={reduced ? undefined : { y: [0, -14, 0], x: [0, 6, 0] }}
      transition={reduced ? undefined : { duration: 15, repeat: Infinity, ease: 'easeInOut' }}
      className="absolute bottom-[8%] -left-10 sm:left-[2%] w-24 h-24 sm:w-32 sm:h-32 rounded-full shadow-[0_22px_45px_rgba(99,102,241,0.45),inset_-12px_-16px_26px_rgba(55,48,163,0.6)]"
      style={{
        background:
          'radial-gradient(circle at 30% 26%, #e0e7ff 0%, #a5b4fc 36%, #818cf8 66%, #4f46e5 100%)',
      }}
    >
      <span className="absolute top-[18%] left-[22%] w-[28%] h-[18%] rounded-full bg-white/35 blur-[6px] -rotate-[20deg]" />
    </motion.div>

    {/* Bottom-left-inner medium glossy vivid magenta sphere */}
    <motion.div
      animate={reduced ? undefined : { y: [0, 12, 0] }}
      transition={reduced ? undefined : { duration: 12, repeat: Infinity, ease: 'easeInOut' }}
      className="hidden sm:block absolute bottom-[18%] left-[12%] w-14 h-14 lg:w-16 lg:h-16 rounded-full shadow-[0_16px_30px_rgba(217,70,239,0.45),inset_-8px_-10px_16px_rgba(88,16,84,0.65)]"
      style={{
        background:
          'radial-gradient(circle at 30% 26%, #ff9ce8 0%, #e13cb4 42%, #9d1786 84%, #581252 100%)',
      }}
    />

    {/* Tiny glossy pearl dot bottom-left */}
    <span
      className="hidden md:block absolute bottom-[16%] left-[10%] w-2.5 h-2.5 rounded-full shadow-md"
      style={{ background: 'radial-gradient(circle at 32% 28%, #ffffff 0%, #cbd5e1 100%)' }}
    />

    {/* Bottom-right vivid 3D extruded cyan & periwinkle X shape */}
    <motion.div
      animate={reduced ? undefined : { y: [0, -14, 0], rotate: [10, 18, 10] }}
      transition={reduced ? undefined : { duration: 13, repeat: Infinity, ease: 'easeInOut' }}
      className="absolute bottom-[-8px] sm:bottom-[4%] right-[-10px] sm:right-[3%] w-24 h-24 sm:w-32 sm:h-32 drop-shadow-[0_18px_32px_rgba(34,211,238,0.45)]"
    >
      <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
        <defs>
          <linearGradient id="cyanXFront" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#a5b4fc" />
            <stop offset="55%" stopColor="#818cf8" />
            <stop offset="100%" stopColor="#6366f1" />
          </linearGradient>
          <linearGradient id="cyanXSide" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#67e8f9" />
            <stop offset="100%" stopColor="#06b6d4" />
          </linearGradient>
        </defs>
        {/* Cyan 3D extrusion bevel */}
        <path
          d="M52 16h24v32h32v24H76v32H52V72H20V48h32z"
          fill="url(#cyanXSide)"
          transform="rotate(45 64 60) translate(-11, 7)"
        />
        {/* Periwinkle front face */}
        <path
          d="M52 16h24v32h32v24H76v32H52V72H20V48h32z"
          fill="url(#cyanXFront)"
          stroke="#e0f2fe"
          strokeOpacity="0.65"
          strokeWidth="1.2"
          transform="rotate(45 64 60)"
        />
      </svg>
    </motion.div>

    {/* Bottom-right-inner vivid 3D magenta hollow triangle */}
    <motion.div
      animate={reduced ? undefined : { y: [0, 10, 0], rotate: [18, 28, 18] }}
      transition={reduced ? undefined : { duration: 11, repeat: Infinity, ease: 'easeInOut' }}
      className="hidden sm:block absolute bottom-[7%] right-[17%] w-16 h-16 drop-shadow-[0_14px_26px_rgba(236,72,153,0.48)]"
    >
      <svg viewBox="0 0 90 90" className="w-full h-full overflow-visible">
        <defs>
          <linearGradient id="magTriFront" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ff7ae5" />
            <stop offset="60%" stopColor="#e13cb4" />
            <stop offset="100%" stopColor="#a21c84" />
          </linearGradient>
        </defs>
        <path
          d="M45 12 L79 73 L11 73 Z M45 29 L26 63 L64 63 Z"
          fill="#6b115c"
          fillRule="evenodd"
          transform="translate(-5, 5)"
        />
        <path
          d="M45 12 L79 73 L11 73 Z M45 29 L26 63 L64 63 Z"
          fill="url(#magTriFront)"
          fillRule="evenodd"
          stroke="#ffc4f4"
          strokeOpacity="0.55"
          strokeWidth="1"
          strokeLinejoin="round"
        />
      </svg>
    </motion.div>

    {/* Small pearl dots bottom-right */}
    <motion.span
      animate={reduced ? undefined : { y: [0, -7, 0] }}
      transition={reduced ? undefined : { duration: 8, repeat: Infinity, ease: 'easeInOut' }}
      className="hidden md:block absolute bottom-[11%] right-[15%] w-3.5 h-3.5 rounded-full shadow-[0_6px_12px_rgba(0,0,0,0.3)]"
      style={{ background: 'radial-gradient(circle at 32% 28%, #ffffff 0%, #e2e8f0 58%, #94a3b8 100%)' }}
    />
    <span
      className="hidden lg:block absolute bottom-[22%] right-[14%] w-2 h-2 rounded-full shadow-sm"
      style={{ background: 'radial-gradient(circle at 32% 28%, #ffffff 0%, #cbd5e1 100%)' }}
    />
  </div>
);

export const LiveQuizPlayerPage = () => {
  const { pin } = useParams();
  const [params] = useSearchParams();
  const preferredTeam = params.get('team') || '';
  const { token } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const reduced = useReducedMotion();

  const socketRef = useRef(null);
  const submittingRef = useRef(false);
  const [connecting, setConnecting] = useState(true);
  const [connected, setConnected] = useState(true);
  const [session, setSession] = useState(null);
  const [participant, setParticipant] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [currentQ, setCurrentQ] = useState(null);
  const [selected, setSelected] = useState([]);
  const [shortText, setShortText] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [summary, setSummary] = useState(null);
  const [personalResult, setPersonalResult] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [removedOptions, setRemovedOptions] = useState([]);
  const [hintText, setHintText] = useState('');
  const [showStartToast, setShowStartToast] = useState(false);
  const startToastTimerRef = useRef(null);

  useEffect(() => {
    const sock = createQuizSocket(token);
    socketRef.current = sock;

    const joinRoom = () => {
      sock.emit('student:join', { gamePin: pin, teamName: preferredTeam }, (res) => {
        setConnecting(false);
        if (res?.error) {
          toast.error(res.error);
          navigate('/student/join-quiz');
          return;
        }
        setSession(res.session);
        setParticipant(res.participant);
        setLeaderboard(res.leaderboard || []);
        setCurrentQ(res.currentQuestion || null);
        const already = Boolean(res.alreadyAnswered);
        submittingRef.current = already;
        setSubmitted(already);
      });
    };

    sock.on('connect', () => {
      setConnected(true);
      joinRoom();
    });
    sock.on('disconnect', () => setConnected(false));

    sock.on('lobby:updated', ({ leaderboard: lb }) => setLeaderboard(lb || []));

    sock.on('question:show', (payload) => {
      setCurrentQ(payload);
      setSummary(null);
      setFeedback(null);
      setSelected([]);
      setShortText('');
      submittingRef.current = false;
      setSubmitted(false);
      setRemovedOptions([]);
      setHintText('');
      if (payload?.index === 0) {
        setShowStartToast(true);
        clearTimeout(startToastTimerRef.current);
        startToastTimerRef.current = setTimeout(() => setShowStartToast(false), 2400);
      }
      setSession((prev) => (prev ? { ...prev, status: 'active' } : prev));
    });

    sock.on('question:summary', (sum) => {
      setSummary(sum);
      setLeaderboard(sum.leaderboard || []);
      setSession((prev) => (prev ? { ...prev, status: 'question_review' } : prev));
    });

    sock.on('session:paused', ({ remainingMs }) => {
      setSecondsLeft(Math.ceil((remainingMs || 0) / 1000));
      setSession((prev) => (prev ? { ...prev, status: 'paused' } : prev));
    });

    sock.on('session:resumed', ({ endsAt }) => {
      setCurrentQ((q) => (q ? { ...q, endsAt } : q));
      setSession((prev) => (prev ? { ...prev, status: 'active' } : prev));
    });

    sock.on('session:personal_result', (res) => setPersonalResult(res));

    sock.on('session:ended', ({ leaderboard: lb }) => {
      setLeaderboard(lb || []);
      setSession((prev) => (prev ? { ...prev, status: 'ended' } : prev));
    });

    return () => {
      clearTimeout(startToastTimerRef.current);
      sock.disconnect();
    };
  }, [pin, token]);

  useEffect(() => {
    if (!session || session.status !== 'active' || !currentQ?.endsAt) return;
    const tick = () => {
      const diff = Math.max(0, Math.ceil((new Date(currentQ.endsAt).getTime() - Date.now()) / 1000));
      setSecondsLeft(diff);
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [session?.status, currentQ?.endsAt]);

  const submitAnswer = (overrideAnswers = null) => {
    if (submittingRef.current || submitted || !socketRef.current || !session || !currentQ) return;
    const answers =
      overrideAnswers ??
      (currentQ.question.type === 'short_answer'
        ? shortText.trim()
          ? [shortText.trim()]
          : []
        : selected);
    if (answers.length === 0) return;

    submittingRef.current = true;
    setSubmitted(true);
    socketRef.current.emit(
      'student:submit_answer',
      {
        sessionId: session._id,
        questionId: currentQ.question._id,
        selectedAnswers: answers,
      },
      (res) => {
        if (res?.error) {
          toast.error(res.error);
          submittingRef.current = false;
          setSubmitted(false);
          return;
        }
        setFeedback(res);
      }
    );
  };

  const toggleOption = (optId) => {
    if (submittingRef.current || submitted || session?.status !== 'active') return;
    if (currentQ.question.type === 'multi_select') {
      setSelected((prev) =>
        prev.includes(optId) ? prev.filter((id) => id !== optId) : [...prev, optId]
      );
    } else {
      setSelected([optId]);
      // Instant click submit for single-choice live speed!
      submitAnswer([optId]);
    }
  };

  const usePowerUp = (powerUp) => {
    if (!socketRef.current || !session) return;
    socketRef.current.emit('student:powerup', { sessionId: session._id, powerUp }, (res) => {
      if (res?.error) {
        toast.error(res.error);
        return;
      }
      if (res.removeOptionIds) setRemovedOptions(res.removeOptionIds);
      if (res.hint) setHintText(res.hint);
      setParticipant((p) =>
        p ? { ...p, powerUpsUsed: [...(p.powerUpsUsed || []), powerUp] } : p
      );
    });
  };

  if (connecting) return <LoadingState label="Joining live classroom session..." />;

  const isAnswerScreen =
    ['active', 'paused', 'question_review'].includes(session?.status) && Boolean(currentQ);

  return (
    <div
      className="min-h-screen flex flex-col relative overflow-x-clip"
      style={{
        background:
          'radial-gradient(ellipse 56% 52% at 54% 48%, rgba(214, 128, 134, 0.38) 0%, rgba(160, 74, 132, 0.2) 48%, rgba(56, 36, 92, 0) 80%), radial-gradient(ellipse 46% 42% at 88% 36%, rgba(232, 72, 188, 0.28) 0%, rgba(56, 36, 92, 0) 75%), radial-gradient(ellipse 42% 40% at 14% 82%, rgba(99, 102, 241, 0.26) 0%, rgba(56, 36, 92, 0) 72%), linear-gradient(135deg, #3c2a63 0%, #503472 38%, #6d4375 72%, #4a2d67 100%)',
      }}
    >
      <StudentQuizBackdrop reduced={reduced} />
      {/* Slim Live Top Bar */}
      <header className="relative z-10 bg-navy-900 text-white px-4 sm:px-6 h-14 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <LectioLogo light size="sm" />
          <span className="hidden sm:inline font-mono text-xs text-lavender-200 bg-navy-800 px-2.5 py-1 rounded">
            PIN {pin}
          </span>
        </div>
        <div className="flex items-center gap-3 text-xs">
          {!connected && (
            <span className="inline-flex items-center gap-1 text-amber-300">
              <WifiOff className="w-3.5 h-3.5" /> Reconnecting...
            </span>
          )}
          {participant?.teamName && <Badge tone="accent">{participant.teamName}</Badge>}
          <span className="font-semibold">{participant?.displayName}</span>
        </div>
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center p-4 sm:p-6">
        {/* Waiting Lobby */}
        {session?.status === 'lobby' && (
          <motion.div
            initial={reduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="surface-card max-w-lg w-full p-8 text-center space-y-5"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-lavender-100 border border-lavender-200 text-xs font-semibold text-accent">
              <LivePulseDot tone="accent" /> Waiting Lobby
            </div>
            <h1 className="font-display text-2xl font-bold text-navy-900">{session.quizTitle}</h1>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-navy-900 text-white font-mono text-sm font-bold tracking-[0.22em]">
              PIN {pin}
            </div>
            <p className="text-sm text-slate-600">
              You are in! Waiting for your teacher to start the quiz.
            </p>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-lavender-50 border border-lavender-200 text-xs font-semibold text-navy-900">
              <Users className="w-4 h-4 text-accent" />{' '}
              <span className="tabular-nums">{leaderboard.length}</span> participant(s) ready
            </div>
            <div className="flex flex-wrap justify-center gap-2 pt-2 min-h-[36px]">
              <AnimatePresence>
                {leaderboard.slice(0, 18).map((p) => (
                  <motion.span
                    key={p.userId}
                    layout
                    initial={reduced ? false : { opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={reduced ? undefined : { opacity: 0, scale: 0.85 }}
                    transition={{ duration: 0.2 }}
                    className={`px-3 py-1 rounded-lg border text-xs font-medium ${
                      p.connected === false
                        ? 'bg-slate-50 border-slate-200 text-slate-400'
                        : 'bg-white border-lavender-200 text-navy-900 shadow-[0_1px_2px_rgba(15,27,51,0.04)]'
                    }`}
                  >
                    {p.displayName}
                  </motion.span>
                ))}
              </AnimatePresence>
            </div>
          </motion.div>
        )}

        {/* Active Question */}
        {isAnswerScreen && (
          <div className="max-w-4xl w-full space-y-5">
            <QuizStartToast show={showStartToast} title="Quiz started!" subtitle="Good luck — read carefully." />
            <AnimatePresence mode="wait">
            <QuestionTransition questionKey={currentQ.question._id}>
            <div className="space-y-4">
              {/* White Lectio Question & Timer Card */}
              <div className="rounded-2xl bg-white text-navy-900 border border-lavender-200 shadow-elevated overflow-hidden">
                <div className="px-5 py-4 sm:px-7 sm:py-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-lavender-50 border border-lavender-200 text-xs font-semibold text-navy-900">
                        <LivePulseDot tone={session.status === 'paused' ? 'amber' : 'emerald'} />
                        Question {currentQ.index + 1} of {currentQ.total}
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-lavender-100 border border-lavender-200 text-xs font-semibold text-accent">
                        {currentQ.question.marks} pts
                      </span>
                      {currentQ.question.topic && (
                        <span className="hidden sm:inline px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-[11px] font-medium text-slate-600">
                          {currentQ.question.topic}
                        </span>
                      )}
                    </div>

                    <motion.span
                      animate={
                        secondsLeft <= 5 && secondsLeft > 0 && session.status === 'active' && !reduced
                          ? { scale: [1, 1.07, 1] }
                          : undefined
                      }
                      transition={{ duration: 0.6, repeat: Infinity }}
                      className={`font-mono text-base sm:text-lg font-bold inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border tabular-nums ${
                        session.status === 'paused'
                          ? 'text-slate-600 bg-slate-100 border-slate-200'
                          : secondsLeft <= 5
                          ? 'text-amber-900 bg-amber-100 border-amber-300'
                          : 'text-navy-900 bg-lavender-50 border-lavender-200'
                      }`}
                      aria-live="polite"
                    >
                      <Clock className="w-4 h-4 shrink-0" />
                      {session.status === 'paused' ? 'PAUSED' : `${secondsLeft}s`}
                    </motion.span>
                  </div>

                  <h2 className="font-display text-xl sm:text-2xl lg:text-[26px] font-bold text-navy-900 leading-snug">
                    {currentQ.question.text}
                  </h2>

                  {currentQ.question.imageUrl && (
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-2 mx-auto w-full flex justify-center">
                      <img
                        src={resolveAssetUrl(currentQ.question.imageUrl)}
                        alt="Question"
                        className="max-h-60 rounded-lg object-contain"
                      />
                    </div>
                  )}

                  {/* Power-ups */}
                  {session.status === 'active' && !submitted && session.powerUps && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {session.powerUps.fiftyFifty && ['mcq', 'image_based'].includes(currentQ.question.type) && (
                        <button
                          type="button"
                          disabled={participant?.powerUpsUsed?.includes('fifty_fifty')}
                          onClick={() => usePowerUp('fifty_fifty')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-lavender-100 hover:bg-lavender-200 text-accent border border-lavender-200 transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
                        >
                          <Scissors className="w-3.5 h-3.5" /> 50:50
                        </button>
                      )}
                      {session.powerUps.hint && (
                        <button
                          type="button"
                          disabled={participant?.powerUpsUsed?.includes('hint')}
                          onClick={() => usePowerUp('hint')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-lavender-100 hover:bg-lavender-200 text-accent border border-lavender-200 transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
                        >
                          <Lightbulb className="w-3.5 h-3.5" /> Hint
                        </button>
                      )}
                    </div>
                  )}

                  {hintText && (
                    <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                      <strong>Hint:</strong> {hintText}
                    </div>
                  )}
                </div>

                {/* Visible countdown bar along the white question card bottom */}
                <div className="px-5 pb-3 sm:px-7 bg-slate-50 border-t border-slate-100 pt-2.5">
                  <TimerProgressBar
                    secondsLeft={secondsLeft}
                    totalSeconds={currentQ.question.timeLimit || 30}
                    paused={session.status !== 'active'}
                  />
                </div>
              </div>

              {/* Large Touch-Friendly Answer Choices */}
              {currentQ.question.type === 'short_answer' ? (
                (() => {
                  const shortWrong = Boolean(feedback?.revealNow && !feedback?.isCorrect);
                  const shortCorrect = Boolean(feedback?.revealNow && feedback?.isCorrect);
                  const realPts = (Number(feedback?.marksEarned) || 0) + (Number(feedback?.speedBonus) || 0);
                  return (
                    <div className={`relative ${shortWrong || shortCorrect ? 'z-30' : ''}`}>
                      <AnimatePresence>
                        {shortWrong && <WrongAnswerBubble />}
                        {shortCorrect && <CorrectAnswerBubble points={realPts} />}
                      </AnimatePresence>
                      <div className={`bg-white border rounded-2xl p-5 shadow-card flex flex-col sm:flex-row gap-3 ${
                        shortCorrect
                          ? 'border-2 border-emerald-500 bg-emerald-50/40'
                          : shortWrong
                          ? 'border-2 border-rose-500 bg-rose-50/40'
                          : 'border-lavender-200'
                      }`}>
                        <input
                          className="input-field flex-1 text-base py-3"
                          disabled={submitted || session.status !== 'active'}
                          value={shortText}
                          onChange={(e) => setShortText(e.target.value)}
                          placeholder="Type your answer..."
                        />
                        <Button
                          size="lg"
                          disabled={submitted || !shortText.trim() || session.status !== 'active'}
                          onClick={() => submitAnswer()}
                        >
                          Submit Answer
                        </Button>
                      </div>
                    </div>
                  );
                })()
              ) : (() => {
                const revealNow = Boolean(feedback?.revealNow || summary?.correctAnswers?.length > 0);
                const opts = (currentQ.question.options || []).filter((o) => !removedOptions.includes(o.id));
                const firstWrongChosenId = revealNow
                  ? opts.find((o) => {
                      const isCorrectOpt =
                        summary?.correctAnswers?.includes(o.id) ||
                        feedback?.correctAnswers?.includes(o.id);
                      return selected.includes(o.id) && !isCorrectOpt;
                    })?.id
                  : null;
                const firstCorrectChosenId = revealNow
                  ? opts.find((o) => {
                      const isCorrectOpt =
                        summary?.correctAnswers?.includes(o.id) ||
                        feedback?.correctAnswers?.includes(o.id);
                      return selected.includes(o.id) && isCorrectOpt;
                    })?.id
                  : null;
                const realPointsEarned =
                  feedback?.revealNow && feedback?.isCorrect
                    ? (Number(feedback.marksEarned) || 0) + (Number(feedback.speedBonus) || 0)
                    : 0;

                return (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {(currentQ.question.options || []).map((opt, idx) => {
                    if (removedOptions.includes(opt.id)) return null;
                    const theme = CHOICE_THEMES[idx % CHOICE_THEMES.length];
                    const chosen = selected.includes(opt.id);
                    const isCorrectOpt =
                      summary?.correctAnswers?.includes(opt.id) ||
                      feedback?.correctAnswers?.includes(opt.id);
                    const reveal = revealNow;
                    const showWrongBubble = reveal && chosen && !isCorrectOpt && opt.id === firstWrongChosenId;
                    const showCorrectBubble =
                      reveal && chosen && isCorrectOpt && Boolean(feedback?.revealNow && feedback?.isCorrect) && opt.id === firstCorrectChosenId;
                    const letter = String.fromCharCode(65 + idx);
                    const disabled = submitted || session.status !== 'active';

                    let cardCls = theme.card;
                    let chipCls = theme.chip;
                    let textCls = 'text-navy-900';

                    if (reveal) {
                      if (isCorrectOpt) {
                        cardCls = 'bg-emerald-50 border-2 border-emerald-500 border-l-emerald-600 ring-2 ring-emerald-500/20 shadow-sm';
                        chipCls = 'bg-emerald-600 text-white border-emerald-600';
                        textCls = 'text-emerald-950';
                      } else if (chosen) {
                        cardCls = 'bg-rose-50 border-2 border-rose-500 border-l-rose-600';
                        chipCls = 'bg-rose-600 text-white border-rose-600';
                        textCls = 'text-rose-950';
                      } else {
                        cardCls = 'bg-white/70 border-slate-200 border-l-slate-300 opacity-65';
                        chipCls = 'bg-slate-100 text-slate-400 border-slate-200';
                        textCls = 'text-slate-500';
                      }
                    } else if (chosen) {
                      cardCls = theme.selected;
                      chipCls = theme.chipActive;
                    } else if (disabled) {
                      cardCls = `${theme.card} opacity-60 cursor-not-allowed`;
                    }

                    return (
                      <div key={opt.id} className={`relative ${showWrongBubble || showCorrectBubble ? 'z-30' : ''}`}>
                        <AnimatePresence>
                          {showWrongBubble && <WrongAnswerBubble />}
                          {showCorrectBubble && <CorrectAnswerBubble points={realPointsEarned} />}
                        </AnimatePresence>
                        <motion.button
                          type="button"
                          disabled={disabled}
                          onClick={() => toggleOption(opt.id)}
                          whileHover={!disabled && !reduced ? { y: -2 } : undefined}
                          whileTap={!disabled && !reduced ? { scale: 0.985, y: 0 } : undefined}
                          animate={
                            reveal && isCorrectOpt && chosen && !reduced
                              ? { y: [0, -8, 2, 0], scale: [1, 1.035, 0.99, 1] }
                              : reveal && isCorrectOpt && !reduced
                              ? { scale: [1, 1.025, 1] }
                              : reveal && chosen && !isCorrectOpt && !reduced
                              ? { x: [0, -7, 7, -4, 4, 0] }
                              : undefined
                          }
                          transition={{ duration: 0.36, ease: 'easeOut' }}
                          className={`w-full min-h-[76px] p-4 sm:p-5 rounded-xl border border-l-4 text-left flex items-center justify-between gap-3.5 shadow-card transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-accent/35 ${cardCls}`}
                        >
                          <span className="flex items-center gap-3.5 min-w-0">
                            <span
                              className={`w-10 h-10 rounded-lg border flex flex-col items-center justify-center shrink-0 transition-colors ${chipCls}`}
                            >
                              <ChoiceMarker index={idx} className="w-4 h-4" />
                              <span className="sr-only">
                                Option {letter} ({theme.name})
                              </span>
                            </span>
                            <span className="min-w-0">
                              <span className="block text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500">
                                {letter} • {theme.name}
                              </span>
                              <span className={`block text-base font-semibold leading-snug break-words ${textCls}`}>
                                {opt.text}
                              </span>
                            </span>
                          </span>

                          <span className="shrink-0 flex flex-col items-end gap-1">
                            {reveal && isCorrectOpt && (
                              <motion.span
                                initial={reduced ? false : { scale: 0.6, opacity: 0 }}
                                animate={{ scale: [0.6, 1.15, 1], opacity: 1 }}
                                transition={{ duration: 0.28, ease: 'easeOut' }}
                                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[11px] font-semibold whitespace-nowrap"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" /> Correct Answer
                              </motion.span>
                            )}
                            {reveal && chosen && !isCorrectOpt && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-900 border border-rose-300 text-[11px] font-semibold">
                                <XCircle className="w-3.5 h-3.5" /> Your pick
                              </span>
                            )}
                            {!reveal && submitted && chosen && (
                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${theme.badge}`}>
                                <Lock className="w-3 h-3" /> Locked
                              </span>
                            )}
                          </span>
                        </motion.button>
                      </div>
                    );
                  })}
                </div>
                );
              })()}

              {currentQ.question.type === 'multi_select' && !submitted && session.status === 'active' && (
                <div className="flex justify-end">
                  <Button size="lg" disabled={selected.length === 0} onClick={() => submitAnswer()}>
                    Lock Selected Answers ({selected.length})
                  </Button>
                </div>
              )}

              {/* Locked-in state only when answers are hidden; revealed answers use anchored bubbles above clicked cards */}
              {feedback && !feedback.revealNow && (
                <AnswerReactionCard
                  revealNow={false}
                  isCorrect={false}
                  lockedMessage={feedback.message || 'Answer locked in! Waiting for reveal.'}
                />
              )}

              {feedback?.revealNow && feedback?.explanation && (
                <p className="text-xs text-slate-600 leading-relaxed px-1">
                  <strong className="text-navy-900">Explanation:</strong> {feedback.explanation}
                </p>
              )}

              {summary?.explanation && !feedback?.explanation && (
                <p className="text-xs text-slate-600 leading-relaxed px-1">
                  <strong className="text-navy-900">Explanation:</strong> {summary.explanation}
                </p>
              )}
            </div>
            </QuestionTransition>
            </AnimatePresence>

            {summary?.leaderboard?.length > 0 && (
              <motion.div
                initial={reduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="surface-card p-5"
              >
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 inline-flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5 text-amber-600" /> Top Standings
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {summary.leaderboard.slice(0, 3).map((p) => (
                    <motion.div
                      key={p.userId}
                      layout
                      className="p-2.5 rounded-lg bg-lavender-50 border border-lavender-200 flex items-center justify-between text-xs"
                    >
                      <span className="font-semibold text-navy-900 truncate">#{p.rank} {p.displayName}</span>
                      <span className="font-mono font-bold text-accent tabular-nums">{p.score}</span>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
          </div>
        )}

        {/* Ended */}
        {session?.status === 'ended' && (
          <motion.div
            initial={reduced ? false : { opacity: 0, scale: 0.98, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            className="surface-card max-w-xl w-full p-8 text-center space-y-5"
          >
            <motion.div
              initial={reduced ? false : { scale: 0.6 }}
              animate={{ scale: [0.6, 1.12, 1] }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
              className="w-14 h-14 rounded-2xl bg-lavender-100 border border-lavender-200 flex items-center justify-center mx-auto"
            >
              <Trophy className="w-7 h-7 text-accent" />
            </motion.div>
            <h1 className="font-display text-2xl font-bold text-navy-900">Quiz Finished!</h1>
            {personalResult && (
              <div className="space-y-4 text-left">
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="p-3 rounded-lg bg-lavender-50 border border-lavender-200">
                    <p className="text-[11px] text-slate-500">Rank</p>
                    <p className="font-display text-xl font-bold text-navy-900">#{personalResult.rank}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-lavender-50 border border-lavender-200">
                    <p className="text-[11px] text-slate-500">Accuracy</p>
                    <p className="font-display text-xl font-bold text-teal-700">
                      <AnimatedCounter value={personalResult.accuracy} suffix="%" />
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-lavender-50 border border-lavender-200">
                    <p className="text-[11px] text-slate-500">XP Earned</p>
                    <p className="font-display text-xl font-bold text-accent">
                      <AnimatedCounter value={personalResult.xpEarned} prefix="+" />
                    </p>
                  </div>
                </div>
                {personalResult.levelProgress && (
                  <XpProgressBar
                    level={personalResult.level}
                    totalXp={personalResult.totalXp}
                    levelProgress={personalResult.levelProgress}
                    xpEarned={personalResult.xpEarned}
                  />
                )}
                <EarnedBadgeCelebration badges={personalResult.newBadges} />
              </div>
            )}

            <div className="flex flex-wrap justify-center gap-3 pt-2">
              {personalResult?.resultId && (
                <Button
                  variant="primary"
                  onClick={() =>
                    navigate(`/results/${personalResult.resultId}`, {
                      state: {
                        gamification: {
                          xpAwarded: personalResult.xpEarned,
                          totalXp: personalResult.totalXp,
                          level: personalResult.level,
                          levelProgress: personalResult.levelProgress,
                          newBadges: personalResult.newBadges || [],
                        },
                      },
                    })
                  }
                >
                  Review Answers <ArrowRight className="w-4 h-4" />
                </Button>
              )}
              <Button variant="secondary" onClick={() => navigate('/student/dashboard')}>
                Back to Dashboard
              </Button>
            </div>
          </motion.div>
        )}
      </main>
    </div>
  );
};
