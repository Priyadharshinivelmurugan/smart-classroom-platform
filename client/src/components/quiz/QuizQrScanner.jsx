import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Button, Modal } from '../ui';

export function getQuizPin(value) {
  const input = String(value || '').trim();
  if (/^\d{6}$/.test(input)) return input;
  try {
    const url = new URL(input);
    if (!['http:', 'https:'].includes(url.protocol) || url.pathname.replace(/\/$/, '') !== '/join') return '';
    const pin = url.searchParams.get('pin') || '';
    return /^\d{6}$/.test(pin) ? pin : '';
  } catch { return ''; }
}

export function QuizQrScanner({ open, onClose, onPin }) {
  const video = useRef(null);
  const canvas = useRef(null);
  const callback = useRef(onPin);
  const [error, setError] = useState('');
  useEffect(() => { callback.current = onPin; }, [onPin]);
  const accept = data => {
    const pin = getQuizPin(data);
    if (!pin) { setError('This QR code does not contain a valid quiz PIN.'); return false; }
    callback.current(pin); onClose(); return true;
  };
  useEffect(() => {
    if (!open) return;
    let stopped = false, stream, frame;
    setError('');
    const tick = () => {
      if (stopped) return;
      const v = video.current, c = canvas.current;
      if (v && c && v.readyState >= 2 && v.videoWidth) {
        c.width = v.videoWidth; c.height = v.videoHeight;
        const ctx = c.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(v, 0, 0);
        const image = ctx.getImageData(0, 0, c.width, c.height);
        const result = jsQR(image.data, image.width, image.height);
        if (result && accept(result.data)) return;
      }
      frame = requestAnimationFrame(tick);
    };
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera unavailable');
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
        if (stopped) { stream.getTracks().forEach(t => t.stop()); return; }
        if (video.current) { video.current.srcObject = stream; await video.current.play(); }
        if (!stopped) frame = requestAnimationFrame(tick);
      } catch { if (!stopped) setError('Camera unavailable or permission denied. Upload a QR image or enter the PIN manually.'); }
    })();
    return () => { stopped = true; cancelAnimationFrame(frame); stream?.getTracks().forEach(t => t.stop()); };
  }, [open]);
  const readImage = async file => {
    if (!file) return;
    let bitmap;
    try {
      bitmap = await createImageBitmap(file);
      const c = canvas.current; c.width = bitmap.width; c.height = bitmap.height;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(bitmap, 0, 0);
      const image = ctx.getImageData(0, 0, c.width, c.height);
      const result = jsQR(image.data, image.width, image.height);
      if (!result) setError('No QR code found in that image.');
      else accept(result.data);
    } catch { setError('Could not read that image.'); }
    finally { bitmap?.close(); }
  };
  return <Modal open={open} onClose={onClose} title="Scan quiz QR code" subtitle="Point your camera at the teacher’s QR code.">
    <video ref={video} muted playsInline className="w-full rounded-lg bg-slate-900 min-h-32" />
    <canvas ref={canvas} hidden />
    {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
    <label className="label-text">Or choose a QR image</label>
    <input type="file" accept="image/*" onChange={e => readImage(e.target.files?.[0])} />
    <Button variant="secondary" onClick={onClose}>Close</Button>
  </Modal>;
}
