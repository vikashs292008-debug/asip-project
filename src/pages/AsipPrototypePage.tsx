import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  ShieldCheck,
  User,
  Users,
  UserCog,
  RotateCcw,
  Leaf,
  AlertCircle,
  Lock,
  ArrowLeft,
} from 'lucide-react';
import { ASIP_PERSONAS, asipStore } from '../services/asipStore';
import { AsipRole } from '../types/asip';
import {
  AsipPhaseId,
  PhasedRolloutTimeline,
} from '../components/asip/PhasedRolloutTimeline';
import { AsipDigestModule } from '../components/asip/AsipDigestModule';
import { AsipModerationModule } from '../components/asip/AsipModerationModule';
import { AsipResourcesFollowupModule } from '../components/asip/AsipResourcesFollowupModule';
import { Modal } from '../components/common/Modal';
import { ThemeToggle } from '../components/common/ThemeToggle';
import { useToast } from '../context/ToastContext';

export const AsipPrototypePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();

  const [, setTick] = useState(0);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const paramPhase = searchParams.get('phase') as AsipPhaseId | null;
  const activePhase: AsipPhaseId =
    paramPhase === 'phase2' || paramPhase === 'phase3' ? paramPhase : 'phase1';

  useEffect(() => asipStore.subscribe(() => setTick((t) => t + 1)), []);

  const state = asipStore.getState();
  const activeRole = state.activeRole;
  const currentPersona =
    activeRole === 'mentor'
      ? asipStore.getCurrentMentorPersona()
      : ASIP_PERSONAS[activeRole];

  const roleDigests = asipStore.getDigestsForRole(activeRole);
  const roleRequests = asipStore.getRequestsForRole(activeRole, state.activeMentorId);
  const roleResources = asipStore.getResourcesForRole(activeRole);
  const approvedResources = asipStore.getResourcesForRole('young_person');

  const selectPhase = (phase: AsipPhaseId) => {
    setSearchParams({ phase });
  };

  const switchRole = (role: AsipRole) => {
    asipStore.setActiveRole(role);
    const label =
      role === 'young_person'
        ? 'Young Person (HorizonLearner24)'
        : role === 'mentor'
        ? 'Alumni / Mentor (Rohan Deshmukh)'
        : 'Program Facilitator (Kavita Rao)';
    toast.info(`Switched ASIP Demo Role to ${label}`);
  };

  const handleConfirmReset = () => {
    asipStore.resetDemo();
    setShowResetConfirm(false);
    selectPhase('phase1');
    toast.celebrate('ASIP Demo reset to initial fictional seed data.');
  };

  return (
    <div className="min-h-screen app-canvas pb-20">
      {/* Top Prototype & Safeguarding Bar */}
      <div className="border-b border-[var(--border-hairline)] surface-panel border-x-0 border-t-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 dark:bg-emerald-400 text-white dark:text-[#041d15] flex items-center justify-center shrink-0 shadow-sm">
                <Leaf className="w-5 h-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-mono uppercase tracking-widest text-emerald-700 dark:text-emerald-300 font-bold">
                    DreamConnect • ASIP Task 3 Prototype
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                    SIMULATED ENVIRONMENT
                  </span>
                </div>
                <h1 className="text-xl sm:text-2xl font-extrabold font-display">
                  Dream a Dream • Safeguarded Alumni &amp; Mentor Network
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <ThemeToggle />
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl surface-inset text-xs font-medium hover:border-emerald-500/40"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Landing
              </Link>
              <button
                type="button"
                onClick={() => setShowResetConfirm(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl surface-inset hover:border-amber-500/50 text-xs font-semibold text-amber-700 dark:text-amber-300 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset Demo
              </button>
            </div>
          </div>

          {/* Mandatory Fictional & Safeguarding Notice */}
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-[var(--text-primary)]">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>
                <strong>Educational prototype. All people, opportunities, questions and responses are fictional.</strong>{' '}
                Isolated local simulation — zero real database writes, emails, or unmoderated contact.
              </span>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-700 dark:text-emerald-300 shrink-0">
              <Lock className="w-3 h-3" /> Shared-Device Safe
            </span>
          </div>

          {/* Three Working Role Demo Switch Buttons (No Password / OTP / Registration Required) */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="ASIP Role Demo Switcher">
              <button
                type="button"
                onClick={() => switchRole('young_person')}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeRole === 'young_person'
                    ? 'bg-emerald-600 text-white dark:bg-emerald-400 dark:text-[#041d15] shadow-sm'
                    : 'surface-inset hover:border-emerald-500/40'
                }`}
              >
                <User className="w-3.5 h-3.5" />
                <span>Continue as Young Person</span>
              </button>

              <button
                type="button"
                onClick={() => switchRole('mentor')}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeRole === 'mentor'
                    ? 'bg-emerald-600 text-white dark:bg-emerald-400 dark:text-[#041d15] shadow-sm'
                    : 'surface-inset hover:border-emerald-500/40'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Continue as Alumni / Mentor</span>
              </button>

              <button
                type="button"
                onClick={() => switchRole('facilitator')}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeRole === 'facilitator'
                    ? 'bg-emerald-600 text-white dark:bg-emerald-400 dark:text-[#041d15] shadow-sm'
                    : 'surface-inset hover:border-emerald-500/40'
                }`}
              >
                <UserCog className="w-3.5 h-3.5" />
                <span>Continue as Facilitator</span>
              </button>
            </div>

            <div className="px-3.5 py-2 rounded-xl surface-inset text-xs flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
              <div>
                <span className="font-bold">{currentPersona.fictionalName}</span>
                <span className="text-[var(--text-muted)] font-mono ml-2">({currentPersona.fictionalAlias})</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main ASIP Phased Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
        <PhasedRolloutTimeline
          activePhase={activePhase}
          onSelectPhase={selectPhase}
          stats={{
            publishedDigests: state.digests.filter((d) => d.status === 'published').length,
            draftDigests: state.digests.filter((d) => d.status === 'draft').length,
            pendingRequests: state.helpRequests.filter(
              (r) => r.status === 'pending_review' || r.status === 'changes_requested'
            ).length,
            deliveredGuidance: state.helpRequests.filter((r) =>
              ['guidance_delivered', 'follow_up', 'resolved'].includes(r.status)
            ).length,
            approvedResources: approvedResources.length,
          }}
        />

        {activePhase === 'phase1' && (
          <AsipDigestModule
            role={activeRole}
            digests={roleDigests}
            savedOpportunityIds={state.savedOpportunityIds}
            bookmarkedDigestOpportunityIds={state.bookmarkedDigestOpportunityIds}
            readDigestIds={state.readDigestIds}
            preferredCategories={state.participationPrefs.preferredCategories}
            receiveMonthlyDigest={state.participationPrefs.receiveMonthlyDigest}
            voluntaryPaused={state.participationPrefs.voluntaryPaused}
          />
        )}

        {activePhase === 'phase2' && (
          <AsipModerationModule
            role={activeRole}
            activeMentorId={state.activeMentorId}
            requests={roleRequests}
            approvedResources={approvedResources}
            auditLogs={state.auditLogs}
          />
        )}

        {activePhase === 'phase3' && (
          <AsipResourcesFollowupModule
            role={activeRole}
            resources={roleResources}
            bookmarkedResourceIds={state.bookmarkedResourceIds}
            requests={roleRequests}
          />
        )}
      </div>

      {/* Reset Demo Confirmation Modal */}
      {showResetConfirm && (
        <Modal
          isOpen={showResetConfirm}
          onClose={() => setShowResetConfirm(false)}
          title="Reset ASIP Fictional Demo?"
        >
          <div className="space-y-4 text-xs">
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30">
              <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <p className="text-[var(--text-secondary)] leading-relaxed">
                This restores all Monthly Digests, Help Requests, Moderation Reviews, Trusted Resources, and Follow-Up check-ins back to the initial fictional seed data. Useful for resetting shared evaluation devices.
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="px-3.5 py-2 rounded-xl surface-inset font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="px-4 py-2 rounded-xl bg-amber-500 text-[#041d15] font-bold cursor-pointer"
              >
                Confirm Reset Demo
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
