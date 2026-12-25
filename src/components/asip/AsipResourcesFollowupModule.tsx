import React, { useState, useMemo } from 'react';
import {
  BookMarked,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  XCircle,
  Archive,
  Plus,
  Search,
  Calendar,
  Link2,
  RotateCcw,
  Lock,
  Sparkles,
} from 'lucide-react';
import {
  ASIP_RESOURCE_CATEGORIES,
  AsipHelpRequest,
  AsipResourceCategory,
  AsipRole,
  AsipTrustedResource,
} from '../../types/asip';
import { asipStore, FOLLOW_UP_OUTCOMES, matchesResource } from '../../services/asipStore';
import { useToast } from '../../context/ToastContext';
import { Modal } from '../common/Modal';

interface AsipResourcesFollowupModuleProps {
  role: AsipRole;
  resources: AsipTrustedResource[];
  bookmarkedResourceIds: string[];
  requests: AsipHelpRequest[];
}

export const AsipResourcesFollowupModule: React.FC<AsipResourcesFollowupModuleProps> = ({
  role,
  resources,
  bookmarkedResourceIds,
  requests,
}) => {
  const toast = useToast();
  const isFac = role === 'facilitator';
  const isYp = role === 'young_person';

  const [selectedCat, setSelectedCat] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [showResourceForm, setShowResourceForm] = useState(false);

  const [resTitle, setResTitle] = useState('');
  const [resCategory, setResCategory] = useState<AsipResourceCategory>('Career guidance');
  const [resSource, setResSource] = useState('');
  const [resDesc, setResDesc] = useState('');

  const [editingRes, setEditingRes] = useState<AsipTrustedResource | null>(null);
  const [attachModalRes, setAttachModalRes] = useState<AsipTrustedResource | null>(null);
  const [selectedReqToAttach, setSelectedReqToAttach] = useState('');

  // Follow-up state per request
  const [progressNoteDraft, setProgressNoteDraft] = useState<Record<string, string>>({});
  const [nextDateDraft, setNextDateDraft] = useState<Record<string, string>>({});
  const [closureNoteDraft, setClosureNoteDraft] = useState<Record<string, string>>({});

  const visibleResources = useMemo(
    () =>
      resources.filter((r) => {
        if (!isFac && r.approvalStatus !== 'approved') return false;
        if (selectedCat !== 'All' && r.category !== selectedCat) return false;
        return matchesResource(r, search);
      }),
    [resources, isFac, selectedCat, search]
  );

  const followUpRequests = useMemo(
    () =>
      requests.filter((r) =>
        ['guidance_delivered', 'follow_up', 'resolved', 'reopened'].includes(r.status)
      ),
    [requests]
  );

  const handleAddOrSuggestResource = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resTitle.trim() || !resDesc.trim()) return;
    asipStore.addOrSuggestResource({
      title: resTitle,
      description: resDesc,
      category: resCategory,
      fictionalSource: resSource || (isFac ? 'DreamConnect Curated Desk (Fictional)' : 'Community Suggestion (Fictional)'),
      suggestedByRole: role,
    });
    setResTitle('');
    setResSource('');
    setResDesc('');
    setShowResourceForm(false);
    toast.celebrate(
      isFac
        ? 'Trusted resource added and approved immediately!'
        : 'Resource suggested! It stays hidden from young people until Facilitator approves.'
    );
  };

  return (
    <div className="space-y-8">
      {/* Section A: Trusted Resource Library */}
      <section className="space-y-5">
        <div className="surface-panel rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-emerald-600 text-white dark:bg-emerald-400 dark:text-[#041d15]">
                PHASE 3 • TRUSTED RESOURCES &amp; FOLLOW-UP
              </span>
              <span className="text-xs font-mono text-[var(--text-muted)]">
                Only Facilitator-approved guides are visible to Young People
              </span>
            </div>
            <h2 className="text-xl font-bold font-display">
              Trusted resources and mentoring follow-up
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setShowResourceForm((s) => !s)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white dark:bg-emerald-400 dark:text-[#041d15] text-xs font-bold cursor-pointer self-start lg:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isFac ? 'Add Approved Resource' : 'Suggest a Resource'}</span>
          </button>
        </div>

        <p className="text-sm text-[var(--text-secondary)]">
          Simulated library. Read the advice here without starting a chat. Learners and mentors can
          suggest resources. Facilitators review, publish or archive them. Dream a Dream must control
          real requests and personal data. Use fictional examples only.
        </p>

        {showResourceForm && (
          <form onSubmit={handleAddOrSuggestResource} className="surface-panel rounded-2xl p-5 space-y-3 border-emerald-500/40 text-xs">
            <h3 className="text-sm font-bold font-display">
              {isFac ? 'Publish Facilitator-Approved Resource' : 'Suggest a Trusted Resource (Enters Facilitator Review Queue)'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-mono text-[11px] mb-1">RESOURCE TITLE *</label>
                <input
                  type="text"
                  required
                  value={resTitle}
                  onChange={(e) => setResTitle(e.target.value)}
                  placeholder="e.g. Accessible React Patterns Guide"
                  className="w-full px-3 py-2 rounded-xl surface-inset"
                />
              </div>
              <div>
                <label className="block font-mono text-[11px] mb-1">CATEGORY *</label>
                <select
                  value={resCategory}
                  onChange={(e) => setResCategory(e.target.value as AsipResourceCategory)}
                  className="w-full px-3 py-2 rounded-xl surface-inset"
                >
                  {ASIP_RESOURCE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-mono text-[11px] mb-1">FICTIONAL SOURCE *</label>
                <input
                  type="text"
                  required
                  value={resSource}
                  onChange={(e) => setResSource(e.target.value)}
                  placeholder="e.g. GreenCanopy Education (Fictional)"
                  className="w-full px-3 py-2 rounded-xl surface-inset"
                />
              </div>
            </div>
            <div>
              <label className="block font-mono text-[11px] mb-1">DESCRIPTION *</label>
              <textarea
                rows={2}
                required
                value={resDesc}
                onChange={(e) => setResDesc(e.target.value)}
                placeholder="Explain how this resource helps learners safely..."
                className="w-full px-3 py-2 rounded-xl surface-inset"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowResourceForm(false)} className="px-3 py-1.5 rounded-lg surface-inset cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-4 py-1.5 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer">
                {isFac ? 'Save & Approve' : 'Submit Suggestion for Review'}
              </button>
            </div>
          </form>
        )}

        {/* Filter & Search */}
        <div className="surface-panel rounded-2xl p-4 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search trusted resources"
            placeholder="Try interview, résumé or scholarships"
              className="w-full pl-9 pr-3 py-2 rounded-xl surface-inset text-xs focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {['All', ...ASIP_RESOURCE_CATEGORIES].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCat(cat)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-mono border cursor-pointer ${
                  selectedCat === cat
                    ? 'bg-emerald-600 text-white border-emerald-600 dark:bg-emerald-400 dark:text-[#041d15] dark:border-emerald-400 font-bold'
                    : 'surface-inset text-[var(--text-secondary)]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {visibleResources.length === 0 && (
          <p role="status">No matching resources. Try a shorter search or select All.</p>
        )}
        {/* Resource Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleResources.map((res) => {
            const bookmarked = bookmarkedResourceIds.includes(res.id);
            return (
              <div
                key={res.id}
                className={`surface-panel rounded-2xl p-4 flex flex-col justify-between gap-3 ${
                  res.approvalStatus === 'pending_review' ? 'border-amber-500/45' : ''
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 font-semibold">
                      {res.category}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full uppercase ${
                        res.approvalStatus === 'approved'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : res.approvalStatus === 'pending_review'
                          ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          : 'surface-inset text-[var(--text-muted)]'
                      }`}
                    >
                      {res.approvalStatus.replace('_', ' ')}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold leading-snug">{res.title}</h3>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{res.description}</p>

                  <div className="pt-1 text-[11px] font-mono text-[var(--text-muted)] space-y-0.5">
                    <div>Source: {res.fictionalSource}</div>
                    <div>
                      Reviewed: {res.reviewDate}
                      {res.approvedByFacilitator ? ` • By ${res.approvedByFacilitator}` : ''}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2">
                  {!isFac ? (
                    <button
                      type="button"
                      onClick={() => {
                        asipStore.toggleBookmarkResource(res.id);
                        toast.info(bookmarked ? 'Removed bookmark.' : 'Resource bookmarked!');
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                        bookmarked
                          ? 'bg-amber-400/20 text-amber-700 dark:text-amber-300 border border-amber-400/40'
                          : 'surface-inset'
                      }`}
                    >
                      {bookmarked ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
                      <span>{bookmarked ? 'Bookmarked' : 'Bookmark'}</span>
                    </button>
                  ) : (
                    <div className="flex flex-wrap items-center gap-1.5 w-full">
                      {res.approvalStatus !== 'approved' && (
                        <button
                          type="button"
                          onClick={() => {
                            asipStore.moderateResource(res.id, 'approved');
                            toast.celebrate(`Approved "${res.title}" — now visible to Young People!`);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" /> Approve
                        </button>
                      )}
                      {res.approvalStatus === 'pending_review' && (
                        <button
                          type="button"
                          onClick={() => {
                            asipStore.moderateResource(res.id, 'rejected');
                            toast.info('Resource rejected.');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-600 dark:text-rose-300 text-[11px] font-semibold cursor-pointer"
                        >
                          <XCircle className="w-3 h-3" /> Reject
                        </button>
                      )}
                      {res.approvalStatus === 'approved' && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setAttachModalRes(res);
                              setSelectedReqToAttach(requests[0]?.id || '');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg surface-inset text-[11px] font-mono cursor-pointer"
                          >
                            <Link2 className="w-3 h-3 text-emerald-500" /> Attach to Request
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              asipStore.moderateResource(res.id, 'archived');
                              toast.info('Resource archived.');
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg surface-inset text-[11px] cursor-pointer"
                          >
                            <Archive className="w-3 h-3" /> Archive
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => setEditingRes(res)}
                        className="ml-auto text-[11px] font-mono text-emerald-700 dark:text-emerald-300 hover:underline cursor-pointer"
                      >
                        Update
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section B: Connected Follow-Up & Closure System */}
      <section className="space-y-4 pt-4 border-t border-[var(--border-hairline)]">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-wider text-emerald-700 dark:text-emerald-300 font-semibold">
            Connected Help-Request Follow-Up
          </span>
          <h3 className="text-lg font-bold font-display">
            Progress Check-Ins, Assigned Resources &amp; Facilitator-Controlled Closure
          </h3>
        </div>

        {followUpRequests.length === 0 ? (
          <div className="surface-panel rounded-2xl p-6 text-xs text-[var(--text-muted)]">
            No delivered guidance requests in follow-up yet. Approve a mentor response in Phase 2 to track longitudinal progress here.
          </div>
        ) : (
          <div className="space-y-4">
            {followUpRequests.map((req) => (
              <div key={req.id} className="surface-panel rounded-2xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold uppercase">
                        {req.status.replace('_', ' ')}
                      </span>
                      {req.followUpDate && (
                        <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
                          <Calendar className="w-3.5 h-3.5 text-amber-500" />
                          Next Follow-Up: <strong>{req.followUpDate}</strong>
                        </span>
                      )}
                    </div>
                    <h4 className="text-sm font-bold mt-1">{req.title}</h4>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {isFac && req.status !== 'resolved' && (
                      <button
                        type="button"
                        onClick={() => {
                          asipStore.closeRequest(req.id, closureNoteDraft[req.id]);
                          toast.celebrate('Help request resolved and closed cleanly!');
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                      >
                        <Lock className="w-3 h-3" /> Close Resolved Request
                      </button>
                    )}

                    {(isFac || isYp) && req.status === 'resolved' && (
                      <button
                        type="button"
                        onClick={() => {
                          asipStore.reopenRequest(req.id, 'Unresolved follow-up check-in needed.');
                          toast.info('Request reopened for additional follow-up.');
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl surface-inset text-xs font-semibold cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" /> Reopen Unresolved
                      </button>
                    )}
                  </div>
                </div>

                {/* Linked Resources */}
                {req.attachedResourceIds.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {req.attachedResourceIds.map((rid) => {
                      const r = resources.find((item) => item.id === rid);
                      if (!r) return null;
                      return (
                        <span
                          key={rid}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full surface-inset text-[11px] font-mono text-emerald-700 dark:text-emerald-300"
                        >
                          <Sparkles className="w-3 h-3" /> {r.title}
                        </span>
                      );
                    })}
                  </div>
                )}

                {/* Progress Timeline Entries */}
                <div className="space-y-2">
                  {req.progressUpdates.map((p) => (
                    <div key={p.id} className="p-3 rounded-xl surface-inset text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <div>
                        <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300 uppercase text-[10px]">
                          {p.authorRole.replace('_', ' ')}:
                        </span>{' '}
                        <span>{p.note}</span>
                      </div>
                      <span className="text-[10px] font-mono text-[var(--text-muted)] shrink-0">
                        {p.createdAt.slice(0, 10)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Record Follow-Up Check-in */}
                {(isFac || isYp) && req.status !== 'resolved' && (
                  <div className="flex flex-col sm:flex-row gap-2 text-xs pt-2 border-t border-[var(--border-hairline)]">
                    <label className="flex flex-1 min-w-0 flex-col gap-1">
                      Simulated outcome or next step · No personal details
                      <select
                        className="min-w-0 px-3 py-2 rounded-xl surface-inset"
                        value={progressNoteDraft[req.id] || ''}
                        onChange={(event) => {
                          const value = event.currentTarget.value;
                          setProgressNoteDraft(prev => ({ ...prev, [req.id]: value }));
                        }}
                      >
                        <option value="">Choose an outcome</option>
                        {FOLLOW_UP_OUTCOMES.map(option => (
                          <option key={option} value={option}>{option}</option>
                        ))}
                      </select>
                    </label>
                    {isFac && (
                      <input
                        type="date"
                        aria-label="Next follow-up date"
                        value={nextDateDraft[req.id] || req.followUpDate || ''}
                        onChange={(e) =>
                          setNextDateDraft((prev) => ({ ...prev, [req.id]: e.target.value }))
                        }
                        className="px-3 py-2 rounded-xl surface-inset"
                      />
                    )}
                    <button
                      type="button"
                      disabled={!progressNoteDraft[req.id]}
                      onClick={() => {
                        const recorded = asipStore.recordSampleOutcome(
                          req.id, progressNoteDraft[req.id], nextDateDraft[req.id]
                        );
                        if (!recorded) {
                          toast.error('Choose an outcome for an open follow-up.');
                          return;
                        }
                        setProgressNoteDraft((prev) => ({ ...prev, [req.id]: '' }));
                        toast.success('Follow-up progress saved.');
                      }}
                      className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-semibold cursor-pointer"
                    >
                      <BookMarked className="w-3.5 h-3.5" /> Record Progress
                    </button>
                  </div>
                )}

                {isFac && req.status !== 'resolved' && (
                  <input
                    type="text"
                    value={closureNoteDraft[req.id] || ''}
                    onChange={(e) =>
                      setClosureNoteDraft((prev) => ({ ...prev, [req.id]: e.target.value }))
                    }
                    placeholder="Optional Facilitator resolution note before clicking Close Resolved Request..."
                    className="w-full px-3 py-1.5 rounded-xl surface-inset text-xs"
                  />
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Update Resource Modal */}
      {editingRes && (
        <Modal isOpen={Boolean(editingRes)} onClose={() => setEditingRes(null)} title="Update Trusted Resource">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              asipStore.updateResource(editingRes.id, {
                title: editingRes.title,
                description: editingRes.description,
                category: editingRes.category,
                fictionalSource: editingRes.fictionalSource,
              });
              setEditingRes(null);
              toast.success('Resource updated.');
            }}
            className="space-y-3 text-xs"
          >
            <div>
              <label className="block font-mono text-[11px] mb-1">Title</label>
              <input
                type="text"
                required
                value={editingRes.title}
                onChange={(e) => setEditingRes({ ...editingRes, title: e.target.value })}
                className="w-full px-3 py-2 rounded-xl surface-inset"
              />
            </div>
            <div>
              <label className="block font-mono text-[11px] mb-1">Description</label>
              <textarea
                rows={3}
                required
                value={editingRes.description}
                onChange={(e) => setEditingRes({ ...editingRes, description: e.target.value })}
                className="w-full px-3 py-2 rounded-xl surface-inset"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingRes(null)} className="px-3 py-1.5 rounded-lg surface-inset cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-4 py-1.5 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer">
                Save Update
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Attach Resource to Help Request Modal */}
      {attachModalRes && (
        <Modal
          isOpen={Boolean(attachModalRes)}
          onClose={() => setAttachModalRes(null)}
          title={`Attach "${attachModalRes.title}" to Help Request`}
        >
          <div className="space-y-3 text-xs">
            <select
              value={selectedReqToAttach}
              onChange={(e) => setSelectedReqToAttach(e.target.value)}
              className="w-full px-3 py-2 rounded-xl surface-inset"
            >
              {requests.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title} ({r.status.replace('_', ' ')})
                </option>
              ))}
            </select>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setAttachModalRes(null)} className="px-3 py-1.5 rounded-lg surface-inset cursor-pointer">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!selectedReqToAttach) return;
                  asipStore.attachResourceToRequest(selectedReqToAttach, attachModalRes.id);
                  setAttachModalRes(null);
                  toast.celebrate('Approved resource linked directly to help request!');
                }}
                className="px-4 py-1.5 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer"
              >
                Attach Resource
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
