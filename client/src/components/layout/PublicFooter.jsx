import React from 'react';
import { Link } from 'react-router-dom';
import { LectioLogo } from '../brand/LectioLogo';

export const PublicFooter = () => (
  <footer className="bg-navy-900 text-slate-300 border-t border-navy-800">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
        <div className="md:col-span-1">
          <LectioLogo light showTagline label="Smart Classroom Platform" />
          <p className="text-sm text-slate-400 mt-4 leading-relaxed">
            Built for universities, schools, and training cohorts that run live interactive instruction alongside structured assessment.
          </p>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-white mb-3">Platform</h4>
          <ul className="space-y-2 text-sm text-slate-400">
            <li><a href="/#features" className="hover:text-white transition-colors">Live Quizzes</a></li>
            <li><a href="/#features" className="hover:text-white transition-colors">Question Bank</a></li>
            <li><a href="/#features" className="hover:text-white transition-colors">Answer Review Modes</a></li>
            <li><a href="/#features" className="hover:text-white transition-colors">Learning Analytics</a></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-white mb-3">Access</h4>
          <ul className="space-y-2 text-sm text-slate-400">
            <li><Link to="/join" className="hover:text-white transition-colors">Join Live Quiz</Link></li>
            <li><Link to="/login?role=student" className="hover:text-white transition-colors">Student Portal</Link></li>
            <li><Link to="/login?role=teacher" className="hover:text-white transition-colors">Teacher Console</Link></li>
            <li><Link to="/register/teacher" className="hover:text-white transition-colors">Request Faculty Account</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-white mb-3">Account</h4>
          <ul className="space-y-2 text-sm text-slate-400">
            <li><Link to="/register/student" className="hover:text-white transition-colors">Student Registration</Link></li>
            <li><Link to="/forgot-password" className="hover:text-white transition-colors">Password Recovery</Link></li>
          </ul>
        </div>
      </div>

      <div className="mt-12 pt-6 border-t border-navy-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
        <p>© {new Date().getFullYear()} Smart Classroom Platform. All rights reserved.</p>
        <p>Designed for focused teaching and measurable student mastery.</p>
      </div>
    </div>
  </footer>
);
