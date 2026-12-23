import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { LectioLogo } from '../brand/LectioLogo';
import { Button } from '../ui';
import { useAuth } from '../../context/AuthContext';

export const PublicNavbar = () => {
  const [open, setOpen] = useState(false);
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const dashboardHref = user?.role === 'teacher' ? '/teacher/dashboard' : '/student/dashboard';

  return (
    <header className="sticky top-0 z-40 bg-[#FCFCFA]/95 backdrop-blur border-b border-lavender-200/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="shrink-0">
          <LectioLogo label="Smart Classroom Platform" />
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
          <a href="/#features" className="hover:text-navy-900 transition-colors">Platform</a>
          <a href="/#how-it-works" className="hover:text-navy-900 transition-colors">How it works</a>
          <a href="/#roles" className="hover:text-navy-900 transition-colors">For Educators</a>
          <a href="/#preview" className="hover:text-navy-900 transition-colors">Live Preview</a>
        </nav>

        <div className="hidden md:flex items-center gap-2.5">
          <Button variant="lavender" size="sm" onClick={() => navigate('/join')}>
            Join Quiz
          </Button>
          {isAuthenticated ? (
            <Button variant="navy" size="sm" onClick={() => navigate(dashboardHref)}>
              Open Workspace
            </Button>
          ) : (
            <>
              <Button variant="ghost" size="sm" onClick={() => navigate('/login?role=student')}>
                Student Login
              </Button>
              <Button variant="secondary" size="sm" onClick={() => navigate('/login?role=teacher')}>
                Teacher Login
              </Button>
              <Button variant="primary" size="sm" onClick={() => navigate('/register/student')}>
                Get Started
              </Button>
            </>
          )}
        </div>

        <button
          onClick={() => setOpen((o) => !o)}
          className="md:hidden p-2 rounded-md text-slate-700 hover:bg-slate-100"
          aria-label="Toggle navigation"
        >
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {open && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
          <div className="flex flex-col gap-2 text-sm font-medium text-slate-700">
            <a href="/#features" onClick={() => setOpen(false)} className="py-1.5">Platform</a>
            <a href="/#how-it-works" onClick={() => setOpen(false)} className="py-1.5">How it works</a>
            <a href="/#roles" onClick={() => setOpen(false)} className="py-1.5">For Educators</a>
            <a href="/#preview" onClick={() => setOpen(false)} className="py-1.5">Live Preview</a>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
            <Button variant="lavender" size="sm" onClick={() => { setOpen(false); navigate('/join'); }}>
              Join Quiz
            </Button>
            <Button variant="primary" size="sm" onClick={() => { setOpen(false); navigate('/register/student'); }}>
              Get Started
            </Button>
            <Button variant="secondary" size="sm" onClick={() => { setOpen(false); navigate('/login?role=student'); }}>
              Student Login
            </Button>
            <Button variant="navy" size="sm" onClick={() => { setOpen(false); navigate('/login?role=teacher'); }}>
              Teacher Login
            </Button>
          </div>
        </div>
      )}
    </header>
  );
};
