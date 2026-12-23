import React, { useEffect, useState } from 'react';
import { Download, FileSpreadsheet, FileText, BarChart3, Clock, Target, Users } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { api, downloadAuthorizedFile } from '../../services/api';
import { Badge, Button, EmptyState, LoadingState, PageHeader, StatTile } from '../../components/ui';
import { useToast } from '../../context/ToastContext';

export const AnalyticsPage = () => {
  const [data, setData] = useState(null);
  const [classId, setClassId] = useState('');
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    setLoading(true);
    api
      .get('/analytics/teacher', { params: { classId } })
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, [classId]);

  const exportFile = async (type) => {
    try {
      await downloadAuthorizedFile(
        `/reports/performance/${type}`,
        type === 'excel' ? 'lectio-performance-report.xlsx' : 'lectio-performance-report.pdf'
      );
      toast.success(`Exported ${type.toUpperCase()} report.`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <LoadingState label="Crunching classroom analytics..." />;
  const ov = data?.overview || {};

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Insights & Reporting"
        title="Analytics"
        subtitle="Quiz accuracy, topic mastery, question difficulty, and exportable reports."
        actions={
          <>
            <select className="input-field w-44 py-1.5 text-xs" value={classId} onChange={(e) => setClassId(e.target.value)}>
              <option value="">All Classes</option>
              {(data?.classes || []).map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
            <Button variant="secondary" size="sm" onClick={() => exportFile('excel')}>
              <FileSpreadsheet className="w-4 h-4" /> Excel
            </Button>
            <Button variant="navy" size="sm" onClick={() => exportFile('pdf')}>
              <FileText className="w-4 h-4" /> PDF Report
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile label="Total Attempts" value={ov.totalAttempts ?? 0} icon={Users} tone="navy" />
        <StatTile label="Average Score" value={`${ov.avgScore ?? 0}%`} icon={Target} tone="success" />
        <StatTile label="Avg Response Time" value={`${ov.avgResponseSec ?? 0}s`} icon={Clock} tone="accent" />
        <StatTile label="Incorrect Rate" value={`${ov.incorrectPct ?? 0}%`} icon={BarChart3} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="surface-card p-6">
          <h2 className="text-sm font-bold text-navy-900 mb-4">Quiz-wise Average Accuracy (%)</h2>
          {data?.quizPerformance?.length === 0 ? (
            <EmptyState title="No quiz attempts recorded yet" />
          ) : (
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.quizPerformance} margin={{ left: -20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="title" tick={{ fontSize: 11, fill: '#64748B' }} tickFormatter={(v) => v.slice(0, 14)} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip />
                  <Bar dataKey="avgAccuracy" name="Avg Accuracy %" fill="#5548C8" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="surface-card p-6">
          <h2 className="text-sm font-bold text-navy-900 mb-4">Topic-wise Mastery (%)</h2>
          {data?.topicAnalysis?.length === 0 ? (
            <EmptyState title="No topic data yet" />
          ) : (
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.topicAnalysis} layout="vertical" margin={{ left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis type="category" dataKey="topic" width={110} tick={{ fontSize: 11, fill: '#475569' }} />
                  <Tooltip />
                  <Bar dataKey="accuracy" name="Accuracy %" fill="#0F1B33" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Hardest questions */}
      <div className="surface-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="text-sm font-bold text-navy-900">Most Challenging Questions</h2>
        </div>
        {data?.questionDifficulty?.length === 0 ? (
          <div className="p-6"><EmptyState title="No question statistics yet" /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px]">
              <thead>
                <tr>
                  <th className="table-head">Question</th>
                  <th className="table-head">Topic</th>
                  <th className="table-head">Attempts</th>
                  <th className="table-head">Avg Time</th>
                  <th className="table-head">Correct %</th>
                </tr>
              </thead>
              <tbody>
                {data.questionDifficulty.map((q) => (
                  <tr key={q.questionId}>
                    <td className="table-cell text-xs font-medium text-navy-900 max-w-md">{q.text}</td>
                    <td className="table-cell"><Badge tone="accent">{q.topic}</Badge></td>
                    <td className="table-cell">{q.total}</td>
                    <td className="table-cell font-mono text-xs">{q.avgResponseSec}s</td>
                    <td className="table-cell">
                      <Badge tone={q.accuracy < 45 ? 'danger' : q.accuracy < 75 ? 'warning' : 'success'}>
                        {q.accuracy}%
                      </Badge>
                    </td>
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
