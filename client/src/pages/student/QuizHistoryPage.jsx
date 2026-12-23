import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { History, ArrowRight } from 'lucide-react';
import { api } from '../../services/api';
import { Badge, Button, EmptyState, LoadingState, PageHeader } from '../../components/ui';
import { formatDateTime, formatModeLabel, formatSeconds } from '../../utils/format';

export const QuizHistoryPage = () => {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/results/history').then((r) => setResults(r.data.results || [])).finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Records"
        title="Quiz History"
        subtitle="Review completed assessments, explanations, accuracy, and rankings."
      />

      {results.length === 0 ? (
        <EmptyState
          icon={History}
          title="No completed quizzes yet"
          description="Your live session and practice results will be stored here."
        />
      ) : (
        <div className="surface-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px]">
              <thead>
                <tr>
                  <th className="table-head">Quiz</th>
                  <th className="table-head">Mode</th>
                  <th className="table-head">Marks</th>
                  <th className="table-head">Accuracy</th>
                  <th className="table-head">Avg Time</th>
                  <th className="table-head">Rank</th>
                  <th className="table-head">Date</th>
                  <th className="table-head text-right">Review</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r) => (
                  <tr key={r._id} className="hover:bg-slate-50/70">
                    <td className="table-cell font-semibold text-navy-900">{r.quiz?.title || 'Quiz'}</td>
                    <td className="table-cell"><Badge tone="accent">{formatModeLabel(r.mode)}</Badge></td>
                    <td className="table-cell font-mono text-xs">{r.marksEarned}/{r.totalMarks}</td>
                    <td className="table-cell">
                      <Badge tone={r.accuracy >= 75 ? 'success' : r.accuracy >= 50 ? 'warning' : 'danger'}>
                        {r.accuracy}%
                      </Badge>
                    </td>
                    <td className="table-cell font-mono text-xs">{formatSeconds(r.averageResponseTimeMs)}</td>
                    <td className="table-cell text-xs">{r.rank ? `#${r.rank}` : '—'}</td>
                    <td className="table-cell text-xs text-slate-500">{formatDateTime(r.completedAt)}</td>
                    <td className="table-cell text-right">
                      <Link to={`/results/${r._id}`}>
                        <Button size="sm" variant="lavender">
                          Review <ArrowRight className="w-3 h-3" />
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
