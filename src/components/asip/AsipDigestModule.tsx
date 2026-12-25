import React, { useState, useMemo } from 'react';
import {
  BookOpen,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Eye,
  EyeOff,
  Archive,
  Plus,
  Send,
  Search,
  SlidersHorizontal,
  Sparkles,
  FileEdit,
  X,
} from 'lucide-react';
import {
  ASIP_DIGEST_CATEGORIES,
  AsipDigestCategory,
  AsipDigestEdition,
  AsipDigestOpportunity,
  AsipRole,
} from '../../types/asip';
import { asipStore } from '../../services/asipStore';
import { useToast } from '../../context/ToastContext';
import { Modal } from '../common/Modal';

interface AsipDigestModuleProps {
  role: AsipRole;
  digests: AsipDigestEdition[];
  savedOpportunityIds: string[];
  bookmarkedDigestOpportunityIds: string[];
  readDigestIds: string[];
  preferredCategories: AsipDigestCategory[];
  receiveMonthlyDigest: boolean;
  voluntaryPaused: boolean;
}

export const AsipDigestModule: React.FC<AsipDigestModuleProps> = ({
  role,
  digests,
  savedOpportunityIds,
  bookmarkedDigestOpportunityIds,
  readDigestIds,
  preferredCategories,
  receiveMonthlyDigest,
  voluntaryPaused,
}) => {
  const toast = useToast();
  const isFacilitator = role === 'facilitator';

  const [selectedDigestId, setSelectedDigestId] = useState<string>(digests[0]?.id || '');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [showArchive, setShowArchive] = useState(false);

  // Modals & Facilitator forms
  const [detailOpp, setDetailOpp] = useState<AsipDigestOpportunity | null>(null);
  const [previewDigest, setPreviewDigest] = useState<AsipDigestEdition | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newMonth, setNewMonth] = useState('January Edition');
  const [newSummary, setNewSummary] = useState('');

  const [editingDigest, setEditingDigest] = useState<AsipDigestEdition | null>(null);
  const [showAddOppModal, setShowAddOppModal] = useState(false);
  const [oppTitle, setOppTitle] = useState('');
  const [oppOrg, setOppOrg] = useState('');
  const [oppCategory, setOppCategory] = useState<AsipDigestCategory>('Scholarships');
  const [oppDeadline, setOppDeadline] = useState('February 20');
  const [oppMode, setOppMode] = useState<'Online' | 'Campus Hybrid' | 'Self-Paced'>('Online');
  const [oppSummary, setOppSummary] = useState('');
  const [oppGuidance, setOppGuidance] = useState('');

  const [showPrefs, setShowPrefs] = useState(false);

  const visibleEditions = useMemo(() => {
    if (isFacilitator) return digests;
    return digests.filter((d) => (showArchive ? true : d.status === 'published'));
  }, [digests, isFacilitator, showArchive]);

  const activeDigest =
    visibleEditions.find((d) => d.id === selectedDigestId) || visibleEditions[0] || digests[0];

  const filteredOpps = useMemo(() => {
    if (!activeDigest) return [];
    return activeDigest.opportunities.filter((o) => {
      if (selectedCategory !== 'All' && o.category !== selectedCategory) return false;
      if (
        search.trim() &&
        !o.title.toLowerCase().includes(search.toLowerCase()) &&
        !o.summary.toLowerCase().includes(search.toLowerCase()) &&
        !o.organization.toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [activeDigest, selectedCategory, search]);

  const handleCreateDigest = (publishNow: boolean) => {
    if (!newTitle.trim() || !newMonth.trim() || !newSummary.trim()) {
      toast.error('Enter digest title, month label, and summary.');
      return;
    }
    const created = asipStore.createDigest({
      title: newTitle,
      monthLabel: newMonth,
      summary: newSummary,
      publishImmediately: publishNow,
    });
    setSelectedDigestId(created.id);
    setShowCreateForm(false);
    setNewTitle('');
    setNewSummary('');
    toast.celebrate(
      publishNow
        ? 'Monthly Digest published in local simulation (no real emails sent).'
        : 'Monthly Digest saved as private draft (invisible to young people & mentors).'
    );
  };

  const handleAddOpportunity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDigest || !oppTitle.trim() || !oppSummary.trim()) return;
    asipStore.addDigestOpportunity(activeDigest.id, {
      title: oppTitle.trim(),
      organization: oppOrg.trim() || 'DreamConnect Simulated Partner',
      category: oppCategory,
      deadline: oppDeadline.trim() || 'Open',
      mode: oppMode,
      summary: oppSummary.trim(),
      guidanceNote: oppGuidance.trim() || 'Simulated opportunity for educational evaluation.',
      isVisible: true,
    });
    setShowAddOppModal(false);
    setOppTitle('');
    setOppOrg('');
    setOppSummary('');
    setOppGuidance('');
    toast.success(`Added simulated opportunity to ${activeDigest.monthLabel}.`);
  };

  return (
    <div className="space-y-6">
      {/* Phase 1 Header & Controls */}
      <div className="surface-panel rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-emerald-600 text-white dark:bg-emerald-400 dark:text-[#041d15]">
              PHASE 1 • MONTHLY DIGEST
            </span>
            <span className="text-xs font-mono text-[var(--text-muted)]">
              Simulated local publishing • No real emails dispatched
            </span>
          </div>
          <h2 className="text-xl font-bold font-display">
            Curated Monthly Opportunities, Workshops &amp; Alumni Reflections
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isFacilitator && (
            <>
              <button
                type="button"
                onClick={() => setShowArchive((s) => !s)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl surface-inset text-xs font-medium hover:border-emerald-500/40 cursor-pointer"
              >
                <Archive className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>{showArchive ? 'Hide Archived Editions' : 'Browse Archive'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowPrefs((s) => !s)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl surface-inset text-xs font-medium hover:border-emerald-500/40 cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-amber-500" />
                <span>Voluntary Preferences</span>
              </button>
            </>
          )}

          {isFacilitator && (
            <button
              type="button"
              onClick={() => setShowCreateForm((s) => !s)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white dark:bg-emerald-400 dark:hover:bg-emerald-300 dark:text-[#041d15] text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Monthly Digest</span>
            </button>
          )}
        </div>
      </div>

      {/* Young Person / Alumni Voluntary Participation Panel */}
      {!isFacilitator && showPrefs && (
        <div className="surface-panel rounded-2xl p-5 space-y-4 border-emerald-500/35">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold font-display">Voluntary Digest Participation Preferences</h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Participation is 100% voluntary. Choose which digest categories matter to you or pause anytime without penalty.
              </p>
            </div>
            <button type="button" onClick={() => setShowPrefs(false)} className="p-1 text-[var(--text-muted)] cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap gap-4 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={receiveMonthlyDigest}
                onChange={(e) => asipStore.updateParticipationPrefs({ receiveMonthlyDigest: e.target.checked })}
                className="accent-emerald-600"
              />
              <span>Show Monthly Digest editions in my workspace</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={voluntaryPaused}
                onChange={(e) => asipStore.updateParticipationPrefs({ voluntaryPaused: e.target.checked })}
                className="accent-amber-500"
              />
              <span>Pause new digest reminders temporarily</span>
            </label>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {ASIP_DIGEST_CATEGORIES.map((cat) => {
              const selected = preferredCategories.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => asipStore.togglePreferredCategory(cat)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-mono border cursor-pointer transition-colors ${
                    selected
                      ? 'bg-emerald-600 text-white border-emerald-600 dark:bg-emerald-400/20 dark:text-emerald-300 dark:border-emerald-400/40'
                      : 'surface-inset text-[var(--text-muted)]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Facilitator Create Monthly Digest Panel */}
      {isFacilitator && showCreateForm && (
        <div className="surface-panel rounded-2xl p-5 space-y-4 border-emerald-500/40">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold font-display">Create New Monthly Digest Edition</h3>
            <button type="button" onClick={() => setShowCreateForm(false)} className="p-1 text-[var(--text-muted)] cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-mono text-[11px] text-[var(--text-secondary)] mb-1">EDITION TITLE *</label>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. Spring Innovation & Scholarship Digest"
                className="w-full px-3 py-2 rounded-xl surface-inset focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-mono text-[11px] text-[var(--text-secondary)] mb-1">MONTH LABEL *</label>
              <input
                type="text"
                value={newMonth}
                onChange={(e) => setNewMonth(e.target.value)}
                placeholder="e.g. January Edition"
                className="w-full px-3 py-2 rounded-xl surface-inset focus:outline-none"
              />
            </div>
          </div>
          <div className="text-xs">
            <label className="block font-mono text-[11px] text-[var(--text-secondary)] mb-1">EDITION SUMMARY *</label>
            <textarea
              rows={2}
              value={newSummary}
              onChange={(e) => setNewSummary(e.target.value)}
              placeholder="Summarize themes, safeguarding notes, and learning goals for this month..."
              className="w-full px-3 py-2 rounded-xl surface-inset focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => handleCreateDigest(false)}
              className="px-4 py-2 rounded-xl surface-inset hover:border-amber-400/50 text-xs font-semibold cursor-pointer"
            >
              Save as Draft (Hidden from Students)
            </button>
            <button
              type="button"
              onClick={() => handleCreateDigest(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white dark:bg-emerald-400 dark:text-[#041d15] text-xs font-bold cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" /> Publish Simulated Edition
            </button>
          </div>
        </div>
      )}

      {/* Edition Selector Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 space-y-2.5">
          <div className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)] px-1">
            {isFacilitator ? 'All Editions (Drafts, Published & Archive)' : 'Available Monthly Editions'}
          </div>
          {visibleEditions.map((ed) => {
            const isSelected = activeDigest?.id === ed.id;
            const isRead = readDigestIds.includes(ed.id);
            return (
              <button
                key={ed.id}
                type="button"
                onClick={() => setSelectedDigestId(ed.id)}
                className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                  isSelected
                    ? 'surface-panel border-emerald-500/60 shadow-md ring-1 ring-emerald-500/25'
                    : 'surface-panel opacity-85 hover:opacity-100'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-[11px] font-mono font-bold text-emerald-700 dark:text-emerald-300">
                    {ed.monthLabel} • {ed.editionNumber}
                  </span>
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded-full uppercase ${
                      ed.status === 'published'
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : ed.status === 'draft'
                        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        : 'surface-inset text-[var(--text-muted)]'
                    }`}
                  >
                    {ed.status === 'draft' ? 'Private Draft' : ed.status}
                  </span>
                </div>
                <h3 className="text-sm font-bold leading-snug">{ed.title}</h3>
                <div className="mt-2 flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)]">
                  <span>{ed.opportunities.length} curated items</span>
                  {!isFacilitator && isRead && (
                    <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="w-3 h-3" /> Read
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Edition Content */}
        <div className="lg:col-span-8 space-y-4">
          {activeDigest && (
            <>
              <div className="surface-panel rounded-2xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-emerald-700 dark:text-emerald-300">
                      <span>{activeDigest.monthLabel}</span>
                      <span>•</span>
                      <span>Status: {activeDigest.status.toUpperCase()}</span>
                      <span>•</span>
                      <span>Curated by {activeDigest.publishedBy}</span>
                    </div>
                    <h3 className="text-lg font-bold font-display mt-1">{activeDigest.title}</h3>
                    <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                      {activeDigest.summary}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {!isFacilitator ? (
                      <button
                        type="button"
                        onClick={() => {
                          asipStore.markDigestRead(activeDigest.id);
                          toast.success(`Marked ${activeDigest.monthLabel} as read.`);
                        }}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                          readDigestIds.includes(activeDigest.id)
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                            : 'bg-emerald-600 text-white dark:bg-emerald-400 dark:text-[#041d15]'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{readDigestIds.includes(activeDigest.id) ? 'Marked Read' : 'Mark as Read'}</span>
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => setPreviewDigest(activeDigest)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl surface-inset text-xs font-medium cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" /> Preview
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingDigest(activeDigest)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl surface-inset text-xs font-medium cursor-pointer"
                        >
                          <FileEdit className="w-3.5 h-3.5" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowAddOppModal(true)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl surface-inset text-xs font-medium cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5 text-emerald-500" /> Add Item
                        </button>
                        {activeDigest.status === 'draft' && (
                          <button
                            type="button"
                            onClick={() => {
                              asipStore.publishDigest(activeDigest.id);
                              toast.celebrate(`Published "${activeDigest.title}" to Young People & Alumni!`);
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 text-white dark:bg-emerald-400 dark:text-[#041d15] text-xs font-bold cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5" /> Publish
                          </button>
                        )}
                        {activeDigest.status === 'published' && (
                          <button
                            type="button"
                            onClick={() => {
                              asipStore.archiveDigest(activeDigest.id);
                              toast.info(`Archived ${activeDigest.monthLabel}.`);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl surface-inset text-xs font-medium cursor-pointer"
                          >
                            <Archive className="w-3.5 h-3.5" /> Archive
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {/* Search & 8 Categories Filter */}
                <div className="space-y-3 pt-3 border-t border-[var(--border-hairline)]">
                  <div className="relative">
                    <Search className="w-4 h-4 absolute left-3 top-2.5 text-[var(--text-muted)]" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Filter digest items by keyword or fictional organization..."
                      className="w-full pl-9 pr-3 py-2 rounded-xl surface-inset text-xs focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {['All', ...ASIP_DIGEST_CATEGORIES].map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-mono border cursor-pointer transition-colors ${
                          selectedCategory === cat
                            ? 'bg-emerald-600 text-white border-emerald-600 dark:bg-emerald-400 dark:text-[#041d15] dark:border-emerald-400 font-bold'
                            : 'surface-inset text-[var(--text-secondary)] hover:border-emerald-500/40'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Opportunities List */}
              {filteredOpps.length === 0 ? (
                <div className="surface-panel rounded-2xl p-8 text-center text-xs text-[var(--text-muted)]">
                  No opportunities match this category filter yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {filteredOpps.map((opp) => {
                    const isSaved = savedOpportunityIds.includes(opp.id);
                    const isBookmarked = bookmarkedDigestOpportunityIds.includes(opp.id);
                    return (
                      <div
                        key={opp.id}
                        className={`surface-panel rounded-2xl p-4 flex flex-col justify-between gap-3 ${
                          !opp.isVisible ? 'opacity-60 border-amber-500/40' : ''
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-300">
                              {opp.category}
                            </span>
                            <span className="text-[10px] font-mono text-[var(--text-muted)]">
                              {activeDigest.visibleFields.showDeadlines ? opp.deadline : opp.mode}
                            </span>
                          </div>
                          <h4 className="text-sm font-bold leading-snug">{opp.title}</h4>
                          {activeDigest.visibleFields.showOrganization && (
                            <p className="text-[11px] font-mono text-[var(--text-secondary)]">
                              {opp.organization} • {opp.mode}
                            </p>
                          )}
                          <p className="text-xs text-[var(--text-secondary)] line-clamp-3 leading-relaxed">
                            {opp.summary}
                          </p>
                        </div>

                        <div className="pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setDetailOpp(opp)}
                            className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:underline cursor-pointer"
                          >
                            View Details →
                          </button>

                          <div className="flex items-center gap-1.5">
                            {isFacilitator ? (
                              <button
                                type="button"
                                onClick={() => asipStore.toggleOpportunityVisibility(activeDigest.id, opp.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg surface-inset text-[11px] font-mono cursor-pointer"
                              >
                                {opp.isVisible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3 text-amber-500" />}
                                <span>{opp.isVisible ? 'Visible' : 'Hidden'}</span>
                              </button>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    asipStore.toggleSaveOpportunity(opp.id);
                                    toast.info(isSaved ? 'Removed from saved opportunities.' : 'Opportunity saved!');
                                  }}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                                    isSaved
                                      ? 'bg-emerald-600 text-white dark:bg-emerald-400 dark:text-[#041d15]'
                                      : 'surface-inset hover:border-emerald-500/40'
                                  }`}
                                >
                                  <Sparkles className="w-3 h-3" />
                                  <span>{isSaved ? 'Saved' : 'Save'}</span>
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Bookmark ${opp.title}`}
                                  onClick={() => {
                                    asipStore.toggleBookmarkDigestOpportunity(opp.id);
                                    toast.info(isBookmarked ? 'Bookmark removed.' : 'Resource bookmarked!');
                                  }}
                                  className="p-1.5 rounded-lg surface-inset hover:border-amber-400/50 cursor-pointer"
                                >
                                  {isBookmarked ? (
                                    <BookmarkCheck className="w-3.5 h-3.5 text-amber-500" />
                                  ) : (
                                    <Bookmark className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                                  )}
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Opportunity Details Modal */}
      {detailOpp && (
        <Modal isOpen={Boolean(detailOpp)} onClose={() => setDetailOpp(null)} title={detailOpp.title}>
          <div className="space-y-3 text-xs">
            <div className="flex flex-wrap items-center gap-2 font-mono">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold">
                {detailOpp.category}
              </span>
              <span className="text-[var(--text-muted)]">{detailOpp.organization}</span>
              <span className="text-[var(--text-muted)]">• {detailOpp.deadline}</span>
            </div>
            <p className="text-[var(--text-secondary)] leading-relaxed">{detailOpp.summary}</p>
            <div className="p-3 rounded-xl surface-inset space-y-1">
              <div className="font-mono font-bold text-emerald-700 dark:text-emerald-300">Facilitator Guidance Note</div>
              <p className="text-[var(--text-secondary)]">{detailOpp.guidanceNote}</p>
            </div>
            <div className="p-2.5 rounded-lg border border-amber-500/25 bg-amber-500/10 text-[11px] font-mono">
              Educational prototype notice: This is a fictional simulated opportunity; no external application or email is submitted.
            </div>
          </div>
        </Modal>
      )}

      {/* Facilitator Preview Digest Modal */}
      {previewDigest && (
        <Modal isOpen={Boolean(previewDigest)} onClose={() => setPreviewDigest(null)} title={`Preview: ${previewDigest.title}`}>
          <div className="space-y-3 text-xs">
            <div className="p-3 rounded-xl surface-inset">
              <div className="font-bold">{previewDigest.monthLabel} ({previewDigest.status})</div>
              <p className="text-[var(--text-secondary)] mt-1">{previewDigest.summary}</p>
            </div>
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {previewDigest.opportunities
                .filter((o) => o.isVisible)
                .map((o) => (
                  <div key={o.id} className="p-3 rounded-xl surface-panel space-y-1">
                    <div className="font-mono text-[10px] text-emerald-600 dark:text-emerald-300">{o.category}</div>
                    <div className="font-bold">{o.title}</div>
                    {previewDigest.visibleFields.showOrganization && (
                      <div className="text-[var(--text-muted)]">{o.organization}</div>
                    )}
                  </div>
                ))}
            </div>
          </div>
        </Modal>
      )}

      {/* Facilitator Edit Digest Modal */}
      {editingDigest && (
        <Modal isOpen={Boolean(editingDigest)} onClose={() => setEditingDigest(null)} title="Edit Monthly Digest">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              asipStore.updateDigest(editingDigest.id, {
                title: editingDigest.title,
                monthLabel: editingDigest.monthLabel,
                summary: editingDigest.summary,
                visibleFields: editingDigest.visibleFields,
              });
              setEditingDigest(null);
              toast.success('Digest updated.');
            }}
            className="space-y-3 text-xs"
          >
            <div>
              <label className="block font-mono text-[11px] mb-1">Title</label>
              <input
                type="text"
                required
                value={editingDigest.title}
                onChange={(e) => setEditingDigest({ ...editingDigest, title: e.target.value })}
                className="w-full px-3 py-2 rounded-xl surface-inset"
              />
            </div>
            <div>
              <label className="block font-mono text-[11px] mb-1">Summary</label>
              <textarea
                rows={3}
                required
                value={editingDigest.summary}
                onChange={(e) => setEditingDigest({ ...editingDigest, summary: e.target.value })}
                className="w-full px-3 py-2 rounded-xl surface-inset"
              />
            </div>
            <div className="space-y-1.5 pt-1">
              <div className="font-mono text-[11px] text-[var(--text-muted)]">Visible Field Controls</div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingDigest.visibleFields.showOrganization}
                  onChange={(e) =>
                    setEditingDigest({
                      ...editingDigest,
                      visibleFields: { ...editingDigest.visibleFields, showOrganization: e.target.checked },
                    })
                  }
                />
                <span>Show Fictional Organization Names</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingDigest.visibleFields.showDeadlines}
                  onChange={(e) =>
                    setEditingDigest({
                      ...editingDigest,
                      visibleFields: { ...editingDigest.visibleFields, showDeadlines: e.target.checked },
                    })
                  }
                />
                <span>Show Deadlines</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingDigest.visibleFields.showAlumniStories}
                  onChange={(e) =>
                    setEditingDigest({
                      ...editingDigest,
                      visibleFields: { ...editingDigest.visibleFields, showAlumniStories: e.target.checked },
                    })
                  }
                />
                <span>Show Alumni Stories</span>
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingDigest(null)} className="px-3 py-1.5 rounded-lg surface-inset cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-4 py-1.5 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer">
                Save Changes
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Facilitator Add Simulated Opportunity Modal */}
      {showAddOppModal && activeDigest && (
        <Modal
          isOpen={showAddOppModal}
          onClose={() => setShowAddOppModal(false)}
          title={`Add Opportunity to ${activeDigest.monthLabel}`}
        >
          <form onSubmit={handleAddOpportunity} className="space-y-3 text-xs">
            <div>
              <label className="block font-mono text-[11px] mb-1">Opportunity Title *</label>
              <input
                type="text"
                required
                value={oppTitle}
                onChange={(e) => setOppTitle(e.target.value)}
                placeholder="e.g. Community Frontend Fellowship (Fictional)"
                className="w-full px-3 py-2 rounded-xl surface-inset"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-mono text-[11px] mb-1">Category *</label>
                <select
                  value={oppCategory}
                  onChange={(e) => setOppCategory(e.target.value as AsipDigestCategory)}
                  className="w-full px-3 py-2 rounded-xl surface-inset"
                >
                  {ASIP_DIGEST_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-mono text-[11px] mb-1">Mode</label>
                <select
                  value={oppMode}
                  onChange={(e) => setOppMode(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl surface-inset"
                >
                  <option value="Online">Online</option>
                  <option value="Campus Hybrid">Campus Hybrid</option>
                  <option value="Self-Paced">Self-Paced</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-mono text-[11px] mb-1">Fictional Organization</label>
                <input
                  type="text"
                  value={oppOrg}
                  onChange={(e) => setOppOrg(e.target.value)}
                  placeholder="e.g. Evergreen Civic Lab (Fictional)"
                  className="w-full px-3 py-2 rounded-xl surface-inset"
                />
              </div>
              <div>
                <label className="block font-mono text-[11px] mb-1">Deadline</label>
                <input
                  type="text"
                  value={oppDeadline}
                  onChange={(e) => setOppDeadline(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl surface-inset"
                />
              </div>
            </div>
            <div>
              <label className="block font-mono text-[11px] mb-1">Summary *</label>
              <textarea
                rows={2}
                required
                value={oppSummary}
                onChange={(e) => setOppSummary(e.target.value)}
                className="w-full px-3 py-2 rounded-xl surface-inset"
              />
            </div>
            <div>
              <label className="block font-mono text-[11px] mb-1">Facilitator Note</label>
              <input
                type="text"
                value={oppGuidance}
                onChange={(e) => setOppGuidance(e.target.value)}
                placeholder="Safe application tip for learners"
                className="w-full px-3 py-2 rounded-xl surface-inset"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowAddOppModal(false)} className="px-3 py-1.5 rounded-lg surface-inset cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-4 py-1.5 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer">
                Add to Edition
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
