import React, { useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Radio,
  Play,
  Pause,
  SkipForward,
  Square,
  Users,
  Eye,
  Copy,
  Trophy,
  PlusSquare,
  Clock,
  Pencil,
  Trash2,
} from 'lucide-react';
import { api } from '../../services/api';
import { createQuizSocket } from '../../services/socket';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Badge, Button, EmptyState, LoadingState, PageHeader } from '../../components/ui';
import { LivePulseDot, TimerProgressBar } from '../../components/quiz/QuizFeedbackMotion';
import { formatModeLabel } from '../../utils/format';

export const LiveQuizHostPage = () => {
  const { token } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const reduced = useReducedMotion();

  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMode, setSelectedMode] = useState('live_battle');

  // Active live session state
  const socketRef = useRef(null);
  const [session, setSession] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [teamLeaderboard, setTeamLeaderboard] = useState([]);
  const [currentQ, setCurrentQ] = useState(null);
  const [progress, setProgress] = useState({ answeredCount: 0, totalParticipants: 0 });
  const [summary, setSummary] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);

  const loadQuizzes = async () => {
    try {
      const { data } = await api.get('/quizzes');
      setQuizzes(data.quizzes || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuizzes();
    return () => {
      socketRef.current?.disconnect();
    };
  }, []);

  // Countdown tick synced to server endsAt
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

  const connectHostSocket = (sessionId) => {
    socketRef.current?.disconnect();
    const sock = createQuizSocket(token);
    socketRef.current = sock;

    sock.on('connect', () => {
      sock.emit('host:join', { sessionId }, (res) => {
        if (res?.error) {
          toast.error(res.error);
          return;
        }
        setSession(res.session);
        setLeaderboard(res.leaderboard || []);
        setTeamLeaderboard(res.teamLeaderboard || []);
        setCurrentQ(res.currentQuestion || null);
        if (res.progress) setProgress(res.progress);
      });
    });

    sock.on('lobby:updated', ({ leaderboard: lb }) => {
      const list = lb || [];
      setLeaderboard(list);
      setProgress((p) => ({ ...p, totalParticipants: list.length }));
    });

    sock.on('question:show', (payload) => {
      setSummary(null);
      setCurrentQ(payload);
      setProgress((p) => ({ answeredCount: 0, totalParticipants: p.totalParticipants }));
      setSession((prev) => (prev ? { ...prev, status: 'active', currentQuestionIndex: payload.index } : prev));
    });

    sock.on('question:progress', (p) => setProgress(p));

    sock.on('question:summary', (sum) => {
      setSummary(sum);
      setLeaderboard(sum.leaderboard || []);
      setTeamLeaderboard(sum.teamLeaderboard || []);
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

    sock.on('session:ended', ({ leaderboard: lb, teamLeaderboard: tlb }) => {
      setLeaderboard(lb || []);
      setTeamLeaderboard(tlb || []);
      setSession((prev) => (prev ? { ...prev, status: 'ended' } : prev));
      toast.success('Live session finished and results saved.');
    });
  };

  const launchSession = async (quizId) => {
    try {
      const { data } = await api.post('/sessions', { quizId, mode: selectedMode });
      connectHostSocket(data.session._id);
      toast.success(`Live session started — PIN ${data.session.gamePin}`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const emitHost = (event) => {
    if (!socketRef.current || !session) return;
    socketRef.current.emit(event, { sessionId: session._id }, (res) => {
      if (res?.error) toast.error(res.error);
    });
  };

  const handleDeleteQuiz = async (id) => {
    if (!window.confirm('Delete this quiz permanently?')) return;
    await api.delete(`/quizzes/${id}`);
    toast.success('Quiz deleted.');
    loadQuizzes();
  };

  // ACTIVE HOST CONSOLE
  if (session) {
    return (
      <div className="space-y-6 live-quiz-canvas rounded-2xl p-4 sm:p-6 border border-stone-200/80">
        <div className="bg-navy-900 text-white rounded-card p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-lavender-200 uppercase tracking-wider font-semibold">
              {session.status !== 'ended' ? (
                <LivePulseDot tone={session.status === 'paused' ? 'amber' : 'emerald'} />
              ) : (
                <Radio className="w-4 h-4 text-slate-400" />
              )}
              {formatModeLabel(session.mode)} • {formatModeLabel(session.status)}
            </div>
            <h1 className="font-display text-2xl font-bold mt-1">{session.quizTitle}</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="bg-navy-800 border border-navy-700 rounded-lg px-5 py-2.5 text-center">
              <p className="text-[10px] uppercase tracking-widest text-slate-400 font-semibold">Game PIN</p>
              <button
                onClick={() => { navigator.clipboard.writeText(session.gamePin); toast.info('Game PIN copied.'); }}
                className="font-mono text-2xl font-bold tracking-[0.2em] text-white inline-flex items-center gap-2"
              >
                {session.gamePin} <Copy className="w-4 h-4 text-lavender-300" />
              </button>
            </div>
            <div className="text-center">
              <p className="text-[10px] uppercase tracking-widest text-slate-400 font-semibold">Joined</p>
              <p className="font-display text-2xl font-bold inline-flex items-center gap-1.5">
                <Users className="w-4 h-4 text-lavender-300" /> {leaderboard.length}
              </p>
            </div>
          </div>
        </div>

        {/* Lobby View */}
        {session.status === 'lobby' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 surface-card p-8">
              <h2 className="text-lg font-bold text-navy-900">Waiting Lobby</h2>
                {session.gamePin && <div className="my-4 flex flex-col items-start gap-2">
                  <QRCodeSVG value={window.location.origin + '/join?pin=' + encodeURIComponent(session.gamePin)} size={160} />
                  <p className="text-xs text-slate-500">Students can scan to open the join page.</p>
                </div>}
              <p className="text-sm text-slate-500 mt-1">
                Students can join at <span className="font-mono font-semibold text-navy-900">/join</span> using Game PIN <span className="font-mono font-bold text-accent">{session.gamePin}</span>.
              </p>

              {leaderboard.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-400">
                  Waiting for students to connect...
                </div>
              ) : (
                <div className="mt-6 flex flex-wrap gap-2">
                  <AnimatePresence>
                    {leaderboard.map((p) => (
                      <motion.span
                        key={p.userId}
                        layout
                        initial={reduced ? false : { opacity: 0, scale: 0.85 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={reduced ? undefined : { opacity: 0, scale: 0.85 }}
                        transition={{ duration: 0.2 }}
                        className={`px-3 py-1.5 rounded-lg border text-sm font-medium ${
                          p.connected
                            ? 'bg-lavender-50 border-lavender-200 text-navy-900'
                            : 'bg-slate-50 border-slate-200 text-slate-400 line-through'
                        }`}
                      >
                        {p.displayName} {p.teamName ? `• ${p.teamName}` : ''}
                      </motion.span>
                    ))}
                  </AnimatePresence>
                </div>
              )}

              <div className="mt-8 pt-6 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <Button variant="secondary" onClick={() => emitHost('host:end_quiz')}>
                  Cancel Session
                </Button>
                <Button variant="primary" size="lg" onClick={() => emitHost('host:start_quiz')}>
                  <Play className="w-4 h-4" /> Start Quiz ({session.totalQuestions} questions)
                </Button>
              </div>
            </div>

            <div className="lg:col-span-4 lavender-panel p-6 space-y-3">
              <h3 className="text-sm font-bold text-navy-900">Session Rules</h3>
              <ul className="text-xs text-slate-700 space-y-2">
                <li>• Server-side timer keeps every screen synchronized.</li>
                <li>• Duplicate submissions are automatically blocked.</li>
                <li>• Disconnects recover cleanly when students rejoin.</li>
                <li>• Instant review: <strong>{session.answerSettings?.showAnswersImmediately ? 'On' : 'Off'}</strong></li>
              </ul>
            </div>
          </div>
        )}

        {/* Active / Paused / Review */}
        {['active', 'paused', 'question_review'].includes(session.status) && currentQ && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 space-y-5">
              <div className="surface-card p-6 space-y-4">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Badge tone="navy">Question {currentQ.index + 1} / {currentQ.total}</Badge>
                      <Badge tone="accent">{currentQ.question.marks} marks</Badge>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-xs font-medium text-slate-600 tabular-nums">
                        {progress.answeredCount} / {progress.totalParticipants || leaderboard.length} answered
                      </span>
                      <span
                        className={`font-mono text-base font-bold inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border tabular-nums ${
                          session.status === 'paused'
                            ? 'text-slate-600 bg-slate-100 border-slate-200'
                            : secondsLeft <= 5
                            ? 'text-amber-900 bg-amber-50 border-amber-300'
                            : 'text-navy-900 bg-slate-50 border-slate-200'
                        }`}
                      >
                        <Clock className="w-4 h-4" /> {secondsLeft}s
                      </span>
                    </div>
                  </div>
                  <TimerProgressBar
                    secondsLeft={secondsLeft}
                    totalSeconds={currentQ.question.timeLimit || 30}
                    paused={session.status !== 'active'}
                  />
                </div>

                <h2 className="text-xl font-bold text-navy-900 leading-snug">{currentQ.question.text}</h2>

                {/* Options with live distribution once summary arrives */}
                {currentQ.question.options?.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-5">
                    {currentQ.question.options.map((opt) => {
                      const count = summary?.optionCounts?.[opt.id] || 0;
                      const isCorrect = summary?.correctAnswers?.includes(opt.id);
                      const pct = summary?.answeredCount ? Math.round((count / summary.answeredCount) * 100) : 0;
                      return (
                        <div
                          key={opt.id}
                          className={`p-3.5 rounded-lg border ${
                            summary && isCorrect ? 'border-teal-600 bg-emerald-50/70' : 'border-slate-200 bg-white'
                          }`}
                        >
                          <div className="flex justify-between text-sm font-medium text-navy-900">
                            <span>{opt.text}</span>
                            {summary && <span className="font-mono text-xs text-slate-600">{count} ({pct}%)</span>}
                          </div>
                          {summary && (
                            <div className="h-1.5 rounded-full bg-slate-100 mt-2 overflow-hidden">
                              <motion.div
                                initial={reduced ? { width: `${pct}%` } : { width: 0 }}
                                animate={{ width: `${pct}%` }}
                                transition={{ duration: reduced ? 0 : 0.45, ease: 'easeOut' }}
                                className={`h-full rounded-full ${isCorrect ? 'bg-teal-600' : 'bg-slate-400'}`}
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {summary?.explanation && (
                  <div className="mt-4 p-3.5 rounded-lg bg-lavender-50 border border-lavender-200 text-xs text-slate-700">
                    <span className="font-semibold text-navy-900">Explanation:</span> {summary.explanation}
                  </div>
                )}

                {/* Controls */}
                <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap items-center gap-2.5">
                  {session.status === 'active' && (
                    <>
                      <Button variant="secondary" onClick={() => emitHost('host:pause')}>
                        <Pause className="w-4 h-4" /> Pause
                      </Button>
                      <Button variant="lavender" onClick={() => emitHost('host:reveal_answer')}>
                        <Eye className="w-4 h-4" /> Show Results
                      </Button>
                    </>
                  )}
                  {session.status === 'paused' && (
                    <Button variant="primary" onClick={() => emitHost('host:resume')}>
                      <Play className="w-4 h-4" /> Resume Timer
                    </Button>
                  )}
                  {session.status === 'question_review' && (
                    <Button variant="primary" onClick={() => emitHost('host:next_question')}>
                      <SkipForward className="w-4 h-4" />
                      {currentQ.index + 1 >= currentQ.total ? 'Finish & Show Final Standings' : 'Next Question'}
                    </Button>
                  )}
                  <Button variant="danger" className="ml-auto" onClick={() => emitHost('host:end_quiz')}>
                    <Square className="w-3.5 h-3.5" /> End Quiz
                  </Button>
                </div>
              </div>
            </div>

            {/* Live Leaderboard */}
            <div className="lg:col-span-4 space-y-4">
              {teamLeaderboard.length > 0 && (
                <div className="surface-card p-5">
                  <h3 className="text-sm font-bold text-navy-900 mb-3">Team Standings</h3>
                  <div className="space-y-2">
                    {teamLeaderboard.map((t) => (
                      <div key={t.name} className="flex items-center justify-between text-sm p-2 rounded bg-lavender-50">
                        <span className="font-semibold text-navy-900">{t.name}</span>
                        <span className="font-mono font-bold text-accent">{t.score}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="surface-card p-5">
                <h3 className="text-sm font-bold text-navy-900 mb-3 inline-flex items-center gap-1.5">
                  <Trophy className="w-4 h-4 text-amber-600" /> Live Leaderboard
                </h3>
                <div className="space-y-2 max-h-[380px] overflow-y-auto">
                  {leaderboard.map((p) => (
                    <motion.div
                      key={p.userId}
                      layout
                      transition={{ duration: reduced ? 0 : 0.25 }}
                      className="flex items-center justify-between p-2.5 rounded-lg border border-slate-100 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-5 h-5 rounded bg-navy-900 text-white font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
                          {p.rank}
                        </span>
                        <span className="font-semibold text-navy-900 truncate">{p.displayName}</span>
                      </div>
                      <span className="font-mono font-bold text-accent tabular-nums">{p.score}</span>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Session Ended */}
        {session.status === 'ended' && (
          <div className="surface-card p-8">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-bold text-navy-900">Session Complete — Final Leaderboard</h2>
                <p className="text-sm text-slate-500">All student results, XP rewards, and Mistake Notebooks have been saved.</p>
              </div>
              <Button variant="secondary" onClick={() => { socketRef.current?.disconnect(); setSession(null); }}>
                Back to Quizzes
              </Button>
            </div>
            <div className="space-y-2 max-w-2xl">
              {leaderboard.map((p) => (
                <div key={p.userId} className="flex items-center justify-between p-3.5 rounded-lg border border-slate-200">
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-md bg-navy-900 text-white font-mono text-xs font-bold flex items-center justify-center">
                      #{p.rank}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-navy-900">{p.displayName}</p>
                      <p className="text-xs text-slate-500">{p.correctCount} correct • {p.incorrectCount} incorrect</p>
                    </div>
                  </div>
                  <span className="font-mono text-base font-bold text-accent">{p.score} pts</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // QUIZ LAUNCHER LIST
  if (loading) return <LoadingState label="Loading your quizzes..." />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Real-Time Delivery"
        title="Live Quiz & Assessments"
        subtitle="Launch a multiplayer session with a unique Game PIN or manage saved drafts."
        actions={
          <Button variant="primary" onClick={() => navigate('/teacher/create-quiz')}>
            <PlusSquare className="w-4 h-4" /> Create Quiz
          </Button>
        }
      />

      <div className="surface-card p-4 flex flex-wrap items-center gap-3">
        <span className="text-xs font-semibold text-slate-600">Launch mode:</span>
        {[
          ['live_battle', 'Live Battle'],
          ['team_battle', 'Team Battle'],
          ['speed_challenge', 'Speed Challenge'],
        ].map(([val, label]) => (
          <button
            key={val}
            onClick={() => setSelectedMode(val)}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors ${
              selectedMode === val
                ? 'bg-navy-900 text-white border-navy-900'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {quizzes.length === 0 ? (
        <EmptyState
          icon={Radio}
          title="No quizzes created yet"
          description="Author your first quiz to start hosting interactive live sessions."
          action={<Button onClick={() => navigate('/teacher/create-quiz')}>Create Quiz</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {quizzes.map((q) => (
            <div key={q._id} className="surface-card p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Badge tone={q.status === 'published' ? 'success' : q.status === 'scheduled' ? 'info' : 'neutral'}>
                    {q.status}
                  </Badge>
                  <Badge tone="accent">{formatModeLabel(q.mode)}</Badge>
                </div>
                <h3 className="text-base font-bold text-navy-900 mt-3">{q.title}</h3>
                <p className="text-xs text-slate-500 mt-1">
                  {q.questions?.length || 0} questions • {q.totalMarks} marks
                  {q.classId?.name ? ` • ${q.classId.name}` : ''}
                </p>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => navigate(`/teacher/create-quiz?id=${q._id}`)}
                    className="p-1.5 rounded hover:bg-slate-100 text-slate-500 hover:text-navy-900"
                    title="Edit quiz"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteQuiz(q._id)}
                    className="p-1.5 rounded hover:bg-rose-50 text-slate-500 hover:text-rose-600"
                    title="Delete quiz"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <Button size="sm" variant="primary" onClick={() => launchSession(q._id)}>
                  <Radio className="w-3.5 h-3.5" /> Start Live
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
