import React, { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  MinusCircle,
  Clock,
  Target,
  Award,
  Trophy,
  Lock,
} from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Badge, LoadingState, PageHeader, StatTile } from '../../components/ui';
import {
  AnimatedCounter,
  EarnedBadgeCelebration,
  XpProgressBar,
} from '../../components/quiz/QuizFeedbackMotion';
import { formatDateTime, formatModeLabel, formatSeconds } from '../../utils/format';

export const ResultReviewPage = () => {
  const { resultId } = useParams();
  const location = useLocation();
  const reduced = useReducedMotion();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/results/${resultId}`).then((r) => setData(r.data)).finally(() => setLoading(false));
  }, [resultId]);

  if (loading) return <LoadingState label="Loading detailed result review..." />;
  if (!data?.result) return <p className="text-sm text-slate-500 py-10 text-center">Result not found.</p>;

  const { result, reviewItems, answerVisibility } = data;
  const gamification = location.state?.gamification || null;
  const backLink = user?.role === 'teacher' ? '/teacher/analytics' : '/student/history';

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <Link to={backLink} className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-navy-900">
        <ArrowLeft className="w-3.5 h-3.5" /> Back
      </Link>

      <PageHeader
        eyebrow={`${formatModeLabel(result.mode)} • Completed ${formatDateTime(result.completedAt)}`}
        title={result.quiz?.title || 'Quiz Result Review'}
        subtitle={`Detailed breakdown for ${result.user?.fullName || 'Student'}`}
      />

      {/* Mode 3: Detailed Result Analytics */}
      <motion.div
        initial={reduced ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: 'easeOut' }}
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <StatTile
          label="Total Marks"
          value={
            <>
              <AnimatedCounter value={result.marksEarned} /> / {result.totalMarks}
            </>
          }
          icon={Award}
          tone="navy"
        />
        <StatTile
          label="Accuracy"
          value={<AnimatedCounter value={result.accuracy} suffix="%" />}
          icon={Target}
          tone="accent"
        />
        <StatTile label="Avg Response" value={formatSeconds(result.averageResponseTimeMs)} icon={Clock} />
        <StatTile label="Final Rank" value={result.rank ? `#${result.rank}` : '—'} icon={Trophy} tone="success" />
      </motion.div>

      {/* Smooth XP progress & server-confirmed badge celebration (only when newly earned) */}
      {gamification?.levelProgress && (
        <XpProgressBar
          level={gamification.level}
          totalXp={gamification.totalXp}
          levelProgress={gamification.levelProgress}
          xpEarned={result.xpEarned}
        />
      )}
      <EarnedBadgeCelebration badges={gamification?.newBadges} />

      <div className="surface-card p-5 flex flex-wrap gap-6 text-sm">
        <span className="inline-flex items-center gap-1.5 font-semibold text-teal-700">
          <CheckCircle2 className="w-4 h-4" /> {result.correctCount} Correct
        </span>
        <span className="inline-flex items-center gap-1.5 font-semibold text-amber-800">
          <XCircle className="w-4 h-4" /> {result.incorrectCount} Incorrect
        </span>
        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-500">
          <MinusCircle className="w-4 h-4" /> {result.unansweredCount} Unanswered
        </span>
        {result.xpEarned > 0 && (
          <Badge tone="accent" className="ml-auto">
            <AnimatedCounter value={result.xpEarned} prefix="+" suffix=" XP Earned" />
          </Badge>
        )}
      </div>

      {/* Topic-wise performance */}
      {result.topicBreakdown?.length > 0 && (
        <div className="surface-card p-6 space-y-3">
          <h2 className="text-base font-bold text-navy-900">Topic-wise Performance</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {result.topicBreakdown.map((t) => (
              <div key={t.topic} className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="font-semibold text-navy-900">{t.topic}</span>
                  <span className="font-mono font-bold text-slate-700">{t.correct}/{t.total} ({t.accuracy}%)</span>
                </div>
                <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                  <motion.div
                    initial={reduced ? { width: `${t.accuracy}%` } : { width: 0 }}
                    animate={{ width: `${t.accuracy}%` }}
                    transition={{ duration: reduced ? 0 : 0.6, ease: 'easeOut' }}
                    className={`h-full rounded-full ${t.accuracy >= 75 ? 'bg-teal-600' : t.accuracy >= 50 ? 'bg-amber-500' : 'bg-slate-500'}`}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Mode 2: End-of-Quiz Question-by-Question Review */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-navy-900">Question-by-Question Review</h2>
          {!answerVisibility?.answersRevealed && (
            <Badge tone="warning">
              <Lock className="w-3 h-3" /> Answer key hidden by teacher
            </Badge>
          )}
        </div>

        {reviewItems.map((item, idx) => {
          const formatAns = (list = []) => {
            if (!list.length) return 'No answer';
            return list
              .map((a) => item.options?.find((o) => o.id === a)?.text || a)
              .join(', ');
          };

          return (
            <div key={idx} className="surface-card p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded bg-navy-900 text-white text-xs font-bold flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <Badge tone="accent">{item.topic}</Badge>
                  <Badge tone={item.isCorrect ? 'success' : item.isUnanswered ? 'neutral' : 'warning'}>
                    {item.isCorrect ? 'Correct' : item.isUnanswered ? 'Unanswered' : 'Incorrect'}
                  </Badge>
                </div>
                <span className="font-mono text-xs font-semibold text-slate-600">
                  {item.marksEarned} / {item.maxMarks} marks
                </span>
              </div>

              <p className="text-sm font-bold text-navy-900">{item.text}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className={`p-3 rounded-lg border ${item.isCorrect ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50/75 border-amber-200'}`}>
                  <p className="font-semibold text-slate-500 uppercase text-[10px]">Your Answer</p>
                  <p className="font-semibold text-navy-900 mt-1">{formatAns(item.selectedAnswers)}</p>
                </div>
                {answerVisibility?.answersRevealed && (
                  <div className="p-3 rounded-lg border bg-emerald-50 border-emerald-200">
                    <p className="font-semibold text-teal-800 uppercase text-[10px]">Correct Answer</p>
                    <p className="font-semibold text-teal-900 mt-1">{formatAns(item.correctAnswers)}</p>
                  </div>
                )}
              </div>

              {answerVisibility?.explanationsRevealed && item.explanation && (
                <div className="p-3 rounded-lg bg-lavender-50 border border-lavender-200 text-xs text-slate-700 leading-relaxed">
                  <strong className="text-navy-900">Explanation:</strong> {item.explanation}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
