import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Award, Flame, Target, CheckCircle2 } from 'lucide-react';
import { api } from '../../services/api';
import { Avatar, Badge, EmptyState, LoadingState, StatTile } from '../../components/ui';
import { formatDateTime, formatModeLabel } from '../../utils/format';

export const StudentProfileView = () => {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/students/${id}`).then((r) => setData(r.data)).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <LoadingState />;
  if (!data?.student) return <EmptyState title="Student not found" />;
  const { student, classes, results, summary } = data;

  return (
    <div className="space-y-6">
      <Link to="/teacher/students" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-navy-900">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to directory
      </Link>

      <div className="surface-card p-6 flex flex-col sm:flex-row sm:items-center gap-5">
        <Avatar name={student.fullName} src={student.avatarUrl} size="xl" />
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-bold text-navy-900">{student.fullName}</h1>
            <Badge tone="accent">{student.studentId}</Badge>
          </div>
          <p className="text-sm text-slate-600 mt-1">{student.email}</p>
          <p className="text-xs text-slate-500 mt-1">
            {[student.department, student.className].filter(Boolean).join(' • ')}
          </p>
          {classes.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-3">
              {classes.map((c) => <Badge key={c._id} tone="navy">{c.name}</Badge>)}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile label="Quizzes Completed" value={summary.totalQuizzes} icon={CheckCircle2} />
        <StatTile label="Avg Accuracy" value={`${summary.avgAccuracy}%`} icon={Target} tone="accent" />
        <StatTile label="XP & Level" value={`${student.xp} (L${student.level})`} icon={Award} tone="navy" />
        <StatTile label="Current Streak" value={`${student.streak} days`} icon={Flame} tone="success" />
      </div>

      <div className="surface-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="text-sm font-bold text-navy-900">Quiz Result History</h2>
        </div>
        {results.length === 0 ? (
          <div className="p-6"><EmptyState title="No completed attempts yet" /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px]">
              <thead>
                <tr>
                  <th className="table-head">Quiz</th>
                  <th className="table-head">Mode</th>
                  <th className="table-head">Score</th>
                  <th className="table-head">Accuracy</th>
                  <th className="table-head">Completed</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r) => (
                  <tr key={r._id} className="hover:bg-slate-50/70">
                    <td className="table-cell font-medium text-navy-900">
                      <Link to={`/results/${r._id}`} className="hover:text-accent">
                        {r.quiz?.title || 'Quiz'}
                      </Link>
                    </td>
                    <td className="table-cell"><Badge tone="accent">{formatModeLabel(r.mode)}</Badge></td>
                    <td className="table-cell font-mono text-xs">{r.marksEarned}/{r.totalMarks}</td>
                    <td className="table-cell font-semibold">{r.accuracy}%</td>
                    <td className="table-cell text-xs text-slate-500">{formatDateTime(r.completedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
