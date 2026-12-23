import React, { useEffect, useState } from 'react';
import { Plus, MessageCircleQuestion, Send, Image as ImageIcon } from 'lucide-react';
import { api, resolveAssetUrl } from '../../services/api';
import { Avatar, Badge, Button, EmptyState, LoadingState, Modal, PageHeader } from '../../components/ui';
import { formatDateTime } from '../../utils/format';
import { useToast } from '../../context/ToastContext';

export const DoubtZonePage = () => {
  const [doubts, setDoubts] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState({});
  const [form, setForm] = useState({ title: '', description: '', topic: '', classId: '', image: null });
  const [posting, setPosting] = useState(false);
  const toast = useToast();

  const load = async () => {
    try {
      const [d, c] = await Promise.all([api.get('/doubts'), api.get('/classes')]);
      setDoubts(d.data.doubts || []);
      setClasses(c.data.classes || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const postDoubt = async (e) => {
    e.preventDefault();
    setPosting(true);
    try {
      const fd = new FormData();
      fd.append('title', form.title);
      fd.append('description', form.description);
      fd.append('topic', form.topic || 'General');
      if (form.classId) fd.append('classId', form.classId);
      if (form.image) fd.append('image', form.image);
      await api.post('/doubts', fd);
      toast.success('Question posted to Doubt Zone.');
      setOpen(false);
      setForm({ title: '', description: '', topic: '', classId: '', image: null });
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setPosting(false);
    }
  };

  const reply = async (id) => {
    const msg = (replyDrafts[id] || '').trim();
    if (!msg) return;
    await api.post(`/doubts/${id}/reply`, { message: msg });
    setReplyDrafts({ ...replyDrafts, [id]: '' });
    load();
  };

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Classroom Discussion"
        title="Doubt Zone"
        subtitle="Ask questions, attach screenshots or diagrams, and learn from teacher explanations."
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus className="w-4 h-4" /> Ask a Question
          </Button>
        }
      />

      {doubts.length === 0 ? (
        <EmptyState icon={MessageCircleQuestion} title="No questions yet" description="Be the first to start a discussion thread." />
      ) : (
        <div className="space-y-4">
          {doubts.map((d) => (
            <div key={d._id} className="surface-card p-5 space-y-3">
              <div className="flex items-start gap-3">
                <Avatar name={d.author?.fullName} src={d.author?.avatarUrl} size="sm" />
                <div className="flex-1">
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

              <p className="text-sm text-slate-700 whitespace-pre-wrap">{d.description}</p>
              {d.imageUrl && (
                <img src={resolveAssetUrl(d.imageUrl)} alt="Question diagram" className="max-h-60 rounded-lg border border-slate-200" />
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
                  placeholder="Add a comment or follow-up..."
                  value={replyDrafts[d._id] || ''}
                  onChange={(e) => setReplyDrafts({ ...replyDrafts, [d._id]: e.target.value })}
                />
                <Button size="sm" variant="secondary" onClick={() => reply(d._id)}>
                  <Send className="w-3.5 h-3.5" /> Reply
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Post a Doubt">
        <form onSubmit={postDoubt} className="space-y-4">
          <div>
            <label className="label-text">Question Summary</label>
            <input className="input-field" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Why is Merge Sort stable?" required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label-text">Topic</label>
              <input className="input-field" value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} placeholder="Sorting" />
            </div>
            <div>
              <label className="label-text">Class (optional)</label>
              <select className="input-field" value={form.classId} onChange={(e) => setForm({ ...form, classId: e.target.value })}>
                <option value="">General</option>
                {classes.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="label-text">Description</label>
            <textarea rows={4} className="input-field" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-accent cursor-pointer hover:underline">
            <ImageIcon className="w-4 h-4" /> {form.image ? form.image.name : 'Attach an image (optional)'}
            <input type="file" accept="image/*" className="hidden" onChange={(e) => setForm({ ...form, image: e.target.files?.[0] || null })} />
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" loading={posting}>Post Question</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
