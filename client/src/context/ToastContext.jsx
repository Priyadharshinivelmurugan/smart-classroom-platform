import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

const ToastContext = createContext(null);

const CLICKABLE_SELECTOR =
  'button, a, [role="button"], input[type="submit"], input[type="button"], summary';
const ANCHOR_MAX_AGE_MS = 10000;
const BUBBLE_HALF_ESTIMATE = 136;
const VIEWPORT_PADDING = 12;

const computePopupPosition = (anchorEl, fallbackRect) => {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
  const scrollX = typeof window !== 'undefined' ? window.scrollX : 0;
  const scrollY = typeof window !== 'undefined' ? window.scrollY : 0;

  let rect = null;
  if (anchorEl && anchorEl.isConnected) {
    const r = anchorEl.getBoundingClientRect();
    if (r.width > 0 || r.height > 0) rect = r;
  }
  if (!rect && fallbackRect) rect = fallbackRect;

  if (!rect) {
    // Fallback near top-right below header (never bottom or center of screen)
    return {
      left: Math.max(VIEWPORT_PADDING, scrollX + vw - 296),
      top: scrollY + 68,
      placeBelow: true,
      hasArrow: false,
      arrowOffsetPx: 0,
      transformOrigin: 'top right',
    };
  }

  const centerX = rect.left + rect.width / 2;
  const clampedCenterX = Math.min(
    Math.max(centerX, VIEWPORT_PADDING + BUBBLE_HALF_ESTIMATE),
    Math.max(VIEWPORT_PADDING + BUBBLE_HALF_ESTIMATE, vw - VIEWPORT_PADDING - BUBBLE_HALF_ESTIMATE)
  );
  const rawArrowOffset = centerX - clampedCenterX;
  const arrowOffsetPx = Math.max(-96, Math.min(96, rawArrowOffset));
  const placeBelow = rect.top < 78;

  return {
    left: scrollX + clampedCenterX,
    top: placeBelow ? scrollY + rect.bottom + 10 : scrollY + rect.top - 10,
    placeBelow,
    hasArrow: true,
    arrowOffsetPx,
    transformOrigin: placeBelow ? 'top center' : 'bottom center',
  };
};

