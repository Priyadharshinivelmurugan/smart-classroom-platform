import React, { useState } from 'react';
import { LogOut, Save, Upload } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import { Avatar, Button, ErrorAlert, PageHeader, PasswordInput, SuccessAlert } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';

export const TeacherSettingsPage = () => {
  const { user, setUser, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const toast = useToast();
  const navigate = useNavigate();

  const [profile, setProfile] = useState({
    fullName: user?.fullName || '',
    institutionName: user?.institutionName || '',
    designation: user?.designation || 'Educator',
    bio: user?.bio || '',
  });
  const [prefs, setPrefs] = useState(user?.notificationPrefs || {});
  const [avatarFile, setAvatarFile] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');

  const saveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const fd = new FormData();
      Object.entries(profile).forEach(([k, v]) => fd.append(k, v));
      fd.append('notificationPrefs', JSON.stringify(prefs));
      fd.append('themePreference', theme);
      if (avatarFile) fd.append('avatar', avatarFile);

      const { data } = await api.patch('/auth/profile', fd);
      setUser(data.user);
      toast.success('Profile settings saved.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    setPwError('');
    setPwSuccess('');
    if (pw.newPassword.length < 8) return setPwError('Minimum 8 characters.');
    if (pw.newPassword !== pw.confirm) return setPwError('Passwords do not match.');
    try {
      const { data } = await api.post('/auth/change-password', {
        currentPassword: pw.currentPassword,
        newPassword: pw.newPassword,
      });
      setPwSuccess(data.message);
      setPw({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) {
      setPwError(err.message);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        eyebrow="Account"
        title="Settings"
        subtitle="Manage your educator profile, security credentials, and workspace preferences."
      />

      <form onSubmit={saveProfile} className="surface-card p-6 space-y-5">
        <div className="flex items-center gap-4">
          <Avatar name={user?.fullName} src={user?.avatarUrl} size="xl" />
          <div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-accent cursor-pointer hover:underline">
              <Upload className="w-3.5 h-3.5" /> Change profile photo
              <input type="file" accept="image/*" className="hidden" onChange={(e) => setAvatarFile(e.target.files?.[0] || null)} />
            </label>
            {avatarFile && <p className="text-xs text-slate-500 mt-1">Selected: {avatarFile.name}</p>}
            <p className="text-xs text-slate-400 mt-1">{user?.email}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label-text">Full Name</label>
            <input className="input-field" value={profile.fullName} onChange={(e) => setProfile({ ...profile, fullName: e.target.value })} />
          </div>
          <div>
            <label className="label-text">Designation</label>
            <input className="input-field" value={profile.designation} onChange={(e) => setProfile({ ...profile, designation: e.target.value })} />
          </div>
        </div>
        <div>
          <label className="label-text">Institution Name</label>
          <input className="input-field" value={profile.institutionName} onChange={(e) => setProfile({ ...profile, institutionName: e.target.value })} />
        </div>
        <div>
          <label className="label-text">Short Bio</label>
          <textarea rows={2} className="input-field" value={profile.bio} onChange={(e) => setProfile({ ...profile, bio: e.target.value })} />
        </div>

        <div className="pt-4 border-t border-slate-100">
          <h3 className="text-sm font-bold text-navy-900 mb-3">Notification & Theme Preferences</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            {[
              ['quizAlerts', 'Quiz submissions & alerts'],
              ['doubtReplies', 'New student doubts'],
              ['assignmentAlerts', 'Assignment notifications'],
              ['emailUpdates', 'Email digest updates'],
            ].map(([k, label]) => (
              <label key={k} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(prefs[k])}
                  onChange={(e) => setPrefs({ ...prefs, [k]: e.target.checked })}
                  className="rounded text-accent"
                />
                {label}
              </label>
            ))}
          </div>
          <div className="mt-4 flex items-center gap-3 text-xs">
            <span className="font-semibold text-slate-700">Canvas Tone:</span>
            {[['light', 'Crisp White'], ['slate', 'Soft Slate']].map(([val, lbl]) => (
              <button
                key={val}
                type="button"
                onClick={() => setTheme(val)}
                className={`px-3 py-1 rounded-md border font-medium ${theme === val ? 'bg-navy-900 text-white border-navy-900' : 'bg-white text-slate-600 border-slate-300'}`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="flex justify-end">
          <Button type="submit" loading={savingProfile}>
            <Save className="w-4 h-4" /> Save Changes
          </Button>
        </div>
      </form>

      <form onSubmit={changePassword} className="surface-card p-6 space-y-4">
        <h2 className="text-base font-bold text-navy-900">Change Password</h2>
        <ErrorAlert message={pwError} />
        <SuccessAlert message={pwSuccess} />
        <div>
          <label className="label-text">Current Password</label>
          <PasswordInput value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} required />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label-text">New Password</label>
            <PasswordInput value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} showStrength required />
          </div>
          <div>
            <label className="label-text">Confirm New Password</label>
            <PasswordInput value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} required />
          </div>
        </div>
        <Button type="submit" variant="navy">Update Password</Button>
      </form>

      <div className="surface-card p-5 flex items-center justify-between">
        <div>
          <p className="text-sm font-bold text-navy-900">Sign Out</p>
          <p className="text-xs text-slate-500">End your current session on this device.</p>
        </div>
        <Button variant="secondary" onClick={() => { logout(); navigate('/login'); }}>
          <LogOut className="w-4 h-4" /> Logout
        </Button>
      </div>
    </div>
  );
};
