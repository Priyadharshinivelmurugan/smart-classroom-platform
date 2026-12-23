import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Target, Award, CheckCircle2, Clock, Sparkles } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { api } from '../../services/api';
import { Badge, Button, EmptyState, LoadingState, PageHeader, StatTile } from '../../components/ui';
import { useToast } from '../../context/ToastContext';

export const MyPerformancePage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const toast = useToast();

  useEffect(() => {
    api.get('/analytics/student').then((r) => setData(r.data)).finally(() => setLoading(false));
  }, []);

  const reviseTopic = async (topic) => {
    try {
      const { data: res } = await api.post('/learning/revision-quiz', { topic });
      toast.success(`Revision quiz ready for ${topic}.`);
      navigate(`/student/attempt/${res.quizId}`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <LoadingState label="Analyzing your progress..." />;
  const s = data?.summary || {};

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Personal Analytics"
        title="My Performance"
        subtitle="Track improvement over time, identify weak topics, and target revision effectively."
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile label="Quizzes Attended" value={s.totalQuizzes ?? 0} icon={CheckCircle2} tone="navy" />
        <StatTile label="Average Accuracy" value={`${s.avgScore ?? 0}%`} icon={Target} tone="accent" />
        <StatTile label="Best Score" value={`${s.bestScore ?? 0}%`} icon={Award} tone="success" />
        <StatTile label="Avg Response Time" value={`${s.avgResponseSec ?? 0}s`} icon={Clock} />
      </div>

      <div className="surface-card p-6">
        <h2 className="text-base font-bold text-navy-900 mb-4">Accuracy Over Time</h2>
        {data?.progressSeries?.length === 0 ? (
          <EmptyState title="No completed quizzes yet" description="Attempt a quiz to chart your progress." />
        ) : (
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.progressSeries} margin={{ left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip />
                <Line type="monotone" dataKey="accuracy" name="Accuracy %" stroke="#5548C8" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weak Topics */}
        <div className="surface-card p-6">
          <h2 className="text-base font-bold text-navy-900 mb-3">Detected Weak Topics</h2>
          {data?.weakTopics?.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">Great work — no weak topics under 65% right now.</p>
          ) : (
            <div className="space-y-3">
              {data.weakTopics.map((t) => (
                <div key={t.topic} className="flex items-center justify-between p-3 rounded-lg bg-rose-50/50 border border-rose-200/70">
                  <div>
                    <p className="text-sm font-semibold text-navy-900">{t.topic}</p>
                    <p className="text-xs text-slate-600">{t.correct}/{t.total} correct ({t.accuracy}%)</p>
                  </div>
                  <Button size="sm" variant="primary" onClick={() => reviseTopic(t.topic)}>
                    <Sparkles className="w-3.5 h-3.5" /> Revise
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* All topics breakdown */}
        <div className="surface-card p-6">
          <h2 className="text-base font-bold text-navy-900 mb-3">Topic-wise Breakdown</h2>
          {data?.topics?.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">No topic data available yet.</p>
          ) : (
            <div className="space-y-3">
              {data.topics.map((t) => (
                <div key={t.topic} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-navy-900">{t.topic}</span>
                    <Badge tone={t.accuracy >= 75 ? 'success' : t.accuracy >= 60 ? 'warning' : 'danger'}>
                      {t.accuracy}%
                    </Badge>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${t.accuracy >= 75 ? 'bg-teal-600' : t.accuracy >= 60 ? 'bg-amber-500' : 'bg-rose-500'}`}
                      style={{ width: `${t.accuracy}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
