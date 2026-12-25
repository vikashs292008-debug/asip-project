import React from 'react';
import { Sun, Moon, Sparkles } from 'lucide-react';
import { Theme, useTheme } from '../../context/ThemeContext';

interface ThemeToggleProps {
  variant?: 'icon' | 'segmented';
  className?: string;
}

const MODES: { id: Theme; label: string; short: string; icon: React.ElementType }[] = [
  { id: 'light', label: 'Light', short: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', short: 'Dark', icon: Moon },
  { id: 'animated', label: 'Animated 3D', short: '3D', icon: Sparkles },
];

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ variant = 'segmented', className = '' }) => {
  const { theme, setTheme, toggleTheme } = useTheme();

  if (variant === 'icon') {
    const current = MODES.find((m) => m.id === theme) || MODES[2];
    const Icon = current.icon;
    return (
      <button
        type="button"
        onClick={toggleTheme}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl surface-inset text-xs font-semibold hover:border-[var(--border-strong)] transition-colors cursor-pointer ${className}`}
        aria-label={`Theme: ${current.label}. Click to cycle Light, Dark, and Animated themes.`}
        title={`Theme: ${current.label} (Click to switch Light / Dark / Animated)`}
      >
        <Icon className="w-3.5 h-3.5 text-[var(--text-accent)]" />
        <span>{current.label}</span>
      </button>
    );
  }

  return (
    <div
      className={`inline-flex items-center p-1 rounded-xl surface-inset gap-1 ${className}`}
      role="group"
      aria-label="Theme selector: Light, Dark, or Animated 3D"
    >
      {MODES.map((m) => {
        const Icon = m.icon;
        const active = theme === m.id;
        const activeClasses =
          theme === 'light'
            ? 'bg-gradient-to-b from-white to-slate-200 text-slate-900 border border-slate-300 shadow-xs'
            : theme === 'dark'
            ? 'bg-zinc-800 text-zinc-100 border border-zinc-600 shadow-xs'
            : 'bg-[#103c24] text-[#a5f3a8] border border-[#22c55e]/50 shadow-xs';

        return (
          <button
            key={m.id}
            type="button"
            onClick={() => setTheme(m.id)}
            aria-pressed={active}
            className={`inline-flex items-center gap-1 px-1.5 sm:px-2.5 py-1 sm:py-1.5 rounded-lg text-[10px] sm:text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap border ${
              active
                ? activeClasses
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Icon className="w-3 h-3 shrink-0" />
            <span className="hidden sm:inline">{m.label}</span>
            <span className="sm:hidden">{m.short}</span>
          </button>
        );
      })}
    </div>
  );
};
