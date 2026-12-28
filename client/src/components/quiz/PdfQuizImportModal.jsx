import React, { useState } from 'react';
import { Button, Modal } from '../ui';
import { parsePdfQuestions } from '../../utils/pdfQuestionParser';

export function PdfQuizImportModal({ open, onClose, onAdd }) {
  const [drafts, setDrafts] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const close = () => { setDrafts([]); setError(''); onClose(); };
  const readFile = async (file) => {
    if (!file) return;
    setDrafts([]); setError('');
    if (!/\.pdf$/i.test(file.name) || file.size > 8 * 1024 * 1024 || !file.size) {
      setError('Choose a non-empty PDF up to 8 MB.'); return;
    }
    setBusy(true);
    let document;
    try {
      const pdfjs = await import('pdfjs-dist');
      const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
      pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
      document = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
      const pages = [];
      for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber++) {
        const content = await (await document.getPage(pageNumber)).getTextContent();
        let line = '', y = null;
        const lines = [];
        for (const item of content.items) {
          if (!('str' in item)) continue;
          const nextY = item.transform[5];
          if (y !== null && Math.abs(nextY - y) > 3 && line.trim()) { lines.push(line.trim()); line = ''; }
          line += (line ? ' ' : '') + item.str;
          y = nextY;
          if (item.hasEOL) { if (line.trim()) lines.push(line.trim()); line = ''; y = null; }
        }
        if (line.trim()) lines.push(line.trim());
        pages.push(lines.join('\n'));
      }
      const parsed = parsePdfQuestions(pages.join('\n'));
      if (!parsed.length) setError('No numbered questions found. Scanned PDFs need OCR first. Use text such as “1. Question” and “A) Option”.');
      else setDrafts(parsed.map(q => ({ ...q, approved: false })));
    } catch (err) {
      setError('Could not read this PDF. It may be encrypted, damaged or image-only.');
    } finally {
      if (document) await document.destroy();
      setBusy(false);
    }
  };
  const update = (index, patch) => setDrafts(prev => prev.map((q, i) => i === index ? { ...q, ...patch, approved: false } : q));
  const valid = q => Boolean(q.text.trim() && q.correctAnswers.some(a => String(a).trim()) &&
    (q.type === 'short_answer' || (q.options.length >= 2 && q.options.every(o => o.text.trim()) &&
      q.correctAnswers.every(a => q.options.some(o => o.id === a)))));
  const approved = drafts.filter(q => q.approved && valid(q));
  return <Modal open={open} onClose={busy ? undefined : close} title="Import questions from PDF"
    subtitle="Review every question and answer before adding it to the quiz." maxWidth="max-w-3xl">
    <div className="space-y-4">
      <label className="label-text">Text-based PDF (up to 8 MB)</label>
      <input type="file" accept=".pdf,application/pdf" disabled={busy} onChange={e => readFile(e.target.files?.[0])} />
      {busy && <p>Reading PDF…</p>}
      {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
      {drafts.map((q, i) => <div key={i} className="border rounded-lg p-4 space-y-3">
        <div className="flex justify-between items-center">
          <strong>Question {i + 1}</strong>
          <button type="button" className="text-rose-700 text-sm" onClick={() => setDrafts(p => p.filter((_, n) => n !== i))}>Remove</button>
        </div>
        <textarea className="input-field" value={q.text} onChange={e => update(i, { text: e.target.value })} />
        <label className="label-text">Question type
          <select className="input-field" value={q.type} onChange={e => update(i, { type: e.target.value, correctAnswers: [] })}>
            {q.options.length >= 2 && <option value="mcq">Multiple choice</option>}
            {q.options.length >= 2 && <option value="multi_select">Multiple select</option>}
            {q.type === 'true_false' && <option value="true_false">True or false</option>}
            <option value="short_answer">Short answer</option>
          </select>
        </label>
        {q.type === 'short_answer' ?
          <input className="input-field" placeholder="Accepted answer" value={q.correctAnswers[0] || ''} onChange={e => update(i, { correctAnswers: [e.target.value] })} /> :
          q.options.map((o, n) => <div key={o.id} className="flex gap-2 items-center">
            <input aria-label={'Correct option ' + (n + 1)} type={q.type === 'multi_select' ? 'checkbox' : 'radio'}
              name={'pdf-answer-' + i} checked={q.correctAnswers.includes(o.id)}
              onChange={() => update(i, { correctAnswers: q.type === 'multi_select'
                ? (q.correctAnswers.includes(o.id) ? q.correctAnswers.filter(a => a !== o.id) : [...q.correctAnswers, o.id]) : [o.id] })} />
            <input className="input-field" value={o.text} onChange={e => update(i, { options: q.options.map((v, k) => k === n ? { ...v, text: e.target.value } : v) })} />
          </div>)}
        <div className="grid grid-cols-2 gap-2">
          <label>Marks<input type="number" min="1" max="100" className="input-field" value={q.marks} onChange={e => update(i, { marks: Math.max(1, Math.min(100, Number(e.target.value) || 1)) })} /></label>
          <label>Seconds<input type="number" min="5" max="300" className="input-field" value={q.timeLimit} onChange={e => update(i, { timeLimit: Math.max(5, Math.min(300, Number(e.target.value) || 5)) })} /></label>
        </div>
        <input className="input-field" placeholder="Topic" value={q.topic} onChange={e => update(i, { topic: e.target.value })} />
        <textarea className="input-field" placeholder="Explanation (optional)" value={q.explanation} onChange={e => update(i, { explanation: e.target.value })} />
        {!valid(q) && <p className="text-amber-700 text-sm">Enter the question and select or enter its correct answer.</p>}
        <label className="flex items-center gap-2"><input type="checkbox" disabled={!valid(q)} checked={q.approved} onChange={e => setDrafts(p => p.map((v, n) => n === i ? { ...v, approved: e.target.checked } : v))} /> Approved</label>
      </div>)}
      <Button disabled={!approved.length || busy} onClick={() => { onAdd(approved.map(({ approved: _, ...q }) => q)); close(); }}>
        Add approved questions ({approved.length})
      </Button>
    </div>
  </Modal>;
}
