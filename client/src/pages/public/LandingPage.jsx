import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Radio,
  CheckCircle2,
  XCircle,
  BookOpenCheck,
  BarChart3,
  ClipboardList,
  NotebookPen,
  Users2,
  ShieldCheck,
  Clock,
  ChevronRight,
  Layers,
} from 'lucide-react';
import { PublicNavbar } from '../../components/layout/PublicNavbar';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { Badge, Button } from '../../components/ui';
import {
  CorrectAnswerBubble,
  LivePulseDot,
  QuestionTransition,
  QuizOptionCard,
  WrongAnswerBubble,
} from '../../components/quiz/QuizFeedbackMotion';

const PREVIEW_QUESTIONS = [
  {
    topic: 'Algorithms • Complexity',
    text: 'Which time complexity describes binary search on a sorted array of n elements?',
    options: [
      { id: 'a', text: 'O(n)' },
      { id: 'b', text: 'O(log n)' },
      { id: 'c', text: 'O(n log n)' },
      { id: 'd', text: 'O(1)' },
    ],
    correct: 'b',
    explanation:
      'Binary search halves the remaining search interval on every comparison, yielding logarithmic O(log n) worst-case runtime.',
  },
  {
    topic: 'Cell Biology • Review Mode',
    text: 'Which organelle is primarily responsible for synthesizing ATP through oxidative phosphorylation?',
    options: [
      { id: 'a', text: 'Golgi apparatus' },
      { id: 'b', text: 'Ribosome' },
      { id: 'c', text: 'Mitochondrion' },
      { id: 'd', text: 'Lysosome' },
    ],
    correct: 'c',
    explanation:
      'The inner mitochondrial membrane houses the electron transport chain and ATP synthase required for cellular ATP production.',
  },
];

const HERO_PREVIEW = {
  topic: 'Data Structures • Sample Question',
  text: 'Which traversal visits a Binary Search Tree in ascending sorted order?',
  options: [
    {
      id: 'a',
      letter: 'A',
      name: 'Violet',
      text: 'Pre-order',
      card: 'bg-white border-violet-200 border-l-accent hover:bg-violet-50/70 hover:border-violet-400',
      chip: 'bg-violet-100 text-accent border-violet-200',
    },
    {
      id: 'b',
      letter: 'B',
      name: 'Teal',
      text: 'In-order',
      card: 'bg-white border-teal-200 border-l-teal-700 hover:bg-teal-50/70 hover:border-teal-400',
      chip: 'bg-teal-100 text-teal-800 border-teal-200',
    },
    {
      id: 'c',
      letter: 'C',
      name: 'Amber',
      text: 'Post-order',
      card: 'bg-white border-amber-200 border-l-amber-600 hover:bg-amber-50/80 hover:border-amber-400',
      chip: 'bg-amber-100 text-amber-800 border-amber-200',
    },
    {
      id: 'd',
      letter: 'D',
      name: 'Blue',
      text: 'Level-order',
      card: 'bg-white border-blue-200 border-l-blue-700 hover:bg-blue-50/70 hover:border-blue-400',
      chip: 'bg-blue-100 text-blue-800 border-blue-200',
    },
  ],
  correct: 'b',
  explanation:
    'In-order traversal visits the left subtree, then the current node, then the right subtree—producing keys in ascending order for a BST.',
};

const HeroChoiceMarker = ({ index }) => {
  const variant = index % 4;
  if (variant === 0) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className="w-3.5 h-3.5" aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="2.4" />
        <circle cx="12" cy="12" r="3" fill="currentColor" />
      </svg>
    );
  }
  if (variant === 1) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className="w-3.5 h-3.5" aria-hidden="true">
        <path d="M12 3L20.5 12L12 21L3.5 12L12 3Z" stroke="currentColor" strokeWidth="2.3" strokeLinejoin="round" />
        <rect x="9.75" y="9.75" width="4.5" height="4.5" rx="0.8" transform="rotate(45 12 12)" fill="currentColor" />
      </svg>
    );
  }
  if (variant === 2) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className="w-3.5 h-3.5" aria-hidden="true">
        <path d="M10.7 4.7a1.5 1.5 0 0 1 2.6 0l7.2 12.6A1.5 1.5 0 0 1 19.2 19.5H4.8a1.5 1.5 0 0 1-1.3-2.2l7.2-12.6Z" stroke="currentColor" strokeWidth="2.3" strokeLinejoin="round" />
        <circle cx="12" cy="14.5" r="1.8" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" className="w-3.5 h-3.5" aria-hidden="true">
      <rect x="4" y="4" width="16" height="16" rx="3.5" stroke="currentColor" strokeWidth="2.3" />
      <rect x="9" y="9" width="6" height="6" rx="1.2" fill="currentColor" />
    </svg>
  );
};

