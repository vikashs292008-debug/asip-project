import React from 'react';
import { Sliders, Sparkles } from 'lucide-react';
import { ForestQualityPreset, useBackgroundQuality } from '../../context/BackgroundQualityContext';

const OPTIONS: { value: ForestQualityPreset; label: string; short: string; desc: string }[] = [
  { value: 'auto', label: '1. Automatic quality', short: 'Auto', desc: 'Adapts dynamically to device GPU, screen size, and network.' },
  { value: 'high', label: '2. High quality', short: 'High', desc: 'Full 155k+ foliage density, 3,600 pollen motes, fireflies & butterfly (60 FPS).' },
  { value: 'balanced', label: '3. Balanced quality', short: 'Balanced', desc: 'Smooth foliage, fireflies & butterfly tuned for laptops & tablets.' },
  { value: 'performance', label: '4. Performance mode', short: 'Perf', desc: 'Battery-friendly low resolution & capped frame pacing for phones.' },
  { value: 'reduced', label: '5. Reduced motion', short: 'Reduced', desc: 'Static serene forest frame without motion animations.' },
];

export const BackgroundQualitySelector: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { preset, setPreset, effectiveTier, webglStatus } = useBackgroundQuality();

  if (compact) {
    return (
      <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl surface-inset text-[11px]">
        <Sparkles className="w-3.5 h-3.5 text-[var(--text-accent)] shrink-0" />
        <label htmlFor="dc-bg-quality-compact" className="sr-only">
          3D Forest Quality
        </label>
        <select
          id="dc-bg-quality-compact"
          value={preset}
          onChange={(e) => setPreset(e.target.value as ForestQualityPreset)}
          className="bg-transparent text-xs font-medium text-[var(--text-primary)] focus:outline-none cursor-pointer"
          title={`3D Forest Mode (${effectiveTier}, ${webglStatus})`}
        >
          {OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value} className="bg-[#07110b] text-[#f0fdf4]">
              Scene: {opt.short}
            </option>
          ))}
        </select>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-[var(--text-accent)]" />
          <span className="text-sm font-semibold text-[var(--text-primary)]">
            3D Forest Atmosphere Quality
          </span>
        </div>
        <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full surface-inset text-[var(--text-accent)]">
          Active: {effectiveTier} • {webglStatus === 'active' ? 'WebGL 3D' : webglStatus === 'fallback' ? 'Atmospheric Fallback' : 'Initializing'}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
        {OPTIONS.map((opt) => {
          const active = preset === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => setPreset(opt.value)}
              className={`p-3 rounded-xl text-left border transition-all cursor-pointer ${
                active
                  ? 'border-[#22c55e] bg-[#103c24]/70 text-[#f0fdf4] shadow-sm'
                  : 'surface-inset hover:border-[#a5f3a8]/40 text-[var(--text-secondary)]'
              }`}
            >
              <div className="text-xs font-bold text-[var(--text-primary)]">{opt.label}</div>
              <p className="text-[11px] text-[var(--text-muted)] mt-1 leading-snug">{opt.desc}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
};
