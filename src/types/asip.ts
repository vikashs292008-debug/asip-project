// ============================================================================
// DreamConnect — ASIP Task 3 TypeScript Domain Definitions
// Educational prototype. All people, opportunities, questions & responses are fictional.
// ============================================================================

export type AsipRole = 'young_person' | 'mentor' | 'facilitator';

export const ASIP_DIGEST_CATEGORIES = [
  'Scholarships',
  'Internships',
  'Career opportunities',
  'Skill development',
  'Workshops',
  'Community events',
  'Alumni stories',
  'Educational resources',
] as const;

export type AsipDigestCategory = (typeof ASIP_DIGEST_CATEGORIES)[number];

export interface AsipDigestOpportunity {
  id: string;
  title: string;
  organization: string;
  category: AsipDigestCategory;
  deadline: string;
  mode: 'Online' | 'Campus Hybrid' | 'Self-Paced';
  summary: string;
  guidanceNote: string;
  isVisible: boolean;
}

export type AsipDigestStatus = 'draft' | 'published' | 'archived';

export interface AsipDigestEdition {
  id: string;
  title: string;
  monthLabel: string;
  editionNumber: string;
  status: AsipDigestStatus;
  summary: string;
  visibleFields: {
    showOrganization: boolean;
    showDeadlines: boolean;
    showAlumniStories: boolean;
  };
  opportunities: AsipDigestOpportunity[];
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
  archivedAt?: string;
  publishedBy: string;
}

export type AsipRequestStatus =
  | 'pending_review'
  | 'changes_requested'
  | 'rejected'
  | 'approved_assigned'
  | 'mentor_responded'
  | 'guidance_delivered'
  | 'follow_up'
  | 'resolved'
  | 'reopened';

export const ASIP_HELP_CATEGORIES = [
  'Career exploration',
  'Higher education & scholarships',
  'Resume & portfolio feedback',
  'Technical interview prep',
  'Communication & confidence',
  'Skill transition',
] as const;

export type AsipHelpCategory = (typeof ASIP_HELP_CATEGORIES)[number];

export interface AsipTimelineEvent {
  id: string;
  stage: string;
  actorRole: AsipRole | 'system';
  actorLabel: string;
  note: string;
  timestamp: string;
}

export interface AsipProgressEntry {
  id: string;
  authorRole: AsipRole;
  note: string;
  nextFollowUpDate?: string;
  createdAt: string;
}

export interface AsipHelpRequest {
  id: string;
  createdById: string;
  fictionalAlias: string;
  category: AsipHelpCategory;
  title: string;
  originalQuestion: string;
  sanitizedQuestion: string;
  sensitiveFlagsDetected: string[];
  redactionNotes?: string;
  consentAccepted: boolean;
  voluntaryConfirmed: boolean;
  status: AsipRequestStatus;
  assignedMentorId?: string;
  assignedMentorName?: string;
  facilitatorNote?: string;
  rejectionReason?: string;
  mentorDraftResponse?: string;
  suggestedResourceIds: string[];
  approvedResponse?: string;
  attachedResourceIds: string[];
  followUpDate?: string;
  progressUpdates: AsipProgressEntry[];
  feedback?: {
    helpful: boolean;
    comment: string;
    submittedAt: string;
  };
  furtherSupportRequested?: string;
  concernReport?: {
    reason: string;
    reportedAt: string;
  };
  timeline: AsipTimelineEvent[];
  createdAt: string;
  updatedAt: string;
  closedAt?: string;
}

export const ASIP_RESOURCE_CATEGORIES = [
  'Career guidance',
  'Interview preparation',
  'Resume building',
  'Scholarships',
  'Educational opportunities',
  'Communication skills',
  'Technical skills',
  'Professional development',
] as const;

export type AsipResourceCategory = (typeof ASIP_RESOURCE_CATEGORIES)[number];

export type AsipResourceStatus = 'pending_review' | 'approved' | 'rejected' | 'archived';

export interface AsipTrustedResource {
  id: string;
  title: string;
  description: string;
  category: AsipResourceCategory;
  fictionalSource: string;
  reviewDate: string;
  approvalStatus: AsipResourceStatus;
  approvedByFacilitator?: string;
  suggestedByRole: AsipRole;
  facilitatorNotes?: string;
  urlPreview: string;
  createdAt: string;
  updatedAt: string;
}

export interface AsipAuditEntry {
  id: string;
  timestamp: string;
  actorRole: AsipRole | 'system';
  actorAlias: string;
  action: string;
  entityType: 'digest' | 'help_request' | 'resource' | 'safeguarding' | 'demo';
  entityId: string;
  details: string;
}

export interface AsipParticipationPrefs {
  receiveMonthlyDigest: boolean;
  preferredCategories: AsipDigestCategory[];
  voluntaryPaused: boolean;
  sharedDeviceReminderDismissed: boolean;
}

export interface AsipFictionalPersona {
  id: string;
  role: AsipRole;
  fictionalName: string;
  fictionalAlias: string;
  subtitle: string;
  focusArea: string;
}

export interface AsipState {
  activeRole: AsipRole;
  activeMentorId: string;
  digests: AsipDigestEdition[];
  savedOpportunityIds: string[];
  bookmarkedDigestOpportunityIds: string[];
  readDigestIds: string[];
  participationPrefs: AsipParticipationPrefs;
  helpRequests: AsipHelpRequest[];
  resources: AsipTrustedResource[];
  bookmarkedResourceIds: string[];
  auditLogs: AsipAuditEntry[];
}