export const LandingPage = () => {
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const [pinInput, setPinInput] = useState('');
  const [heroChoice, setHeroChoice] = useState(null);
  const [qIndex, setQIndex] = useState(0);
  const [selected, setSelected] = useState(null);

  const currentQ = PREVIEW_QUESTIONS[qIndex];

  const handleJoinPin = (e) => {
    e.preventDefault();
    const clean = pinInput.replace(/\D/g, '').slice(0, 6);
    if (clean.length === 6) navigate(`/join?pin=${clean}`);
    else navigate('/join');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FCFCFA] text-ink-primary">
      <PublicNavbar />

      {/* HERO — Warm-white & soft-lavender surface matching Smart Classroom Platform theme */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#F6F4FF] via-[#FCFCFA] to-[#F1F8F6] border-b border-lavender-200/70">
        {/* Subtle ambient corner washes */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-lavender-200/45 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 -left-20 w-72 h-72 rounded-full bg-teal-100/50 blur-2xl"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7">
            <Badge tone="accent" className="mb-4 px-3 py-1 rounded-full bg-lavender-100 border-lavender-200">
              <span className="w-1.5 h-1.5 rounded-full bg-accent" aria-hidden="true" />
              Live quizzes &amp; classroom review
            </Badge>
            <h1 className="font-display text-3xl sm:text-[38px] lg:text-[42px] font-bold text-navy-900 leading-[1.18] tracking-tight max-w-xl">
              Run live quizzes, review answers, and help students practise what they miss.
            </h1>
            <p className="text-[15px] sm:text-base text-slate-600 mt-4 max-w-lg leading-relaxed">
              Teachers host quizzes with a 6-digit PIN, control when answers appear, and manage classes in one place. Students join in seconds, read explanations, and revisit weak topics.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Button variant="primary" size="lg" className="rounded-xl shadow-sm" onClick={() => navigate('/register/student')}>
                Get Started <ArrowRight className="w-4 h-4" />
              </Button>
              <Button variant="navy" size="lg" className="rounded-xl shadow-sm" onClick={() => navigate('/login?role=teacher')}>
                Teacher Login
              </Button>
              <Button variant="secondary" size="lg" className="rounded-xl border-lavender-200 bg-white hover:bg-lavender-50" onClick={() => navigate('/login?role=student')}>
                Student Login
              </Button>
            </div>

            {/* Compact Game PIN bar */}
            <form
              onSubmit={handleJoinPin}
              className="mt-7 p-2 bg-white border border-lavender-200/80 rounded-2xl shadow-elevated flex items-center gap-2 max-w-md"
            >
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 6-digit Game PIN"
                className="flex-1 px-3.5 py-2 text-sm font-mono tracking-widest text-navy-900 placeholder:font-sans placeholder:tracking-normal placeholder:text-slate-400 focus:outline-none bg-transparent"
              />
              <Button type="submit" variant="lavender" size="md" className="rounded-xl font-semibold">
                Join Quiz
              </Button>
            </form>
          </div>

          {/* Right column: Actual live quiz choice interface using a sample question (no invented metrics) */}
          <motion.div
            initial={reduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduced ? 0 : 0.3 }}
            className="lg:col-span-5"
          >
            <div className="bg-white border border-lavender-200/80 rounded-2xl shadow-elevated overflow-visible">
              <div className="bg-navy-900 text-white px-5 py-3.5 rounded-t-2xl flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <LivePulseDot tone="emerald" />
                  Live Quiz Interface
                </div>
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] bg-navy-800 border border-navy-700 px-2.5 py-1 rounded-lg text-lavender-200">
                  <Clock className="w-3 h-3" /> Sample
                </span>
              </div>

              <div className="p-5 sm:p-6 space-y-4 bg-lavender-50/40">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-medium">{HERO_PREVIEW.topic}</span>
                  {heroChoice && (
                    <button
                      type="button"
                      onClick={() => setHeroChoice(null)}
                      className="font-semibold text-accent hover:underline"
                    >
                      Try again
                    </button>
                  )}
                </div>

                <p className="text-[15px] font-bold text-navy-900 leading-snug">
                  {HERO_PREVIEW.text}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {HERO_PREVIEW.options.map((opt, idx) => {
                    const chosen = heroChoice === opt.id;
                    const isCorrectOpt = opt.id === HERO_PREVIEW.correct;
                    let cardCls = opt.card;
                    let chipCls = opt.chip;
                    let textCls = 'text-navy-900';

                    if (heroChoice) {
                      if (isCorrectOpt) {
                        cardCls = 'bg-emerald-50 border-2 border-emerald-500 border-l-emerald-600 ring-1 ring-emerald-500/20';
                        chipCls = 'bg-emerald-600 text-white border-emerald-600';
                        textCls = 'text-emerald-950';
                      } else if (chosen) {
                        cardCls = 'bg-rose-50 border-2 border-rose-500 border-l-rose-600';
                        chipCls = 'bg-rose-600 text-white border-rose-600';
                        textCls = 'text-rose-950';
                      } else {
                        cardCls = 'bg-white/75 border-slate-200 border-l-slate-300 opacity-65';
                        chipCls = 'bg-slate-100 text-slate-400 border-slate-200';
                        textCls = 'text-slate-500';
                      }
                    }

                    return (
                      <div key={opt.id} className={`relative ${heroChoice && chosen ? 'z-30' : ''}`}>
                        <AnimatePresence>
                          {heroChoice && chosen && !isCorrectOpt && <WrongAnswerBubble />}
                          {heroChoice && chosen && isCorrectOpt && <CorrectAnswerBubble points={0} />}
                        </AnimatePresence>
                        <motion.button
                          type="button"
                          disabled={Boolean(heroChoice)}
                          onClick={() => setHeroChoice(opt.id)}
                          whileHover={!heroChoice && !reduced ? { y: -1.5 } : undefined}
                          whileTap={!heroChoice && !reduced ? { scale: 0.985 } : undefined}
                          animate={
                            heroChoice && isCorrectOpt && chosen && !reduced
                              ? { y: [0, -7, 1, 0], scale: [1, 1.03, 0.99, 1] }
                              : heroChoice && chosen && !isCorrectOpt && !reduced
                              ? { x: [0, -6, 6, -3.5, 3.5, 0] }
                              : undefined
                          }
                          transition={{ duration: 0.36, ease: 'easeOut' }}
                          className={`w-full p-3 rounded-xl border border-l-4 text-left flex items-center gap-2.5 shadow-[0_1px_2px_rgba(15,27,51,0.03)] transition-colors focus:outline-none focus:ring-2 focus:ring-accent/30 ${cardCls}`}
                        >
                          <span className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${chipCls}`}>
                            <HeroChoiceMarker index={idx} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-[10px] font-mono font-bold uppercase text-slate-500">
                              {opt.letter}
                            </span>
                            <span className={`block text-sm font-semibold leading-tight truncate ${textCls}`}>
                              {opt.text}
                            </span>
                          </span>
                          {heroChoice && isCorrectOpt && (
                            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                          )}
                          {heroChoice && chosen && !isCorrectOpt && (
                            <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                          )}
                        </motion.button>
                      </div>
                    );
                  })}
                </div>

                {heroChoice ? (
                  <p className="pt-2 border-t border-lavender-200/70 text-xs text-slate-600 leading-relaxed">
                    <strong className="text-navy-900">Explanation:</strong> {HERO_PREVIEW.explanation}
                  </p>
                ) : (
                  <p className="pt-2 border-t border-lavender-200/70 text-xs text-slate-500">
                    Click any option to see how instant answer review works.
                  </p>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">Platform Capabilities</p>
          <h2 className="font-display text-3xl font-bold text-navy-900 mt-2">
            Every workflow of an active classroom, thoughtfully unified
          </h2>
          <p className="text-sm text-slate-600 mt-3 leading-relaxed">
            Move beyond single-use trivia games. Smart Classroom Platform connects live participation directly with long-term coursework, attendance records, and targeted student revision.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-10">
          {[
            {
              icon: Radio,
              chip: 'bg-teal-50 text-teal-700 border border-teal-200/80',
              title: 'Real-Time Live Quizzes',
              body: 'Unique 6-digit Game PINs, synchronized server-side timers, pause/resume controls, reconnection recovery, and duplicate submission protection.',
            },
            {
              icon: Layers,
              chip: 'bg-lavender-100 text-accent border border-lavender-200',
              title: 'Three-Mode Answer Review',
              body: 'Control whether students see answers immediately, after submission, or during detailed post-quiz review with full explanations and topic breakdowns.',
            },
            {
              icon: BookOpenCheck,
              chip: 'bg-amber-50 text-amber-700 border border-amber-200/80',
              title: 'Reusable Question Bank',
              body: 'Build MCQ, True/False, Multiple Select, Image-based, and Short Answer items once—tag by topic and difficulty, then reuse across cohorts.',
            },
            {
              icon: NotebookPen,
              chip: 'bg-blue-50 text-blue-700 border border-blue-200/80',
              title: 'Weak-Topic Revision',
              body: 'Incorrect answers automatically populate each student’s Mistake Notebook and generate focused revision quizzes from your question bank.',
            },
            {
              icon: ClipboardList,
              chip: 'bg-lavender-100 text-accent border border-lavender-200',
              title: 'Assignments & Attendance',
              body: 'Collect file submissions, grade with feedback, track daily and monthly attendance, and export formatted Excel and PDF reports.',
            },
            {
              icon: BarChart3,
              chip: 'bg-teal-50 text-teal-700 border border-teal-200/80',
              title: 'Actionable Analytics',
              body: 'Spot difficult questions, compare class accuracy, monitor response times, and track individual student growth across the semester.',
            },
          ].map(({ icon: Icon, chip, title, body }) => (
            <div key={title} className="border-t border-lavender-200/70 pt-5">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${chip}`}>
                <Icon className="w-[18px] h-[18px]" />
              </div>
              <h3 className="text-base font-bold text-navy-900">{title}</h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* INTERACTIVE QUIZ PREVIEW */}
      <section id="preview" className="bg-[#F5F3FF] border-y border-lavender-200/80 py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-accent">Try Instant Review</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-navy-900 mt-1">
                Experience how Smart Classroom Platform explains answers
              </h2>
            </div>
            <div className="flex gap-2">
              {PREVIEW_QUESTIONS.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => { setQIndex(idx); setSelected(null); }}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors ${
                    qIndex === idx
                      ? 'bg-navy-900 text-white border-navy-900'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  Sample {idx + 1}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white border border-lavender-200 rounded-card shadow-card p-6 sm:p-8 overflow-visible">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <Badge tone="navy">{currentQ.topic}</Badge>
                <span className="text-[11px] font-medium text-slate-400">
                  Sample {qIndex + 1} / {PREVIEW_QUESTIONS.length}
                </span>
              </div>
              <span className="text-xs text-slate-500">
                Interactive sample preview — no score saved
              </span>
            </div>

            <div className="w-full h-1.5 rounded-full bg-lavender-100 overflow-hidden mb-6">
              <motion.div
                animate={{ width: `${((qIndex + 1) / PREVIEW_QUESTIONS.length) * 100}%` }}
                transition={{ duration: reduced ? 0 : 0.3, ease: 'easeOut' }}
                className="h-full rounded-full bg-accent"
              />
            </div>

            <AnimatePresence mode="wait">
              <QuestionTransition questionKey={qIndex}>
                <h3 className="text-lg sm:text-xl font-bold text-navy-900 leading-snug mb-6">
                  {currentQ.text}
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {currentQ.options.map((opt) => (
                    <QuizOptionCard
                      key={opt.id}
                      label={opt.id}
                      text={opt.text}
                      chosen={selected === opt.id}
                      disabled={Boolean(selected)}
                      reveal={Boolean(selected)}
                      isCorrect={opt.id === currentQ.correct}
                      showCorrectBubble={opt.id === currentQ.correct}
                      pointsEarned={0}
                      onClick={() => setSelected(opt.id)}
                    />
                  ))}
                </div>

                {selected && (
                  <div className="mt-6 space-y-3">
                    <p className="text-xs text-slate-600 leading-relaxed px-1">
                      <strong className="text-navy-900">Explanation:</strong> {currentQ.explanation}
                    </p>
                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setSelected(null)}
                        className="text-xs font-medium text-slate-500 hover:text-navy-900"
                      >
                        Try again
                      </button>
                      <Button
                        variant="navy"
                        size="sm"
                        onClick={() => {
                          setQIndex((qIndex + 1) % PREVIEW_QUESTIONS.length);
                          setSelected(null);
                        }}
                      >
                        Next Sample <ChevronRight className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                )}
              </QuestionTransition>
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center max-w-xl mx-auto mb-14">
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">How It Works</p>
          <h2 className="font-display text-3xl font-bold text-navy-900 mt-2">
            From lesson plan to actionable insight in four steps
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { num: '01', tone: 'bg-lavender-100 text-accent', title: 'Organize your class', desc: 'Create classes, share a 6-character join code, and manage enrollments in one directory.' },
            { num: '02', tone: 'bg-teal-50 text-teal-700', title: 'Author assessments', desc: 'Draft multi-format quizzes with timers, marks, images, hints, and teacher explanations.' },
            { num: '03', tone: 'bg-amber-50 text-amber-700', title: 'Host live or assign', desc: 'Run synchronized Game PIN sessions or publish practice, speed, team, and homework modes.' },
            { num: '04', tone: 'bg-blue-50 text-blue-700', title: 'Review & reinforce', desc: 'Reveal explanations on schedule, export reports, and auto-build weak-topic revision sets.' },
          ].map((step) => (
            <div key={step.num} className="p-6 rounded-2xl border border-lavender-200/70 bg-white shadow-card">
              <span className={`inline-flex px-2.5 py-1 rounded-lg font-mono text-xs font-bold ${step.tone}`}>
                {step.num}
              </span>
              <h3 className="text-base font-bold text-navy-900 mt-4">{step.title}</h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* TEACHER & STUDENT BENEFITS */}
      <section id="roles" className="border-t border-lavender-200/70 bg-gradient-to-b from-[#FCFCFA] to-[#F6F4FF] py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-navy-900 text-white rounded-2xl p-8 flex flex-col justify-between shadow-elevated">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-lavender-200 uppercase tracking-wider">
                <ShieldCheck className="w-4 h-4" /> For Teachers & Admins
              </div>
              <h3 className="font-display text-2xl font-bold mt-3">
                Complete classroom command without tool sprawl
              </h3>
              <ul className="mt-6 space-y-3 text-sm text-slate-300">
                {[
                  'Unified teacher/admin role with controlled faculty approval',
                  'Server-validated scoring and duplicate submission prevention',
                  'Full control over answer visibility and explanation timing',
                  'Assignments, attendance logs, announcements, and doubt threads',
                  'One-click PDF and Excel performance & attendance exports',
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-lavender-300 mt-0.5 shrink-0" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button variant="primary" onClick={() => navigate('/register/teacher')}>
                Register as Teacher
              </Button>
              <Button
                variant="ghost"
                className="text-white hover:bg-navy-800"
                onClick={() => navigate('/login?role=teacher')}
              >
                Teacher Login
              </Button>
            </div>
          </div>

          <div className="bg-white border border-lavender-200/80 rounded-2xl p-8 flex flex-col justify-between shadow-card">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-accent uppercase tracking-wider">
                <Users2 className="w-4 h-4" /> For Students
              </div>
              <h3 className="font-display text-2xl font-bold text-navy-900 mt-3">
                Interactive learning designed to build real confidence
              </h3>
              <ul className="mt-6 space-y-3 text-sm text-slate-600">
                {[
                  'Join live classroom sessions in seconds with a 6-digit PIN',
                  'Learn from mistakes using explanations and the Mistake Notebook',
                  'Track XP, levels, daily streaks, badges, and fair leaderboards',
                  'Generate automatic revision quizzes focused on weak topics',
                  'Submit assignments, view attendance, and ask doubts anytime',
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-accent mt-0.5 shrink-0" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button variant="navy" onClick={() => navigate('/register/student')}>
                Create Student Account
              </Button>
              <Button variant="lavender" onClick={() => navigate('/join')}>
                Join Live Quiz
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="py-16 bg-[#FCFCFA] border-t border-lavender-200/70">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="font-display text-3xl font-bold text-navy-900">
            Ready to bring Smart Classroom Platform to your next lecture?
          </h2>
          <p className="text-sm text-slate-600 mt-3">
            Start running live quizzes, structured reviews, and clear classroom analytics today.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Button variant="primary" size="lg" onClick={() => navigate('/register/student')}>
              Get Started
            </Button>
            <Button variant="secondary" size="lg" onClick={() => navigate('/login')}>
              Sign In
            </Button>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
};
