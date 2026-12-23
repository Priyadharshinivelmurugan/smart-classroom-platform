import React, { useEffect, useState } from 'react';
import { Plus, Megaphone, Trash2, Pencil } from 'lucide-react';
import { api } from '../../services/api';
import { Badge, Button, EmptyState, LoadingState, Modal, PageHeader } from '../../components/ui';
import { formatDateTime } from '../../utils/format';
import { useToast } from '../../context/ToastContext';

export const AnnouncementsPage = () => {
  const [items, setItems] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ title: '', body: '', priority: 'normal', classIds: [] });
  const toast = useToast();

  const load = async () => {
    try {
      const [a, c] = await Promise.all([api.get('/announcements'), api.get('/classes')]);
      setItems(a.data.announcements || []);
      setClasses(c.data.classes || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    if (editing) {
      await api.patch(`/announcements/${editing._id}`, form);
      toast.success('Announcement updated.');
    } else {
      await api.post('/announcements', form);
      toast.success('Announcement published.');
    }
    setOpen(false);
    setEditing(null);
    setForm({ title: '', body: '', priority: 'normal', classIds: [] });
    load();
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this announcement?')) return;
    await api.delete(`/announcements/${id}`);
    toast.success('Deleted.');
    load();
  };

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Communication"
        title="Announcements"
        subtitle="Publish updates, exam schedules, and reminders to selected classes."
        actions={
          <Button onClick={() => { setEditing(null); setForm({ title: '', body: '', priority: 'normal', classIds: [] }); setOpen(true); }}>
            <Plus className="w-4 h-4" /> New Announcement
          </Button>
        }
      />

      {items.length === 0 ? (
        <EmptyState icon={Megaphone} title="No announcements yet" description="Post your first classroom update." />
      ) : (
        <div className="space-y-3">
          {items.map((a) => (
            <div key={a._id} className="surface-card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={a.priority === 'urgent' ? 'danger' : a.priority === 'important' ? 'warning' : 'neutral'}>
                      {a.priority}
                    </Badge>
                    {(a.classIds || []).map((c) => <Badge key={c._id} tone="accent">{c.name}</Badge>)}
                    <span className="text-xs text-slate-400">{formatDateTime(a.createdAt)}</span>
                  </div>
                  <h3 className="text-base font-bold text-navy-900 mt-2">{a.title}</h3>
                  <p className="text-sm text-slate-600 mt-1 whitespace-pre-wrap">{a.body}</p>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => {
                      setEditing(a);
                      setForm({
                        title: a.title,
                        body: a.body,
                        priority: a.priority,
                        classIds: (a.classIds || []).map((c) => c._id),
                      });
                      setOpen(true);
                    }}
                    className="p-1.5 rounded hover:bg-slate-100 text-slate-500"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDelete(a._id)} className="p-1.5 rounded hover:bg-rose-50 text-slate-500 hover:text-rose-600">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Edit Announcement' : 'Publish Announcement'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="label-text">Title</label>
            <input className="input-field" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          </div>
          <div>
            <label className="label-text">Priority</label>
            <select className="input-field" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
              <option value="normal">Normal</option>
              <option value="important">Important</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>
          <div>
            <label className="label-text">Target Classes (leave empty for all students)</label>
            <div className="flex flex-wrap gap-2">
              {classes.map((c) => {
                const active = form.classIds.includes(c._id);
                return (
                  <button
                    type="button"
                    key={c._id}
                    onClick={() => setForm({ ...form, classIds: active ? form.classIds.filter((i) => i !== c._id) : [...form.classIds, c._id] })}
                    className={`px-2.5 py-1 rounded text-xs font-medium border ${active ? 'bg-accent text-white border-accent' : 'bg-white text-slate-600 border-slate-300'}`}
                  >
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <label className="label-text">Message</label>
            <textarea rows={4} className="input-field" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} required />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">{editing ? 'Save' : 'Publish'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
