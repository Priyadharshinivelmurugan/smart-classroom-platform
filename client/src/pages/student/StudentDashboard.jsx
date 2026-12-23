import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  KeyRound,
  Flame,
  Trophy,
  ArrowRight,
  NotebookPen,
  Sparkles,
  Megaphone,
  CalendarClock,
  CheckCircle2,
} from 'lucide-react';
import { api } from '../../services/api';
import { Avatar, Badge, Button, EmptyState, LoadingState } from '../../components/ui';
import { AnimatedCounter } from '../../components/quiz/QuizFeedbackMotion';
import { formatDateTime, formatModeLabel } from '../../utils/format';

export const StudentDashboard = () => {
  const [data, setData] = useState(null);
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const reduced = useReducedMotion();

  useEffect(() => {
    api.get('/dashboard/student').then((res) => setData(res.data)).finally(() => setLoading(false));
  }, []);

  const handleQuickJoin = (e) => {
    e.preventDefault();
    const clean = pin.replace(/\D/g, '').slice(0, 6);
    if (clean.length === 6) navigate(`/student/live/${clean}`);
    else navigate('/student/join-quiz');
  };

  if (loading) return <LoadingState label="Preparing your learning hub..." />;
  const p = data?.profile || {};
  const upcoming = data?.upcomingQuizzes || [];
  const recent = data?.recentResults || [];
  const announcements = data?.announcements || [];
  const daily = data?.dailyChallenge;

  return (
    <div className="space-y-6">
      {/* Top personalized hero strip — distinct from teacher dashboard */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 surface-card p-6 flex flex-col justify-between bg-gradient-to-br from-white via-white to-lavender-50">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Avatar name={p.fullName} src={p.avatarUrl} size="lg" className="bg-accent" />
              <div>
                <p className="text-xs font-semibold text-accent uppercase tracking-wider">
                  {p.studentId || 'Student'} • {p.className || p.department}
                </p>
                <h1 className="font-display text-2xl font-bold text-navy-900 mt-0.5">
                  Welcome back, {p.fullName?.split(' ')[0]}
                </h1>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-xs font-bold text-amber-800 inline-flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5" /> <AnimatedCounter value={p.streak || 0} /> day streak
              </div>
              <div className="px-3 py-1.5 rounded-lg bg-lavender-100 border border-lavender-200 text-xs font-bold text-accent inline-flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5" /> Rank #<AnimatedCounter value={p.leaderboardRank || 1} />
              </div>
            </div>
          </div>

          {/* XP level progress bar */}
          <div className="mt-6">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-semibold text-navy-900">Level {p.level || 1} Scholar</span>
              <span className="font-mono text-slate-600 tabular-nums">
                <AnimatedCounter value={p.xp || 0} /> / {p.nextLevelXp || 200} XP
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-lavender-100 overflow-hidden border border-lavender-200/80">
              <motion.div
                initial={reduced ? { width: `${p.progressPercent || 0}%` } : { width: 0 }}
                animate={{ width: `${p.progressPercent || 0}%` }}
                transition={{ duration: reduced ? 0 : 0.7, ease: 'easeOut' }}
                className="h-full bg-accent rounded-full"
              />
            </div>
            <div className="mt-3 flex flex-wrap gap-5 text-xs text-slate-600">
              <span>Avg Accuracy: <strong className="text-navy-900">{p.avgAccuracy || 0}%</strong></span>
              <span>
                Mistake Notebook:{' '}
                <Link to="/student/mistakes" className="font-semibold text-accent hover:underline">
                  {p.unresolvedMistakes || 0} to review
                </Link>
              </span>
            </div>
          </div>
        </div>

        {/* Quick Join Live Quiz Card */}
        <div className="lg:col-span-4 bg-navy-900 text-white rounded-card p-6 flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-lavender-200">
              <KeyRound className="w-3.5 h-3.5" /> Live Classroom
            </div>
            <h2 className="font-display text-xl font-bold mt-2">Join a Live Quiz</h2>
            <p className="text-xs text-slate-300 mt-1">
              Enter the 6-digit Game PIN displayed by your teacher.
            </p>
          </div>
          <form onSubmit={handleQuickJoin} className="mt-5 space-y-2.5">
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
              placeholder="000 000"
              className="w-full px-4 py-2.5 rounded-control bg-navy-800 border border-navy-600 text-white text-center font-mono text-lg tracking-[0.25em] placeholder:text-slate-500 focus:outline-none focus:border-accent-light"
            />
            <Button type="submit" variant="primary" className="w-full">
              Enter Lobby <ArrowRight className="w-4 h-4" />
            </Button>
          </form>
        </div>
      </div>

      {/* Daily Challenge & Mistake Revision Callout */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="lavender-panel p-5 flex items-center justify-between gap-4 transition-transform duration-150 hover:-translate-y-0.5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-white text-accent flex items-center justify-center border border-lavender-200 shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-accent">Daily Challenge</p>
              <h3 className="text-sm font-bold text-navy-900 mt-0.5">
                {daily ? daily.title : 'Keep your streak active'}
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                {daily ? `${daily.questionCount} questions • ${daily.totalMarks} marks` : 'Visit Daily Challenge for today’s sprint.'}
              </p>
            </div>
          </div>
          <Button size="sm" onClick={() => navigate('/student/daily-challenge')}>Open</Button>
        </div>

        <div className="surface-card p-5 flex items-center justify-between gap-4 transition-all duration-150 hover:-translate-y-0.5 hover:shadow-elevated">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center border border-amber-200 shrink-0">
              <NotebookPen className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-700">Smart Revision</p>
              <h3 className="text-sm font-bold text-navy-900 mt-0.5">
                {p.unresolvedMistakes > 0
                  ? `${p.unresolvedMistakes} missed question(s) saved`
                  : 'Mistake Notebook is clear'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">Practice your weak topics with instant explanations.</p>
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={() => navigate('/student/mistakes')}>Review</Button>
        </div>
      </div>

      {/* Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Upcoming quizzes */}
        <div className="lg:col-span-7 surface-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-navy-900">Available & Upcoming Quizzes</h2>
            <Link to="/student/practice" className="text-xs font-semibold text-accent hover:underline">
              Practice Zone
            </Link>
          </div>
          {upcoming.length === 0 ? (
            <EmptyState
              icon={CalendarClock}
              title="No quizzes assigned yet"
              description="Join a class with a teacher code or wait for your instructor to publish a quiz."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {upcoming.map((q) => (
                <div key={q._id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-navy-900">{q.title}</h3>
                    <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-slate-500">
                      <Badge tone="accent">{formatModeLabel(q.mode)}</Badge>
                      <span>{q.questionCount} questions</span>
                      {q.classId?.name && <span>• {q.classId.name}</span>}
                    </div>
                  </div>
                  <Button variant="lavender" size="sm" onClick={() => navigate(`/student/attempt/${q._id}`)}>
                    Start
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Announcements + Recent Results */}
        <div className="lg:col-span-5 space-y-5">
          <div className="surface-card p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-navy-900 inline-flex items-center gap-1.5">
                <Megaphone className="w-4 h-4 text-accent" /> Announcements
              </h2>
              <Link to="/student/announcements" className="text-xs font-medium text-accent hover:underline">
                All
              </Link>
            </div>
            {announcements.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">No recent announcements.</p>
            ) : (
              <div className="space-y-2.5">
                {announcements.map((a) => (
                  <Link
                    key={a._id}
                    to="/student/announcements"
                    className={`block p-3 rounded-lg border text-xs ${
                      !a.isRead ? 'bg-lavender-50 border-lavender-200' : 'border-slate-100 bg-slate-50/50'
                    }`}
                  >
                    <p className="font-semibold text-navy-900">{a.title}</p>
                    <p className="text-slate-500 mt-0.5 line-clamp-1">{a.body}</p>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="surface-card p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-navy-900 inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-teal-700" /> Recent Results
              </h2>
              <Link to="/student/history" className="text-xs font-medium text-accent hover:underline">
                History
              </Link>
            </div>
            {recent.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">Complete a quiz to see scores here.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {recent.slice(0, 4).map((r) => (
                  <Link
                    key={r._id}
                    to={`/results/${r._id}`}
                    className="py-2.5 flex items-center justify-between gap-2 hover:bg-slate-50/60"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-navy-900 truncate">{r.quiz?.title || 'Quiz'}</p>
                      <p className="text-[11px] text-slate-400">{formatDateTime(r.completedAt)}</p>
                    </div>
                    <Badge tone={r.accuracy >= 75 ? 'success' : r.accuracy >= 50 ? 'warning' : 'danger'}>
                      {r.accuracy}%
                    </Badge>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
