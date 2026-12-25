import React from 'react';
import { motion } from 'framer-motion';
import { BookOpen, ShieldCheck, Compass, ArrowRight, CheckCircle2 } from 'lucide-react';

export type AsipPhaseId = 'phase1' | 'phase2' | 'phase3';

interface PhasedRolloutTimelineProps {
  activePhase: AsipPhaseId;
  onSelectPhase: (phase: AsipPhaseId) => void;
  stats: {
    publishedDigests: number;
    draftDigests: number;
    pendingRequests: number;
    deliveredGuidance: number;
    approvedResources: number;
  };
}

const PHASES: {
  id: AsipPhaseId;
  step: string;
  title: string;
  subtitle: string;
  safeguardNote: string;
  icon: React.ElementType;
}[] = [
  {
    id: 'phase1',
    step: 'PHASE 1',
    title: 'Monthly Digest',
    subtitle: 'Low-friction curated opportunities, workshops, scholarships & alumni reflections.',
    safeguardNote: 'Zero real emails sent • Drafts hidden until Facilitator publishes',
    icon: BookOpen,
  },
  {
    id: 'phase2',
    step: 'PHASE 2',
    title: 'Moderated Help Requests',
    subtitle: 'Structured Q&A with Facilitator redaction, mentor assignment & response approval.',
    safeguardNote: 'Mentors never see pending/rejected items • Guidance reviewed pre-delivery',
    icon: ShieldCheck,
  },
  {
    id: 'phase3',
    step: 'PHASE 3',
    title: 'Trusted Resources & Follow-Up',
    subtitle: 'Facilitator-vetted resource library linked to longitudinal follow-up & feedback.',
    safeguardNote: 'Only approved resources shown • Facilitator-controlled closure',
    icon: Compass,
  },
];

export const PhasedRolloutTimeline: React.FC<PhasedRolloutTimelineProps> = ({
  activePhase,
  onSelectPhase,
  stats,
}) => {
  return (
    <section aria-label="ASIP Phased Rollout Timeline" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-widest text-emerald-700 dark:text-emerald-300 font-semibold">
            ASIP Phased Rollout Architecture
          </span>
          <h2 className="text-lg sm:text-xl font-bold font-display">
            Safety-First Progression from Broadcast to Guided Mentorship
          </h2>
        </div>
        <span className="text-[11px] font-mono px-2.5 py-1 rounded-full surface-inset text-emerald-800 dark:text-emerald-200 self-start sm:self-auto">
          Phase 1 Default • Zero Unmoderated Contact
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {PHASES.map((phase) => {
          const Icon = phase.icon;
          const isActive = activePhase === phase.id;
          const badgeText =
            phase.id === 'phase1'
              ? `${stats.publishedDigests} Published`
              : phase.id === 'phase2'
              ? `${stats.pendingRequests} Pending • ${stats.deliveredGuidance} Delivered`
              : `${stats.approvedResources} Approved Guides`;

          return (
            <button
              key={phase.id}
              type="button"
              onClick={() => onSelectPhase(phase.id)}
              className={`relative text-left p-5 rounded-2xl border transition-all cursor-pointer group ${
                isActive
                  ? 'surface-panel border-emerald-500/60 shadow-lg ring-1 ring-emerald-500/30'
                  : 'surface-panel opacity-85 hover:opacity-100 hover:border-emerald-500/35'
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="asip-phase-pill"
                  className="absolute inset-x-4 top-0 h-0.5 rounded-full bg-gradient-to-r from-emerald-500 via-teal-400 to-amber-400"
                />
              )}

              <div className="flex items-center justify-between gap-2 mb-3">
                <span
                  className={`inline-flex items-center gap-1.5 text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full ${
                    isActive
                      ? 'bg-emerald-600 text-white dark:bg-emerald-400 dark:text-[#041d15]'
                      : 'surface-inset text-[var(--text-secondary)]'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  {phase.step}
                </span>
                <span className="text-[11px] font-mono text-[var(--text-muted)]">{badgeText}</span>
              </div>

              <h3 className="text-base font-bold font-display flex items-center justify-between gap-2">
                <span>{phase.title}</span>
                {isActive ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                ) : (
                  <ArrowRight className="w-4 h-4 text-[var(--text-muted)] group-hover:translate-x-0.5 transition-transform shrink-0" />
                )}
              </h3>

              <p className="text-xs text-[var(--text-secondary)] mt-1.5 leading-relaxed">{phase.subtitle}</p>

              <div className="mt-3 pt-2.5 border-t border-[var(--border-hairline)] text-[11px] font-mono text-emerald-700 dark:text-emerald-300">
                {phase.safeguardNote}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
