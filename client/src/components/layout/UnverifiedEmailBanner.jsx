import React, { useState } from 'react';
import { MailWarning } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export const UnverifiedEmailBanner = () => {
  const { user, emailServiceConfigured, emailVerificationRequired } = useAuth();
  const toast = useToast();
  const [sending, setSending] = useState(false);

  if (!user || user.isEmailVerified || emailVerificationRequired !== true) return null;

  const handleResend = async () => {
    setSending(true);
    try {
      const { data } = await api.post('/auth/resend-verification', { email: user.email });
      toast.success(data.message);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
      <div className="flex items-center gap-2 min-w-0">
        <MailWarning className="w-4 h-4 shrink-0 text-amber-700" />
        <span>
          Your email (<span className="font-semibold">{user.email}</span>) is not verified yet.{' '}
          {emailServiceConfigured === false
            ? 'SMTP is not configured on this server, so verification links cannot be emailed right now.'
            : 'Please verify your email to protect your account.'}
        </span>
      </div>
      {emailServiceConfigured !== false && (
        <button
          type="button"
          onClick={handleResend}
          disabled={sending}
          className="font-semibold text-amber-900 underline hover:text-amber-700 disabled:opacity-50 shrink-0"
        >
          {sending ? 'Sending...' : 'Resend verification email'}
        </button>
      )}
    </div>
  );
};
