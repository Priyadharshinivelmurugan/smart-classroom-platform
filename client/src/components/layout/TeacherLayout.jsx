import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpenCheck,
  Users,
  PlusSquare,
  Database,
  Radio,
  ClipboardList,
  CalendarCheck,
  BarChart3,
  Megaphone,
  MessageSquareMore,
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

const TEACHER_NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { to: '/teacher/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/teacher/classes', label: 'My Classes', icon: BookOpenCheck },
      { to: '/teacher/students', label: 'Students', icon: Users },
    ],
  },
  {
    label: 'Assessment',
    items: [
      { to: '/teacher/create-quiz', label: 'Create Quiz', icon: PlusSquare },
      { to: '/teacher/question-bank', label: 'Question Bank', icon: Database },
      { to: '/teacher/live-quiz', label: 'Live Quiz', icon: Radio },
      { to: '/teacher/assignments', label: 'Assignments', icon: ClipboardList },
    ],
  },
  {
    label: 'Classroom',
    items: [
      { to: '/teacher/attendance', label: 'Attendance', icon: CalendarCheck },
      { to: '/teacher/analytics', label: 'Analytics', icon: BarChart3 },
      { to: '/teacher/announcements', label: 'Announcements', icon: Megaphone },
      { to: '/teacher/doubts', label: 'Doubt Management', icon: MessageSquareMore },
      { to: '/teacher/settings', label: 'Settings', icon: Settings },
    ],
  },
];

const SidebarContent = ({ onNavigate }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="flex flex-col h-full bg-navy-900 text-slate-300">
      <div className="h-16 px-5 flex items-center border-b border-navy-800 shrink-0">
        <LectioLogo light size="sm" showTagline />
      </div>

      <div className="flex-1 overflow-y-auto py-4 px-3 space-y-5">
        {TEACHER_NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-400/80 mb-2">
              {group.label}
            </p>
            <nav className="space-y-0.5">
              {group.items.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                      isActive
                        ? 'bg-accent text-white shadow-sm'
                        : 'text-slate-300 hover:bg-navy-800 hover:text-white'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{label}</span>
                </NavLink>
              ))}
            </nav>
          </div>
        ))}
      </div>

      <div className="p-3 border-t border-navy-800 shrink-0">
        <div className="flex items-center gap-2.5 px-2 py-2">
          <Avatar name={user?.fullName} src={user?.avatarUrl} size="sm" className="bg-accent" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-white truncate">{user?.fullName}</p>
            <p className="text-[11px] text-slate-400 truncate">Teacher / Admin</p>
          </div>
          <button
            onClick={() => { logout(); navigate('/login'); }}
            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-navy-800"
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

export const TeacherLayout = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex bg-canvas">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-[248px] shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-navy-950/50" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 w-[264px] max-w-[85vw] h-full shadow-elevated">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-3 text-slate-300 hover:text-white p-1"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-xs font-medium text-slate-500 hidden sm:inline">
              Educator Console
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <Button variant="lavender" size="sm" onClick={() => navigate('/teacher/live-quiz')}>
              <Radio className="w-3.5 h-3.5" /> Start Live Quiz
            </Button>
            <Button variant="primary" size="sm" onClick={() => navigate('/teacher/create-quiz')}>
              <PlusSquare className="w-3.5 h-3.5" /> New Quiz
            </Button>
            <NotificationBell />
          </div>
        </header>

        <UnverifiedEmailBanner />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
