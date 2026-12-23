import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Home,
  KeyRound,
  BookOpen,
  Users2,
  Flame,
  TrendingUp,
  NotebookPen,
  History,
  Trophy,
  ClipboardCheck,
  MessageCircleQuestion,
  Settings,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { LectioLogo } from '../brand/LectioLogo';
import { Avatar, Button } from '../ui';
import { NotificationBell } from './NotificationBell';
import { UnverifiedEmailBanner } from './UnverifiedEmailBanner';
import { useAuth } from '../../context/AuthContext';

const STUDENT_NAV = [
  { to: '/student/dashboard', label: 'Dashboard', icon: Home },
  { to: '/student/join-quiz', label: 'Join Quiz', icon: KeyRound },
  { to: '/student/practice', label: 'Practice Zone', icon: BookOpen },
  { to: '/student/team-battle', label: 'Team Battle', icon: Users2 },
  { to: '/student/daily-challenge', label: 'Daily Challenge', icon: Flame },
  { to: '/student/performance', label: 'My Performance', icon: TrendingUp },
  { to: '/student/mistakes', label: 'Mistake Notebook', icon: NotebookPen },
  { to: '/student/history', label: 'Quiz History', icon: History },
  { to: '/student/achievements', label: 'Achievements', icon: Trophy },
  { to: '/student/assignments', label: 'Assignments', icon: ClipboardCheck },
  { to: '/student/doubts', label: 'Doubt Zone', icon: MessageCircleQuestion },
  { to: '/student/settings', label: 'Settings', icon: Settings },
];

const StudentSidebar = ({ onNavigate }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="flex flex-col h-full bg-white border-r border-slate-200/90">
      <div className="h-16 px-5 flex items-center border-b border-slate-100 shrink-0">
        <LectioLogo size="sm" />
      </div>

      <div className="flex-1 overflow-y-auto py-4 px-3 space-y-0.5">
        {STUDENT_NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                isActive
                  ? 'bg-lavender-100 text-accent font-semibold'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-navy-900'
              }`
            }
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span className="truncate">{label}</span>
          </NavLink>
        ))}
      </div>

      <div className="p-3 border-t border-slate-100 shrink-0">
        <div className="p-2.5 rounded-lg bg-lavender-50 border border-lavender-200/70 mb-2">
          <div className="flex items-center justify-between text-[11px] font-semibold text-navy-900">
            <span>Level {user?.level || 1}</span>
            <span className="text-accent">{user?.xp || 0} XP</span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-600 mt-1">
            <Flame className="w-3.5 h-3.5 text-amber-600" />
            <span>{user?.streak || 0}-day streak</span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 px-1.5 py-1">
          <Avatar name={user?.fullName} src={user?.avatarUrl} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-navy-900 truncate">{user?.fullName}</p>
            <p className="text-[11px] text-slate-500 truncate">{user?.studentId || 'Student'}</p>
          </div>
          <button
            onClick={() => { logout(); navigate('/login'); }}
            className="p-1.5 rounded-md text-slate-400 hover:text-navy-900 hover:bg-slate-100"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export const StudentLayout = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex bg-canvas">
      <aside className="hidden lg:block w-[236px] shrink-0 sticky top-0 h-screen">
        <StudentSidebar />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-navy-950/45" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 w-[256px] max-w-[85vw] h-full shadow-elevated">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-3 text-slate-500 hover:text-navy-900 p-1"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
            <StudentSidebar onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white/90 backdrop-blur border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-xs font-medium text-slate-500 hidden sm:inline">
              Student Learning Hub
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <Button variant="primary" size="sm" onClick={() => navigate('/student/join-quiz')}>
              <KeyRound className="w-3.5 h-3.5" /> Enter Game PIN
            </Button>
            <NotificationBell />
          </div>
        </header>

        <UnverifiedEmailBanner />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1320px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