const AnchoredToastBubble = ({ item, onDismiss }) => {
  const reduced = useReducedMotion();
  const [pos, setPos] = useState(() => computePopupPosition(item.anchorEl, item.fallbackRect));

  useEffect(() => {
    let rafId = 0;
    const sync = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        setPos(computePopupPosition(item.anchorEl, item.fallbackRect));
      });
    };
    window.addEventListener('scroll', sync, true);
    window.addEventListener('resize', sync);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', sync, true);
      window.removeEventListener('resize', sync);
    };
  }, [item.anchorEl, item.fallbackRect]);

  const Icon =
    item.type === 'success' ? CheckCircle2 : item.type === 'error' ? XCircle : Info;
  const borderCls =
    item.type === 'success'
      ? 'border-emerald-500 shadow-[0_8px_22px_-4px_rgba(16,185,129,0.28)]'
      : item.type === 'error'
      ? 'border-rose-500 shadow-[0_8px_22px_-4px_rgba(225,29,72,0.28)]'
      : 'border-accent shadow-[0_8px_22px_-4px_rgba(85,72,200,0.26)]';
  const arrowBorderCls =
    item.type === 'success'
      ? 'border-emerald-500'
      : item.type === 'error'
      ? 'border-rose-500'
      : 'border-accent';
  const iconBadgeCls =
    item.type === 'success'
      ? 'bg-emerald-600 text-white'
      : item.type === 'error'
      ? 'bg-rose-600 text-white'
      : 'bg-accent text-white';
  const textCls =
    item.type === 'success'
      ? 'text-emerald-900'
      : item.type === 'error'
      ? 'text-rose-900'
      : 'text-navy-900';

  const outerStyle = {
    position: 'absolute',
    left: `${pos.left}px`,
    top: `${pos.top}px`,
    transform: pos.hasArrow
      ? pos.placeBelow
        ? 'translate(-50%, 0)'
        : 'translate(-50%, -100%)'
      : 'translate(0, 0)',
    transformOrigin: pos.transformOrigin,
  };

  return (
    <div style={outerStyle} className="z-[100] pointer-events-none max-w-[min(280px,calc(100vw-1.5rem))] w-max">
      <motion.div
        role={item.type === 'error' ? 'alert' : 'status'}
        aria-live="polite"
        initial={reduced ? { opacity: 1 } : { opacity: 0, scale: 0.7, y: pos.placeBelow ? -8 : 8 }}
        animate={
          reduced
            ? { opacity: 1 }
            : { opacity: 1, scale: [0.7, 1.06, 0.98, 1], y: [pos.placeBelow ? -8 : 8, 0] }
        }
        exit={reduced ? undefined : { opacity: 0, scale: 0.88, y: pos.placeBelow ? -4 : 4 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className={`pointer-events-auto relative flex items-center gap-2 px-3 py-2 rounded-xl bg-white border-2 ${borderCls}`}
      >
        <span className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${iconBadgeCls}`}>
          <Icon className="w-3.5 h-3.5 stroke-[2.5]" />
        </span>
        <p className={`text-xs font-semibold leading-snug ${textCls}`}>{item.message}</p>
        <button
          type="button"
          onClick={() => onDismiss(item.id)}
          className="text-slate-400 hover:text-slate-700 p-0.5 shrink-0"
          aria-label="Dismiss popup"
        >
          <X className="w-3 h-3" />
        </button>

        {pos.hasArrow && (
          <span
            aria-hidden="true"
            style={{ left: `calc(50% + ${pos.arrowOffsetPx}px)` }}
            className={`w-3 h-3 bg-white rotate-45 absolute -translate-x-1/2 ${
              pos.placeBelow
                ? `-top-[7px] border-l-2 border-t-2 ${arrowBorderCls}`
                : `-bottom-[7px] border-r-2 border-b-2 ${arrowBorderCls}`
            }`}
          />
        )}
      </motion.div>
    </div>
  );
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const lastClickedRef = useRef({ el: null, rect: null, at: 0 });
  const timersRef = useRef(new Map());

  useEffect(() => {
    const capture = (e) => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      const clickable = target.closest(CLICKABLE_SELECTOR) || target;
      if (clickable.getAttribute('aria-label') === 'Dismiss popup') return;
      lastClickedRef.current = {
        el: clickable,
        rect: clickable.getBoundingClientRect(),
        at: Date.now(),
      };
    };

    document.addEventListener('pointerdown', capture, true);
    document.addEventListener('click', capture, true);
    return () => {
      document.removeEventListener('pointerdown', capture, true);
      document.removeEventListener('click', capture, true);
      timersRef.current.forEach((t) => clearTimeout(t));
      timersRef.current.clear();
    };
  }, []);

  const remove = useCallback((id) => {
    const existingTimer = timersRef.current.get(id);
    if (existingTimer) {
      clearTimeout(existingTimer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (type, message) => {
      const id = `${Date.now()}-${Math.random()}`;
      const last = lastClickedRef.current;
      const isFresh = last.at && Date.now() - last.at < ANCHOR_MAX_AGE_MS;
      const anchorEl = isFresh ? last.el : null;
      const fallbackRect = isFresh ? last.rect : null;

      setToasts((prev) => {
        // Keep the latest anchored popup crisp (avoid stacked overlapping speech bubbles)
        const kept = anchorEl ? prev.filter((t) => t.anchorEl !== anchorEl) : prev;
        return [...kept.slice(-2), { id, type, message, anchorEl, fallbackRect }];
      });

      const timer = setTimeout(() => remove(id), 4000);
      timersRef.current.set(id, timer);
    },
    [remove]
  );

  const toast = {
    success: (msg) => push('success', msg),
    error: (msg) => push('error', msg),
    info: (msg) => push('info', msg),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="absolute top-0 left-0 w-full h-0 pointer-events-none z-[100]">
        <AnimatePresence>
          {toasts.map((item) => (
            <AnchoredToastBubble key={item.id} item={item} onDismiss={remove} />
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => useContext(ToastContext);
