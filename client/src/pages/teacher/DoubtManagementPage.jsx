import React, { useEffect, useState } from 'react';
import { Search, CheckCircle2, MessageSquareMore, Send } from 'lucide-react';
import { api, resolveAssetUrl } from '../../services/api';
import { Avatar, Badge, Button, EmptyState, LoadingState, PageHeader } from '../../components/ui';
import { formatDateTime } from '../../utils/format';
import { useToast } from '../../context/ToastContext';

export const DoubtManagementPage = () => {
  const [doubts, setDoubts] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [replyDrafts, setReplyDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const load = async () => {
    try {
      const { data } = await api.get('/doubts', { params: { status: statusFilter, search } });
      setDoubts(data.doubts || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const id = setTimeout(load, 220);
    return () => clearTimeout(id);
  }, [statusFilter, search]);

  const sendReply = async (id) => {
    const msg = (replyDrafts[id] || '').trim();
    if (!msg) return;
    await api.post(`/doubts/${id}/reply`, { message: msg });
    setReplyDrafts({ ...replyDrafts, [id]: '' });
    toast.success('Reply posted.');
    load();
  };

  const toggleResolve = async (doubt) => {
    const next = doubt.status === 'resolved' ? 'open' : 'resolved';
    await api.patch(`/doubts/${doubt._id}/resolve`, { status: next });
    toast.success(`Marked as ${next}.`);
    load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Classroom Discussion"
        title="Doubt Management"
        subtitle="Answer student questions, clarify tricky concepts, and resolve threads."
      />

      <div className="surface-card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input className="input-field pl-9" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search doubts by title, description, or topic..." />
        </div>
        <select className="input-field sm:w-44" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          <option value="open">Open</option>
          <option value="resolved">Resolved</option>
        </select>
      </div>

      {loading ? (
        <LoadingState />
      ) : doubts.length === 0 ? (
        <EmptyState icon={MessageSquareMore} title="No doubts found" description="Student questions will appear here." />
      ) : (
        <div className="space-y-4">
          {doubts.map((d) => (
            <div key={d._id} className="surface-card p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <Avatar name={d.author?.fullName} src={d.author?.avatarUrl} size="sm" />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-navy-900">{d.title}</h3>
                      <Badge tone={d.status === 'resolved' ? 'success' : 'warning'}>{d.status}</Badge>
                      <Badge tone="accent">{d.topic}</Badge>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {d.author?.fullName} • {formatDateTime(d.createdAt)}
                    </p>
                  </div>
                </div>
                <Button size="sm" variant={d.status === 'resolved' ? 'secondary' : 'navy'} onClick={() => toggleResolve(d)}>
                  <CheckCircle2 className="w-3.5 h-3.5" /> {d.status === 'resolved' ? 'Reopen' : 'Mark Resolved'}
                </Button>
              </div>

              <p className="text-sm text-slate-700 whitespace-pre-wrap">{d.description}</p>
              {d.imageUrl && (
                <img src={resolveAssetUrl(d.imageUrl)} alt="Attached doubt" className="max-h-60 rounded-lg border border-slate-200" />
              )}

              {d.replies?.length > 0 && (
                <div className="space-y-2 pl-4 border-l-2 border-lavender-200">
                  {d.replies.map((r) => (
                    <div key={r._id} className={`p-3 rounded-lg text-xs ${r.role === 'teacher' ? 'bg-lavender-50 border border-lavender-200' : 'bg-slate-50'}`}>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold text-navy-900">{r.author?.fullName}</span>
                        {r.role === 'teacher' && <Badge tone="accent">Teacher</Badge>}
                        <span className="text-slate-400">{formatDateTime(r.createdAt)}</span>
                      </div>
                      <p className="text-slate-700">{r.message}</p>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex gap-2">
                <input
                  className="input-field py-2 text-sm flex-1"
                  placeholder="Write an educator reply..."
                  value={replyDrafts[d._id] || ''}
                  onChange={(e) => setReplyDrafts({ ...replyDrafts, [d._id]: e.target.value })}
                />
                <Button size="sm" onClick={() => sendReply(d._id)}>
                  <Send className="w-3.5 h-3.5" /> Reply
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
