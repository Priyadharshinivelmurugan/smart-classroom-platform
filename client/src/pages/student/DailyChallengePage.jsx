import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Flame, CheckCircle2, ArrowRight, Sparkles } from 'lucide-react';
import { api } from '../../services/api';
import { Badge, Button, EmptyState, LoadingState, PageHeader } from '../../components/ui';

export const DailyChallengePage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/learning/daily-challenge').then((r) => setData(r.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState />;
  const challenge = data?.dailyChallenge;

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        eyebrow="Daily Habit"
        title="Daily Challenge"
        subtitle="Complete one focused sprint every day to maintain your learning streak and earn bonus XP."
      />

      <div className="surface-card p-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center">
            <Flame className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Current Streak</p>
            <p className="font-display text-2xl font-bold text-navy-900">{data?.streak || 0} Days</p>
          </div>
        </div>
        <Badge tone="accent">Keep going daily</Badge>
      </div>

      {!challenge ? (
        <EmptyState
          icon={Sparkles}
          title="No daily challenge published today"
          description="Ask your teacher to publish a quiz in Daily Challenge mode, or head to Practice Zone."
          action={<Button variant="secondary" onClick={() => navigate('/student/practice')}>Open Practice Zone</Button>}
        />
      ) : (
        <div className="lavender-panel p-7 space-y-4">
          <Badge tone="navy">{challenge.subject}</Badge>
          <h2 className="font-display text-2xl font-bold text-navy-900">{challenge.title}</h2>
          <p className="text-sm text-slate-700">{challenge.description}</p>
          <p className="text-xs text-slate-600">{challenge.questionCount} questions • {challenge.totalMarks} marks</p>

          <div className="pt-2">
            {data.completedResultId ? (
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-800">
                  <CheckCircle2 className="w-[18px] h-[18px]" /> Completed!
                </span>
                <Button variant="secondary" onClick={() => navigate(`/results/${data.completedResultId}`)}>
                  Review Answers
                </Button>
              </div>
            ) : (
              <Button variant="primary" size="lg" onClick={() => navigate(`/student/attempt/${challenge._id}`)}>
                Start Daily Challenge <ArrowRight className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
