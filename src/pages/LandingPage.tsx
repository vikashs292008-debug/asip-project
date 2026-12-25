import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Leaf, ShieldCheck, Sparkles } from 'lucide-react';
import { ThemeToggle } from '../components/common/ThemeToggle';
import { GetStartedButton, GlassAiButton } from '../components/ui/GetStartedButton';
import { TextReveal } from '../components/ui/MotionPrimitives';
import { useTheme } from '../context/ThemeContext';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { theme } = useTheme();

  return (
    <div className="relative min-h-dvh app-canvas flex flex-col justify-between overflow-x-clip">
      {/* Clean Minimal Pre-Login Header */}
      <header className="sticky top-0 z-30 pt-3 px-3 sm:px-6 pointer-events-auto">
        <div className="max-w-7xl mx-auto glass-panel rounded-2xl px-3 sm:px-5 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-3">
          <Link to="/" className="flex items-center gap-2 sm:gap-2.5 min-w-0 group">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-[#22c55e] to-[#103c24] border border-[#a5f3a8]/40 flex items-center justify-center text-[#f0fdf4] shadow-sm shrink-0">
              <Leaf className="w-4 h-4 text-[#a5f3a8]" />
            </div>
            <div className="min-w-0">
              <span className="font-bold text-xs sm:text-base tracking-tight font-display block leading-none text-[var(--text-primary)] whitespace-nowrap">
                DreamConnect
              </span>
              <span className="hidden sm:block text-[10px] font-mono uppercase tracking-wider text-[var(--text-accent)] truncate mt-0.5">
                Where Connections Grow
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2.5 shrink-0">
            <ThemeToggle variant="segmented" />
            <div className="hidden sm:flex items-center gap-2">
              <GlassAiButton label="Sign In" onClick={() => navigate('/login')} />
              <GetStartedButton label="Get Started" onClick={() => navigate('/signup')} />
            </div>
          </div>
        </div>
      </header>

      {/* Focused Single Entry Screen (Full Dashboard & ASIP UI Unlock Inside Workspace) */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-6 py-12">
        <div className="max-w-3xl w-full surface-readable rounded-3xl p-6 sm:p-10 text-center space-y-6 shadow-2xl">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full surface-inset text-xs font-mono text-[var(--text-accent)]"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Atria Institute of Technology × Dream a Dream</span>
          </motion.div>

          <TextReveal>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight font-display leading-[1.08] text-[var(--text-primary)]">
              DreamConnect — Where Connections Grow Safely
            </h1>
          </TextReveal>

          <p className="text-sm sm:text-base text-[var(--text-secondary)] max-w-xl mx-auto leading-relaxed">
            Connect with verified alumni mentors, track career growth, and collaborate inside a 2FA-protected
            mentorship network. Sign in or create an account to open your workspace.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <GetStartedButton label="Get Started — Sign Up" onClick={() => navigate('/signup')} />
            <GlassAiButton label="Sign In" onClick={() => navigate('/login')} />
          </div>

          <div className="pt-4 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5 font-mono">
              <ShieldCheck className="w-3.5 h-3.5 text-[var(--text-accent)]" />
              OTP + 2FA Protected • Theme:{' '}
              {theme === 'animated' ? 'Animated 3D' : theme === 'dark' ? 'Dark' : 'Light Silver'}
            </span>
            <Link
              to="/asip"
              className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-accent)] hover:underline"
            >
              <span>Open ASIP Task 3 Evaluator Demo</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </main>

      {/* Subtle Footer */}
      <footer className="relative z-10 glass-panel border-x-0 border-b-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[var(--text-muted)] font-mono">
          <span>DreamConnect • Team TECH VORTEX • Atria Institute of Technology</span>
          <span>Educational prototype. All demo ASIP people, opportunities, questions and responses are fictional.</span>
        </div>
      </footer>
    </div>
  );
};
