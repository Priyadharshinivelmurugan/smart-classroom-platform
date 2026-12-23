import React, { useState } from 'react';
import { Eye, EyeOff, Loader2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { checkPasswordStrength, getInitials } from '../../utils/format';
import { resolveAssetUrl } from '../../services/api';

export const Button = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  className = '',
  children,
  disabled,
  type = 'button',
  ...props
}) => {
  const variants = {
    primary: 'bg-accent text-white hover:bg-accent-hover border border-transparent shadow-sm',
    navy: 'bg-navy-900 text-white hover:bg-navy-800 border border-transparent shadow-sm',
    secondary: 'bg-white text-navy-900 border border-slate-300 hover:bg-slate-50',
    lavender: 'bg-lavender-100 text-accent hover:bg-lavender-200 border border-lavender-200',
    danger: 'bg-rose-600 text-white hover:bg-rose-700 border border-transparent',
    ghost: 'bg-transparent text-slate-600 hover:bg-slate-100 border border-transparent',
  };
  const sizes = {
    sm: 'text-xs px-3 py-1.5 rounded-md gap-1.5',
    md: 'text-sm px-4 py-2 rounded-control gap-2',
    lg: 'text-sm px-5 py-2.5 rounded-control gap-2',
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-medium transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-accent/25 disabled:opacity-60 disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" />}
      {children}
    </button>
  );
};

export const Badge = ({ tone = 'neutral', className = '', children }) => {
  const tones = {
    neutral: 'bg-slate-100 text-slate-700 border-slate-200',
    accent: 'bg-lavender-100 text-accent border-lavender-200',
    navy: 'bg-navy-900/10 text-navy-900 border-navy-900/15',
    success: 'bg-emerald-50 text-teal-700 border-emerald-200',
    warning: 'bg-amber-50 text-amber-800 border-amber-200',
    danger: 'bg-rose-50 text-rose-700 border-rose-200',
    info: 'bg-blue-50 text-blue-700 border-blue-200',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-md border ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
};

export const Avatar = ({ name = '', src = '', size = 'md', className = '' }) => {
  const sizes = {
    sm: 'w-7 h-7 text-[11px]',
    md: 'w-9 h-9 text-xs',
    lg: 'w-12 h-12 text-sm',
    xl: 'w-16 h-16 text-lg',
  };
  if (src) {
    return (
      <img
        src={resolveAssetUrl(src)}
        alt={name}
        className={`${sizes[size]} rounded-full object-cover border border-slate-200 shrink-0 ${className}`}
      />
    );
  }
  return (
    <div
      className={`${sizes[size]} rounded-full bg-navy-900 text-white font-semibold inline-flex items-center justify-center shrink-0 ${className}`}
    >
      {getInitials(name)}
    </div>
  );
};

export const PasswordInput = ({ value, onChange, showStrength = false, ...props }) => {
  const [visible, setVisible] = useState(false);
  const strength = showStrength ? checkPasswordStrength(value) : null;

  return (
    <div>
      <div className="relative">
        <input
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          className="input-field pr-10"
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
          aria-label={visible ? 'Hide password' : 'Show password'}
        >
          {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
      {showStrength && value && (
        <div className="mt-2">
          <div className="grid grid-cols-4 gap-1">
            {[1, 2, 3, 4].map((step) => (
              <div
                key={step}
                className={`h-1 rounded-full transition-colors ${
                  step <= strength.score ? strength.color : 'bg-slate-200'
                }`}
              />
            ))}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Password strength: <span className="font-medium text-slate-700">{strength.label}</span>
          </p>
        </div>
      )}
    </div>
  );
};

export const Modal = ({ open, onClose, title, subtitle, maxWidth = 'max-w-lg', children }) => (
  <AnimatePresence>
    {open && (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-navy-950/45 backdrop-blur-[2px]"
        />
        <motion.div
          initial={{ opacity: 0, y: 10, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, scale: 0.98 }}
          transition={{ duration: 0.16 }}
          className={`relative z-10 w-full ${maxWidth} bg-white rounded-card border border-slate-200 shadow-elevated max-h-[90vh] flex flex-col`}
        >
          <div className="flex items-start justify-between px-6 py-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-navy-900">{title}</h3>
              {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Close modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="px-6 py-5 overflow-y-auto">{children}</div>
        </motion.div>
      </div>
    )}
  </AnimatePresence>
);

export const LoadingState = ({ label = 'Loading workspace...' }) => (
  <div className="flex flex-col items-center justify-center py-16 text-slate-500 gap-3">
    <Loader2 className="w-6 h-6 animate-spin text-accent" />
    <p className="text-sm">{label}</p>
  </div>
);

export const EmptyState = ({ icon: Icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center text-center py-14 px-6 border border-dashed border-slate-200 rounded-card bg-white/60">
    {Icon && (
      <div className="w-11 h-11 rounded-lg bg-lavender-100 text-accent flex items-center justify-center mb-3">
        <Icon className="w-5 h-5" />
      </div>
    )}
    <h4 className="text-sm font-semibold text-navy-900">{title}</h4>
    {description && <p className="text-sm text-slate-500 max-w-sm mt-1">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const PageHeader = ({ title, subtitle, actions, eyebrow }) => (
  <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
    <div>
      {eyebrow && (
        <p className="text-[11px] font-semibold uppercase tracking-wider text-accent mb-1">
          {eyebrow}
        </p>
      )}
      <h1 className="text-2xl font-bold text-navy-900 tracking-tight">{title}</h1>
      {subtitle && <p className="text-sm text-slate-500 mt-1">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
  </div>
);

export const StatTile = ({ label, value, hint, icon: Icon, tone = 'default' }) => (
  <div className="surface-card p-5 flex items-start justify-between gap-3">
    <div className="min-w-0">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="text-2xl font-bold text-navy-900 font-display mt-1 tabular-nums">{value}</p>
      {hint && <p className="text-xs text-slate-500 mt-1">{hint}</p>}
    </div>
    {Icon && (
      <div
        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
          tone === 'accent'
            ? 'bg-lavender-100 text-accent'
            : tone === 'success'
            ? 'bg-emerald-50 text-teal-700'
            : tone === 'navy'
            ? 'bg-navy-900 text-white'
            : 'bg-slate-100 text-slate-600'
        }`}
      >
        <Icon className="w-4 h-4" />
      </div>
    )}
  </div>
);

export const ErrorAlert = ({ message }) =>
  message ? (
    <div className="p-3 rounded-control bg-rose-50 border border-rose-200 text-sm text-rose-700">
      {message}
    </div>
  ) : null;

export const SuccessAlert = ({ message }) =>
  message ? (
    <div className="p-3 rounded-control bg-emerald-50 border border-emerald-200 text-sm text-teal-800">
      {message}
    </div>
  ) : null;
