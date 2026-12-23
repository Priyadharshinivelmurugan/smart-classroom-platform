import React, { useEffect, useState } from 'react';
import { CalendarCheck } from 'lucide-react';
import { api } from '../../services/api';
import { Badge, EmptyState, LoadingState, PageHeader, StatTile } from '../../components/ui';

export const StudentAttendancePage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/attendance/me').then((r) => setData(r.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState />;
  const s = data?.summary || {};

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Records"
        title="My Attendance"
        subtitle="Review your personal attendance history across enrolled classes."
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile label="Attendance Rate" value={`${s.percentage ?? 0}%`} icon={CalendarCheck} tone="success" />
        <StatTile label="Present" value={s.present ?? 0} />
        <StatTile label="Late" value={s.late ?? 0} />
        <StatTile label="Absent" value={s.absent ?? 0} />
      </div>

      {data?.history?.length === 0 ? (
        <EmptyState icon={CalendarCheck} title="No attendance records yet" />
      ) : (
        <div className="surface-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px]">
              <thead>
                <tr>
                  <th className="table-head">Date</th>
                  <th className="table-head">Class</th>
                  <th className="table-head">Status</th>
                  <th className="table-head">Note</th>
                </tr>
              </thead>
              <tbody>
                {data.history.map((h, idx) => (
                  <tr key={idx}>
                    <td className="table-cell font-mono text-xs">{h.date}</td>
                    <td className="table-cell font-medium text-navy-900">{h.className}</td>
                    <td className="table-cell">
                      <Badge tone={h.status === 'present' ? 'success' : h.status === 'late' ? 'warning' : h.status === 'absent' ? 'danger' : 'info'}>
                        {h.status}
                      </Badge>
                    </td>
                    <td className="table-cell text-xs text-slate-500">{h.note || '—'}</td>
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
