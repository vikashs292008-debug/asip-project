import React, { useState, useMemo } from 'react';
import {
  ShieldCheck,
  Lock,
  Send,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Edit3,
  Trash2,
  UserCheck,
  Flag,
  Clock,
  EyeOff,
  History,
  ThumbsUp,
  ThumbsDown,
  MessageSquarePlus,
  Sparkles,
} from 'lucide-react';
import {
  ASIP_HELP_CATEGORIES,
  AsipHelpCategory,
  AsipHelpRequest,
  AsipRequestStatus,
  AsipRole,
  AsipTrustedResource,
} from '../../types/asip';
import {
  ASIP_PERSONAS,
  ASIP_VERIFIED_MENTORS,
  asipStore,
  detectSensitivePatterns,
} from '../../services/asipStore';
import { AsipAuditEntry } from '../../types/asip';
import { useToast } from '../../context/ToastContext';
import { Modal } from '../common/Modal';

interface AsipModerationModuleProps {
  role: AsipRole;
  activeMentorId: string;
  requests: AsipHelpRequest[];
  approvedResources: AsipTrustedResource[];
  auditLogs: AsipAuditEntry[];
}

const STATUS_META: Record<AsipRequestStatus, { label: string; tone: string }> = {
  pending_review: { label: 'Awaiting review · Not shared', tone: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30' },
  changes_requested: { label: 'Changes requested · Not shared', tone: 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30' },
  rejected: { label: 'Rejected · Not shared', tone: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30' },
  approved_assigned: { label: 'Approved · Assigned to one mentor', tone: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30' },
  mentor_responded: { label: 'Guidance Pending Facilitator Review', tone: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30' },
  guidance_delivered: { label: 'Approved Guidance Delivered', tone: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30' },
  follow_up: { label: 'Follow-Up Active', tone: 'bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/30' },
  resolved: { label: 'Resolved & Closed', tone: 'bg-emerald-600/20 text-emerald-800 dark:text-emerald-200 border-emerald-500/40' },
  reopened: { label: 'Reopened for Follow-Up', tone: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30' },
};

export const AsipModerationModule: React.FC<AsipModerationModuleProps> = ({
  role,
  activeMentorId,
  requests,
  approvedResources,
  auditLogs,
}) => {
  const toast = useToast();
  const isYp = role === 'young_person';
  const isMentor = role === 'mentor';
  const isFac = role === 'facilitator';

  // Young Person Submit Form
  const fictionalAlias = ASIP_PERSONAS.young_person.fictionalAlias;
  const [category, setCategory] = useState<AsipHelpCategory>('Career exploration');
  const [title, setTitle] = useState('');
  const [question, setQuestion] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [voluntaryConfirmed, setVoluntaryConfirmed] = useState(false);

  // Edit request needing changes
  const [editingReq, setEditingReq] = useState<AsipHelpRequest | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editQuestion, setEditQuestion] = useState('');

  // Facilitator Queue Tabs & Review State
  const [facTab, setFacTab] = useState<'pending' | 'responses' | 'all' | 'audit'>('pending');
  const [reviewingReq, setReviewingReq] = useState<AsipHelpRequest | null>(null);
  const [sanitizedDraft, setSanitizedDraft] = useState('');
  const [redactionNotes, setRedactionNotes] = useState('');
  const [assignedMentorId, setAssignedMentorId] = useState('');
  const [facilitatorDecisionNote, setFacilitatorDecisionNote] = useState('');

  // Facilitator Response Approval Modal
  const [reviewingRespReq, setReviewingRespReq] = useState<AsipHelpRequest | null>(null);
  const [editedApprovedResp, setEditedApprovedResp] = useState('');
  const [attachResIds, setAttachResIds] = useState<string[]>([]);
  const [followUpDate, setFollowUpDate] = useState(
    new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10)
  );
  const [respNote, setRespNote] = useState('');

  // Mentor Guidance Draft State (per request)
  const [mentorDrafts, setMentorDrafts] = useState<Record<string, string>>({});
  const [mentorSuggestedRes, setMentorSuggestedRes] = useState<Record<string, string[]>>({});

  // Learner Feedback / Support / Report Concern
  const [feedbackComment, setFeedbackComment] = useState<Record<string, string>>({});
  const [furtherSupportDraft, setFurtherSupportDraft] = useState<Record<string, string>>({});
  const [concernModalReq, setConcernModalReq] = useState<AsipHelpRequest | null>(null);
  const [concernReason, setConcernReason] = useState('');

  const sensitiveScan = useMemo(() => detectSensitivePatterns(question), [question]);

  const pendingQueue = useMemo(
    () => requests.filter((r) => r.status === 'pending_review' || r.status === 'changes_requested'),
    [requests]
  );
  const responseQueue = useMemo(
    () => requests.filter((r) => r.status === 'mentor_responded'),
    [requests]
  );

  const displayedRequests = useMemo(() => {
    if (!isFac) return requests;
    if (facTab === 'pending') return pendingQueue;
    if (facTab === 'responses') return responseQueue;
    if (facTab === 'all') return requests;
    return [];
  }, [isFac, facTab, requests, pendingQueue, responseQueue]);

  const handleSubmitQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    const res = asipStore.submitHelpRequest({
      fictionalAlias,
      category,
      title,
      question,
      consentAccepted,
      voluntaryConfirmed,
    });
    if (!res.ok) {
      toast.error(res.error || 'Could not submit request.');
      return;
    }
    setTitle('');
    setQuestion('');
    setConsentAccepted(false);
    setVoluntaryConfirmed(false);
    toast.celebrate('Request submitted to Facilitator safeguarding review! Mentors cannot see it yet.');
  };

  const openFacilitatorReview = (req: AsipHelpRequest) => {
    const scan = detectSensitivePatterns(req.sanitizedQuestion);
    setReviewingReq(req);
    setSanitizedDraft(scan.flags.length ? scan.redacted : req.sanitizedQuestion);
    setRedactionNotes(
      scan.flags.length
        ? `Auto-redacted: ${scan.flags.join(', ')}`
        : req.redactionNotes || 'Verified safe for mentor sharing.'
    );
    setAssignedMentorId('');
    setFacilitatorDecisionNote('');
  };

  const openResponseReview = (req: AsipHelpRequest) => {
    setReviewingRespReq(req);
    setEditedApprovedResp(req.mentorDraftResponse || '');
    setAttachResIds(req.suggestedResourceIds || []);
    setRespNote('');
  };

  return (
    <div className="space-y-6">
      {/* Mandatory Safeguarding Privacy Banner */}
      <div className="surface-panel rounded-2xl p-5 border-emerald-500/35 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-emerald-600 text-white dark:bg-emerald-400 dark:text-[#041d15]">
                PHASE 2 • MODERATED HELP REQUESTS
              </span>
              <span className="text-[11px] font-mono text-amber-600 dark:text-amber-300">
                Direct unmoderated messaging &amp; 1:1 booking disabled in ASIP demo
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              <strong>Safeguarding Notice:</strong> All help requests are reviewed and redacted by a Program Facilitator before any verified mentor sees them, and every mentor response is reviewed before delivery.
            </p>
          </div>
        </div>
      </div>

      {/* Mentor Isolation Tester (Allows evaluators to verify Mentor 1 vs Mentor 2 visibility) */}
      {isMentor && (
        <div className="surface-panel rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-sky-500/30">
          <div className="text-xs space-y-0.5">
            <div className="font-bold flex items-center gap-1.5">
              <EyeOff className="w-4 h-4 text-sky-500" />
              <span>Mentor Role Isolation View (Safeguarding Verification)</span>
            </div>
            <p className="text-[var(--text-secondary)]">
              You only see requests explicitly approved and assigned to your active mentor profile. Pending, rejected, and unassigned requests remain hidden.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {ASIP_VERIFIED_MENTORS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => asipStore.setActiveRole('mentor', m.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                  activeMentorId === m.id
                    ? 'bg-emerald-600 text-white dark:bg-emerald-400 dark:text-[#041d15]'
                    : 'surface-inset text-[var(--text-secondary)]'
                }`}
              >
                {m.fictionalAlias}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* YOUNG PERSON: Submit Help Request Form */}
      {isYp && (
        <form onSubmit={handleSubmitQuestion} className="surface-panel rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold font-display">Ask a Moderated Career Guidance Question</h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Simulation only. Use the sample below. No real mentor is contacted. A facilitator must approve sharing.
              </p>
            </div>
            <Lock className="w-4 h-4 text-emerald-500 shrink-0" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <button type="button" className="surface-inset rounded-xl px-3 py-2 font-semibold"
              onClick={() => {
                setCategory('Resume & portfolio feedback');
                setTitle('First CV project');
                setQuestion('How can I describe a class booking app in one CV bullet without work experience?');
                setConsentAccepted(false);
                setVoluntaryConfirmed(false);
              }}>
              Use simulated CV question
            </button>
            <div>
              <label className="block font-mono text-[11px] text-[var(--text-secondary)] mb-1">HELP CATEGORY *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as AsipHelpCategory)}
                className="w-full px-3 py-2 rounded-xl surface-inset focus:outline-none"
              >
                {ASIP_HELP_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="text-xs">
            <label className="block font-mono text-[11px] text-[var(--text-secondary)] mb-1">QUESTION SUMMARY TITLE *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Preparing for my first technical internship conversation"
              className="w-full px-3 py-2 rounded-xl surface-inset focus:outline-none"
            />
          </div>

          <div className="text-xs">
            <label className="block font-mono text-[11px] text-[var(--text-secondary)] mb-1">YOUR QUESTION (GENERAL &amp; NON-IDENTIFYING) *</label>
            <textarea
              rows={3}
              required
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Describe what guidance or resource would help your next step..."
              className="w-full px-3 py-2 rounded-xl surface-inset focus:outline-none"
            />
            {sensitiveScan.flags.length > 0 && (
              <div className="mt-2 p-2.5 rounded-xl bg-amber-500/12 border border-amber-500/35 text-amber-700 dark:text-amber-300 flex items-center gap-2 text-[11px]">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  Safeguarding check: {sensitiveScan.flags.join('; ')}. Please remove identifying details (or a Facilitator will redact them before sharing).
                </span>
              </div>
            )}
          </div>

          <div className="p-3.5 rounded-xl surface-inset space-y-2 text-xs">
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={consentAccepted}
                onChange={(e) => setConsentAccepted(e.target.checked)}
                className="mt-0.5 accent-emerald-600"
              />
              <span>
                <strong>Informed Consent:</strong> I understand a Program Facilitator will review and redact any identifying details before assigning this question to a verified fictional mentor.
              </span>
            </label>
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={voluntaryConfirmed}
                onChange={(e) => setVoluntaryConfirmed(e.target.checked)}
                className="mt-0.5 accent-emerald-600"
              />
              <span>
                <strong>Voluntary Participation:</strong> Participation is optional and I may edit or withdraw my request at any time.
              </span>
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white dark:bg-emerald-400 dark:hover:bg-emerald-300 dark:text-[#041d15] text-xs font-bold cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" /> Submit for Facilitator Review
            </button>
          </div>
        </form>
      )}

      {/* FACILITATOR QUEUE TABS */}
      {isFac && (
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'pending', label: `Pending Review (${pendingQueue.length})` },
            { id: 'responses', label: `Mentor Responses to Approve (${responseQueue.length})` },
            { id: 'all', label: `All Requests (${requests.length})` },
            { id: 'audit', label: `Simulated Audit Log (${auditLogs.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFacTab(tab.id as any)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                facTab === tab.id
                  ? 'bg-emerald-600 text-white dark:bg-emerald-400 dark:text-[#041d15]'
                  : 'surface-panel text-[var(--text-secondary)] hover:border-emerald-500/40'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* FACILITATOR AUDIT LOG VIEW */}
      {isFac && facTab === 'audit' ? (
        <div className="surface-panel rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold font-display flex items-center gap-2">
            <History className="w-4 h-4 text-emerald-500" />
            <span>Simulated Safeguarding &amp; Moderation Audit History</span>
          </h3>
          <div className="divide-y divide-[var(--border-hairline)]">
            {auditLogs.slice(0, 20).map((entry) => (
              <div key={entry.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                <div>
                  <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">{entry.action}</span>{' '}
                  <span className="text-[var(--text-muted)]">by {entry.actorAlias}</span>
                  <p className="text-[var(--text-secondary)] mt-0.5">{entry.details}</p>
                </div>
                <span className="text-[11px] font-mono text-[var(--text-muted)] shrink-0">
                  {new Date(entry.timestamp).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : displayedRequests.length === 0 ? (
        <div className="surface-panel rounded-2xl p-8 text-center text-xs text-[var(--text-muted)]">
          {isMentor
            ? `No approved requests are currently assigned to ${
                ASIP_VERIFIED_MENTORS.find((m) => m.id === activeMentorId)?.fictionalName
              }. Unapproved, rejected, and unassigned requests remain protected.`
            : 'No requests in this queue.'}
        </div>
      ) : (
        <div className="space-y-4">
          {displayedRequests.map((req) => {
            const meta = STATUS_META[req.status];
            const draftVal = mentorDrafts[req.id] ?? req.mentorDraftResponse ?? '';
            const selectedResIds = mentorSuggestedRes[req.id] ?? req.suggestedResourceIds ?? [];
            const hasDeliveredGuidance = Boolean(req.approvedResponse) && ['guidance_delivered', 'follow_up', 'resolved', 'reopened'].includes(req.status);

            return (
              <div key={req.id} className="surface-panel rounded-2xl p-5 space-y-4">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                      <span className={`px-2.5 py-0.5 rounded-full border font-semibold ${meta.tone}`}>
                        {meta.label}
                      </span>
                      <span className="px-2 py-0.5 rounded surface-inset">{req.category}</span>
                      <span className="text-[var(--text-muted)]">{!isMentor && <>Alias: {req.fictionalAlias}</>}</span>
                      {req.assignedMentorName && (
                        <span className="text-emerald-700 dark:text-emerald-300">
                          • Mentor: {req.assignedMentorName}
                        </span>
                      )}
                    </div>
                    <h4 className="text-base font-bold font-display">{req.title}</h4>
                  </div>

                  {/* Role-specific quick actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {isYp && req.status === 'changes_requested' && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingReq(req);
                          setEditTitle(req.title);
                          setEditQuestion(req.originalQuestion);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-500 text-[#041d15] text-xs font-bold cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Edit &amp; Resubmit
                      </button>
                    )}

                    {isYp && req.status !== 'resolved' && (
                      <button
                        type="button"
                        onClick={() => {
                          asipStore.withdrawHelpRequest(req.id);
                          toast.info('Your request was withdrawn and removed.');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl surface-inset text-xs text-rose-500 hover:border-rose-500/40 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Withdraw
                      </button>
                    )}

                    {isYp && (
                      <button
                        type="button"
                        onClick={() => setConcernModalReq(req)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl surface-inset text-xs text-[var(--text-muted)] hover:text-amber-500 cursor-pointer"
                      >
                        <Flag className="w-3.5 h-3.5" /> Report Concern
                      </button>
                    )}

                    {isFac && req.status === 'pending_review' && (
                      <button
                        type="button"
                        onClick={() => openFacilitatorReview(req)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white dark:bg-emerald-400 dark:text-[#041d15] text-xs font-bold cursor-pointer"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" /> Moderate &amp; Assign
                      </button>
                    )}

                    {isFac && req.status === 'mentor_responded' && (
                      <button
                        type="button"
                        onClick={() => openResponseReview(req)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white dark:bg-emerald-400 dark:text-[#041d15] text-xs font-bold cursor-pointer"
                      >
                        <UserCheck className="w-3.5 h-3.5" /> Review &amp; Deliver Response
                      </button>
                    )}
                  </div>
                </div>

                {/* Question Display (Redacted for Mentors, Original+Redacted comparison for Facilitator) */}
                <div className="p-3.5 rounded-xl surface-inset space-y-2 text-xs">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    {isMentor ? 'Facilitator-Approved Question Summary' : 'Submitted Question'}
                  </div>
                  <p className="text-[var(--text-primary)] leading-relaxed">
                    {isMentor ? req.sanitizedQuestion : req.originalQuestion}
                  </p>
                  {isFac && req.sanitizedQuestion !== req.originalQuestion && (
                    <div className="pt-2 border-t border-[var(--border-hairline)]">
                      <span className="font-mono text-[10px] text-emerald-700 dark:text-emerald-300 font-bold">
                        REDACTED VERSION SHARED WITH MENTOR:
                      </span>
                      <p className="text-[var(--text-secondary)] mt-0.5">{req.sanitizedQuestion}</p>
                    </div>
                  )}
                  {isFac && req.sensitiveFlagsDetected.length > 0 && (
                    <div className="text-[11px] font-mono text-amber-600 dark:text-amber-300 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>{req.sensitiveFlagsDetected.join('; ')}</span>
                    </div>
                  )}
                </div>

                {/* Facilitator Notes / Rejection Reason */}
                {!isMentor && req.facilitatorNote && (
                  <div className="text-xs px-3 py-2 rounded-xl surface-inset border-l-2 border-emerald-500">
                    <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">Facilitator Note: </span>
                    <span className="text-[var(--text-secondary)]">{req.facilitatorNote}</span>
                  </div>
                )}
                {req.status === 'rejected' && req.rejectionReason && (
                  <div className="text-xs px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300">
                    <strong>Private Moderation Explanation:</strong> {req.rejectionReason}
                  </div>
                )}

                {/* MENTOR RESPONSE EDITOR (when assigned to active mentor) */}
                {isMentor && (req.status === 'approved_assigned' || req.status === 'mentor_responded') && (
                  <div className="p-4 rounded-xl border border-emerald-500/30 surface-inset space-y-3 text-xs">
                    <div className="font-mono font-bold text-emerald-700 dark:text-emerald-300 flex items-center justify-between">
                      <span>
                        {req.status === 'mentor_responded'
                          ? 'Response Submitted (Awaiting Facilitator Approval)'
                          : 'Draft Guidance for Facilitator Safeguarding Review'}
                      </span>
                    </div>
                    <textarea
                      rows={3}
                      value={draftVal}
                      onChange={(e) => setMentorDrafts((prev) => ({ ...prev, [req.id]: e.target.value }))}
                      placeholder="Write supportive, practical career guidance without sharing private contact details..."
                      className="w-full px-3 py-2 rounded-xl surface-panel focus:outline-none"
                    />
                    <div className="space-y-1.5">
                      <span className="font-mono text-[11px] text-[var(--text-muted)] block">
                        Suggest Trusted Resources (Optional):
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {approvedResources.slice(0, 6).map((res) => {
                          const picked = selectedResIds.includes(res.id);
                          return (
                            <button
                              key={res.id}
                              type="button"
                              onClick={() =>
                                setMentorSuggestedRes((prev) => ({
                                  ...prev,
                                  [req.id]: picked
                                    ? selectedResIds.filter((id) => id !== res.id)
                                    : [...selectedResIds, res.id],
                                }))
                              }
                              className={`px-2.5 py-1 rounded-full text-[11px] font-mono border cursor-pointer ${
                                picked
                                  ? 'bg-emerald-600 text-white border-emerald-600'
                                  : 'surface-panel text-[var(--text-secondary)]'
                              }`}
                            >
                              {picked ? '✓ ' : '+ '}
                              {res.title.slice(0, 32)}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          const out = asipStore.submitMentorGuidance(req.id, activeMentorId, {
                            draftResponse: draftVal,
                            suggestedResourceIds: selectedResIds,
                          });
                          if (!out.ok) toast.error(out.error || 'Could not submit.');
                          else toast.celebrate('Guidance submitted to Facilitator for review! Young person will see it once approved.');
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" /> Submit for Facilitator Review
                      </button>
                    </div>
                  </div>
                )}

                {/* FACILITATOR PREVIEW OF MENTOR DRAFT */}
                {isFac && req.status === 'mentor_responded' && req.mentorDraftResponse && (
                  <div className="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-xs space-y-1">
                    <div className="font-mono font-bold text-indigo-700 dark:text-indigo-300">
                      Mentor Draft Awaiting Your Review:
                    </div>
                    <p className="text-[var(--text-primary)]">{req.mentorDraftResponse}</p>
                  </div>
                )}

                {/* DELIVERED APPROVED GUIDANCE (Visible once Facilitator approves!) */}
                {hasDeliveredGuidance && (
                  <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" /> Facilitator-Approved Mentor Guidance
                      </span>
                      {req.followUpDate && (
                        <span className="text-[11px] font-mono text-[var(--text-muted)] flex items-center gap-1">
                          <Clock className="w-3 h-3" /> Follow-up: {req.followUpDate}
                        </span>
                      )}
                    </div>
                    <p className="text-[var(--text-primary)] leading-relaxed">{req.approvedResponse}</p>

                    {req.attachedResourceIds.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {req.attachedResourceIds.map((rid) => {
                          const r = approvedResources.find((item) => item.id === rid);
                          if (!r) return null;
                          return (
                            <span
                              key={rid}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full surface-panel text-[11px] font-mono text-emerald-700 dark:text-emerald-300"
                            >
                              <Sparkles className="w-3 h-3" /> {r.title}
                            </span>
                          );
                        })}
                      </div>
                    )}

                    {/* Young Person Feedback & Additional Support */}
                    {isYp && (
                      <div className="pt-3 border-t border-emerald-500/20 space-y-2.5">
                        {req.feedback ? (
                          <div className="text-[11px] font-mono text-emerald-700 dark:text-emerald-300">
                            Feedback submitted: {req.feedback.helpful ? 'Helpful 👍' : 'Needs More Clarity 👎'}
                            {req.feedback.comment ? ` — "${req.feedback.comment}"` : ''}
                          </div>
                        ) : (
                          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                            <input
                              type="text"
                              value={feedbackComment[req.id] || ''}
                              onChange={(e) =>
                                setFeedbackComment((prev) => ({ ...prev, [req.id]: e.target.value }))
                              }
                              placeholder="Optional feedback on whether this guidance helped..."
                              className="flex-1 px-3 py-1.5 rounded-lg surface-panel text-xs focus:outline-none"
                            />
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  asipStore.submitRequestFeedback(req.id, true, feedbackComment[req.id] || '');
                                  toast.celebrate('Thank you! Feedback recorded.');
                                }}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                              >
                                <ThumbsUp className="w-3 h-3" /> Helpful
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  asipStore.submitRequestFeedback(req.id, false, feedbackComment[req.id] || '');
                                  toast.info('Feedback recorded for Facilitator follow-up.');
                                }}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg surface-panel text-xs font-semibold cursor-pointer"
                              >
                                <ThumbsDown className="w-3 h-3" /> Not Helpful
                              </button>
                            </div>
                          </div>
                        )}

                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={furtherSupportDraft[req.id] || ''}
                            onChange={(e) =>
                              setFurtherSupportDraft((prev) => ({ ...prev, [req.id]: e.target.value }))
                            }
                            placeholder="Need a follow-up question or extra resource?"
                            className="flex-1 px-3 py-1.5 rounded-lg surface-panel text-xs focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (!furtherSupportDraft[req.id]?.trim()) return;
                              asipStore.requestFurtherSupport(req.id, furtherSupportDraft[req.id]);
                              setFurtherSupportDraft((prev) => ({ ...prev, [req.id]: '' }));
                              toast.success('Follow-up support request sent to Facilitator.');
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg surface-inset hover:border-emerald-500/40 text-xs font-semibold cursor-pointer"
                          >
                            <MessageSquarePlus className="w-3.5 h-3.5 text-emerald-500" /> Request Follow-Up
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Animated Status Timeline */}
                <div className="pt-2 border-t border-[var(--border-hairline)]">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)] mb-2">
                    Safeguarding Status Timeline
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {req.timeline.map((step, i) => (
                      <div
                        key={step.id}
                        className="px-2.5 py-1.5 rounded-xl surface-inset text-[11px] flex items-center gap-1.5"
                        title={step.note}
                      >
                        <span className="w-4 h-4 rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-mono text-[10px] flex items-center justify-center font-bold">
                          {i + 1}
                        </span>
                        <span className="font-medium">{step.stage}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Facilitator Moderate & Redact Request Modal */}
      {isFac && reviewingReq && (
        <Modal
          isOpen={Boolean(reviewingReq)}
          onClose={() => setReviewingReq(null)}
          title={`Moderate Request: ${reviewingReq.title}`}
        >
          <div className="space-y-3 text-xs">
            <div className="p-3 rounded-xl surface-inset">
              <div className="font-mono text-[10px] text-[var(--text-muted)]">ORIGINAL SUBMISSION ({reviewingReq.fictionalAlias})</div>
              <p className="mt-1">{reviewingReq.originalQuestion}</p>
            </div>

            <div>
              <label className="block font-mono text-[11px] text-emerald-700 dark:text-emerald-300 mb-1">
                SAFE SUMMARY FOR MENTOR * · Remove names and contact details
              </label>
              <textarea
                rows={3}
                value={sanitizedDraft}
                onChange={(e) => setSanitizedDraft(e.target.value)}
                className="w-full px-3 py-2 rounded-xl surface-inset focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="block font-mono text-[11px] mb-1">ASSIGN VERIFIED MENTOR</label>
                <select
                  value={assignedMentorId}
                  onChange={(e) => setAssignedMentorId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl surface-inset"
                >
                  <option value="">Select one fictional mentor</option>
                  {ASIP_VERIFIED_MENTORS.map((m) => (
                    <option key={m.id} value={m.id}>{m.fictionalName}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-mono text-[11px] mb-1">REDACTION LOG NOTE</label>
                <input
                  type="text"
                  value={redactionNotes}
                  onChange={(e) => setRedactionNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl surface-inset"
                />
              </div>
            </div>

            <div>
              <label className="block font-mono text-[11px] mb-1">FACILITATOR NOTE / REASON (for Approve, Changes, or Reject)</label>
              <input
                type="text"
                value={facilitatorDecisionNote}
                onChange={(e) => setFacilitatorDecisionNote(e.target.value)}
                placeholder="Optional note or explanation..."
                className="w-full px-3 py-2 rounded-xl surface-inset"
              />
            </div>

            <p role="status">Not shared yet. Check consent and safeguarding. Only the selected simulated mentor will see the category and reviewed summary. Return or reject unclear requests.</p>
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  asipStore.facilitatorReviewRequest(reviewingReq.id, {
                    decision: 'reject',
                    note: facilitatorDecisionNote || 'Declined privately to safeguard scope.',
                  });
                  setReviewingReq(null);
                  toast.info('Request rejected privately (hidden from mentors).');
                }}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-300 font-semibold cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" /> Reject
              </button>
              <button
                type="button"
                onClick={() => {
                  asipStore.facilitatorReviewRequest(reviewingReq.id, {
                    decision: 'request_changes',
                    note: facilitatorDecisionNote || 'Please remove identifying text and resubmit.',
                  });
                  setReviewingReq(null);
                  toast.info('Requested modifications from young person.');
                }}
                className="px-3 py-2 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 font-semibold cursor-pointer"
              >
                Request Changes
              </button>
              <button
                type="button"
                onClick={() => {
                  const approved = asipStore.facilitatorReviewRequest(reviewingReq.id, {
                    decision: 'approve_assign',
                    sanitizedQuestion: sanitizedDraft,
                    redactionNotes,
                    assignedMentorId,
                    note: facilitatorDecisionNote,
                  });
                  if (!approved) {
                    toast.error('Check consent, select one mentor and enter a safe summary of at least 15 characters without contact or address details.');
                    return;
                  }
                  setReviewingReq(null);
                  toast.celebrate('Request redacted, approved & assigned to selected mentor!');
                }}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Approve &amp; Assign Mentor
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Facilitator Approve Mentor Response Modal */}
      {reviewingRespReq && (
        <Modal
          isOpen={Boolean(reviewingRespReq)}
          onClose={() => setReviewingRespReq(null)}
          title="Review & Deliver Mentor Guidance"
        >
          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-mono text-[11px] mb-1">APPROVED GUIDANCE FOR YOUNG PERSON *</label>
              <textarea
                rows={4}
                value={editedApprovedResp}
                onChange={(e) => setEditedApprovedResp(e.target.value)}
                className="w-full px-3 py-2 rounded-xl surface-inset focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-mono text-[11px] mb-1">FOLLOW-UP CHECK-IN DATE</label>
              <input
                type="date"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl surface-inset"
              />
            </div>

            <div>
              <label className="block font-mono text-[11px] mb-1">ATTACH APPROVED PHASE 3 RESOURCES</label>
              <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-1">
                {approvedResources.map((r) => {
                  const picked = attachResIds.includes(r.id);
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() =>
                        setAttachResIds((prev) =>
                          picked ? prev.filter((id) => id !== r.id) : [...prev, r.id]
                        )
                      }
                      className={`px-2.5 py-1 rounded-full text-[11px] font-mono border cursor-pointer ${
                        picked ? 'bg-emerald-600 text-white border-emerald-600' : 'surface-inset'
                      }`}
                    >
                      {picked ? '✓ ' : '+ '}
                      {r.title.slice(0, 34)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block font-mono text-[11px] mb-1">FACILITATOR NOTE (Optional)</label>
              <input
                type="text"
                value={respNote}
                onChange={(e) => setRespNote(e.target.value)}
                placeholder="Note for learner or revision note for mentor"
                className="w-full px-3 py-2 rounded-xl surface-inset"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  asipStore.facilitatorReviewResponse(reviewingRespReq.id, {
                    decision: 'return_to_mentor',
                    note: respNote || 'Please revise response to remove unverified references.',
                  });
                  setReviewingRespReq(null);
                  toast.info('Returned response to mentor for edits.');
                }}
                className="px-3 py-2 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 font-semibold cursor-pointer"
              >
                Return to Mentor
              </button>
              <button
                type="button"
                onClick={() => {
                  asipStore.facilitatorReviewResponse(reviewingRespReq.id, {
                    decision: 'approve_deliver',
                    editedResponse: editedApprovedResp,
                    attachedResourceIds: attachResIds,
                    followUpDate,
                    note: respNote,
                  });
                  setReviewingRespReq(null);
                  toast.celebrate('Approved guidance delivered safely to Young Person & Follow-Up scheduled!');
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer"
              >
                Approve &amp; Deliver Guidance
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Young Person Edit Request Modal */}
      {editingReq && (
        <Modal isOpen={Boolean(editingReq)} onClose={() => setEditingReq(null)} title="Edit & Resubmit Help Request">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              asipStore.editHelpRequest(editingReq.id, { title: editTitle, question: editQuestion });
              setEditingReq(null);
              toast.success('Updated and resubmitted to Facilitator review.');
            }}
            className="space-y-3 text-xs"
          >
            <div>
              <label className="block font-mono text-[11px] mb-1">Title</label>
              <input
                type="text"
                required
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl surface-inset"
              />
            </div>
            <div>
              <label className="block font-mono text-[11px] mb-1">Updated Question</label>
              <textarea
                rows={4}
                required
                value={editQuestion}
                onChange={(e) => setEditQuestion(e.target.value)}
                className="w-full px-3 py-2 rounded-xl surface-inset"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingReq(null)} className="px-3 py-1.5 rounded-lg surface-inset cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-4 py-1.5 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer">
                Resubmit for Review
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Report Safeguarding Concern Modal */}
      {concernModalReq && (
        <Modal
          isOpen={Boolean(concernModalReq)}
          onClose={() => setConcernModalReq(null)}
          title="Report Safeguarding Concern"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              asipStore.reportSafeguardingConcern(concernModalReq.id, concernReason);
              setConcernModalReq(null);
              setConcernReason('');
              toast.info('Concern logged privately with Program Facilitators.');
            }}
            className="space-y-3 text-xs"
          >
            <p className="text-[var(--text-secondary)]">
              Flag anything uncomfortable, confusing, or unsafe. Only Program Facilitators review this report.
            </p>
            <textarea
              rows={3}
              required
              value={concernReason}
              onChange={(e) => setConcernReason(e.target.value)}
              placeholder="Describe your concern..."
              className="w-full px-3 py-2 rounded-xl surface-inset"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setConcernModalReq(null)} className="px-3 py-1.5 rounded-lg surface-inset cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-4 py-1.5 rounded-lg bg-amber-500 text-[#041d15] font-bold cursor-pointer">
                Submit Concern
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
