export const formatDate = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

export const formatDateTime = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

export const formatSeconds = (ms = 0) => {
  const sec = Number(ms) / 1000;
  return `${sec.toFixed(sec >= 10 ? 0 : 1)}s`;
};

export const formatModeLabel = (mode = '') =>
  String(mode)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

export const formatQuestionType = (type = '') => {
  const map = {
    mcq: 'Multiple Choice',
    true_false: 'True / False',
    multi_select: 'Multiple Select',
    image_based: 'Image-based',
    short_answer: 'Short Answer',
  };
  return map[type] || formatModeLabel(type);
};

export const getInitials = (name = '') =>
  String(name)
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0].toUpperCase())
    .join('') || 'U';

export const checkPasswordStrength = (password = '') => {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (!password) return { score: 0, label: '', color: 'bg-slate-200' };
  if (score <= 2) return { score: 1, label: 'Weak', color: 'bg-rose-500' };
  if (score === 3) return { score: 2, label: 'Fair', color: 'bg-amber-500' };
  if (score === 4) return { score: 3, label: 'Strong', color: 'bg-emerald-500' };
  return { score: 4, label: 'Very strong', color: 'bg-teal-600' };
};
