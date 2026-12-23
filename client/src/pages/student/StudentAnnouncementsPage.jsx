import React, { useEffect, useState } from 'react';
import { Megaphone, Check } from 'lucide-react';
import { api } from '../../services/api';
import { Badge, Button, EmptyState, LoadingState, PageHeader } from '../../components/ui';
import { formatDateTime } from '../../utils/format';

export const StudentAnnouncementsPage = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    api.get('/announcements').then((r) => setItems(r.data.announcements || [])).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const markRead = async (id) => {
    await api.patch(`/announcements/${id}/read`);
    setItems((prev) => prev.map((a) => (a._id === id ? { ...a, isRead: true } : a)));
  };

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        eyebrow="Updates"
        title="Announcements"
        subtitle="Stay up to date with class notices and upcoming quiz schedules."
      />

      {items.length === 0 ? (
        <EmptyState icon={Megaphone} title="No announcements yet" />
      ) : (
        <div className="space-y-3">
          {items.map((a) => (
            <div key={a._id} className={`surface-card p-5 space-y-2 ${!a.isRead ? 'border-accent/40 bg-lavender-50/40' : ''}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={a.priority === 'urgent' ? 'danger' : a.priority === 'important' ? 'warning' : 'neutral'}>
                    {a.priority}
                  </Badge>
                  <span className="text-xs text-slate-400">{formatDateTime(a.createdAt)}</span>
                </div>
                {!a.isRead && (
                  <Button size="sm" variant="lavender" onClick={() => markRead(a._id)}>
                    <Check className="w-3.5 h-3.5" /> Mark Read
                  </Button>
                )}
              </div>
              <h3 className="text-base font-bold text-navy-900">{a.title}</h3>
              <p className="text-sm text-slate-700 whitespace-pre-wrap">{a.body}</p>
              <p className="text-xs text-slate-500 pt-1">Posted by {a.author?.fullName || 'Teacher'}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
