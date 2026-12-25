import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Leaf, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const Footer: React.FC = () => {
  const location = useLocation();
  const { role } = useAuth();
  if (['/', '/landing', '/login', '/signup', '/forgot-password'].includes(location.pathname)) {
    return null;
  }

  return (
    <footer className="surface-panel border-x-0 border-b-0 text-xs mt-auto pb-20 lg:pb-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-6">
          <div className="space-y-2.5 md:col-span-1">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white">
                <Leaf className="w-4 h-4" />
              </div>
              <span className="font-bold text-sm tracking-tight font-display">DreamConnect</span>
            </div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-accent)]">
              Where Connections Grow
            </p>
            <p className="text-[var(--text-muted)] text-xs leading-relaxed">
              Safeguarded alumni mentorship, monthly digests, and vetted career resources built by Team TECH VORTEX for
              Dream a Dream &amp; Atria Institute of Technology.
            </p>
          </div>

          <div>
            <h4 className="font-semibold mb-2.5 text-xs tracking-wider uppercase font-mono">ASIP &amp; Core Modules</h4>
            <ul className="space-y-1.5 text-[var(--text-secondary)]">
              <li><Link to="/asip" className="hover:text-[var(--text-accent)] transition-colors font-semibold">ASIP Task 3 Prototype</Link></li>
              <li><Link to="/mentorship" className="hover:text-[var(--text-accent)] transition-colors">Mentorship Hub</Link></li>
              <li><Link to="/career" className="hover:text-[var(--text-accent)] transition-colors">Career Growth Hub</Link></li>
              <li><Link to="/community" className="hover:text-[var(--text-accent)] transition-colors">Professional Community</Link></li>
              <li><Link to="/collaboration" className="hover:text-[var(--text-accent)] transition-colors">Collaboration &amp; Events</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-2.5 text-xs tracking-wider uppercase font-mono">
              {role === 'admin' ? 'Governance' : role === 'mentor' ? 'Mentor Workspace' : 'Growth Intelligence'}
            </h4>
            <ul className="space-y-1.5 text-[var(--text-secondary)]">
              <li>
                <Link
                  to={role === 'admin' ? '/admin/dashboard' : role === 'mentor' ? '/mentor/dashboard' : '/student/dashboard'}
                  className="hover:text-[var(--text-accent)] transition-colors"
                >
                  Personalized Overview
                </Link>
              </li>
              <li><Link to="/asip?phase=phase1" className="hover:text-[var(--text-accent)] transition-colors">Phase 1: Monthly Digest</Link></li>
              <li><Link to="/asip?phase=phase2" className="hover:text-[var(--text-accent)] transition-colors">Phase 2: Moderated Help</Link></li>
              <li><Link to="/asip?phase=phase3" className="hover:text-[var(--text-accent)] transition-colors">Phase 3: Trusted Resources</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-2.5 text-xs tracking-wider uppercase font-mono">Safeguarding &amp; Privacy</h4>
            <p className="text-[var(--text-muted)] mb-2 leading-relaxed">
              Educational prototype. All people, opportunities, questions and responses are fictional.
            </p>
            <div className="flex items-center gap-1.5 text-[var(--text-accent)] text-xs font-mono">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Isolated Local Simulation Store</span>
            </div>
          </div>
        </div>

        <div className="pt-5 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row items-center justify-between gap-3 text-[var(--text-muted)] text-[11px] font-mono">
          <p>© {new Date().getFullYear()} DreamConnect • Team TECH VORTEX • Atria Institute of Technology.</p>
          <p>Where Connections Grow</p>
        </div>
      </div>
    </footer>
  );
};
