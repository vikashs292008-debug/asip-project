// ============================================================================
// DreamConnect — Isolated ASIP Task 3 Local Simulation Store
// Educational prototype. All people, opportunities, questions & responses are fictional.
// Persists across refreshes via localStorage without external network/DB writes.
// ============================================================================

import type {
  AsipAuditEntry,
  AsipDigestCategory,
  AsipDigestEdition,
  AsipDigestOpportunity,
  AsipFictionalPersona,
  AsipHelpCategory,
  AsipHelpRequest,
  AsipParticipationPrefs,
  AsipResourceCategory,
  AsipResourceStatus,
  AsipRole,
  AsipState,
  AsipTrustedResource,
} from '../types/asip';

export const FOLLOW_UP_OUTCOMES = [
  'Practised one interview answer.',
  'Updated one project description.',
  'Next step: review the suggested guide.',
  'Next step: ask the facilitator for more guidance.',
] as const;

export function matchesResource(resource: AsipTrustedResource, query: string) {
  const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const text = normalize([resource.category, resource.title, resource.description].join(' '));
  return normalize(query).trim().split(/\s+/).every(word => text.includes(word));
}

const ASIP_STORAGE_KEY = 'dreamconnect_asip_prototype_v1';

export const ASIP_PERSONAS: Record<AsipRole, AsipFictionalPersona> = {
  young_person: {
    id: 'asip-yp-01',
    role: 'young_person',
    fictionalName: 'Aanya Nair (Fictional)',
    fictionalAlias: 'HorizonLearner24',
    subtitle: 'Young Person • Pre-Grad Explorer',
    focusArea: 'Scholarships, career exploration & foundational tech skills',
  },
  mentor: {
    id: 'asip-mentor-01',
    role: 'mentor',
    fictionalName: 'Rohan Deshmukh (Fictional)',
    fictionalAlias: 'MentorRohan',
    subtitle: 'Verified Alumni Mentor • Software Systems',
    focusArea: 'Portfolio review, interview prep & career pathways',
  },
  facilitator: {
    id: 'asip-fac-01',
    role: 'facilitator',
    fictionalName: 'Kavita Rao (Fictional)',
    fictionalAlias: 'FacilitatorKavita',
    subtitle: 'Safeguarding & Program Facilitator • Dream a Dream Partner Desk',
    focusArea: 'Moderation, privacy redaction, resource curation & follow-up',
  },
};

export const ASIP_VERIFIED_MENTORS: AsipFictionalPersona[] = [
  ASIP_PERSONAS.mentor,
  {
    id: 'asip-mentor-02',
    role: 'mentor',
    fictionalName: 'Meera Kulkarni (Fictional)',
    fictionalAlias: 'MentorMeera',
    subtitle: 'Verified Alumni Mentor • Data & Product Analytics',
    focusArea: 'SQL, analytics portfolios & structured communication',
  },
];

export function detectSensitivePatterns(text: string): { flags: string[]; redacted: string } {
  let redacted = text;
  const flags: string[] = [];

  const phoneRe = /(?:\+?\d[\d\s-]{7,13}\d)/g;
  if (phoneRe.test(text)) {
    flags.push('Possible phone/contact number detected');
    redacted = redacted.replace(phoneRe, '[REDACTED CONTACT]');
  }

  const emailRe = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
  if (emailRe.test(text)) {
    flags.push('Personal email address detected');
    redacted = redacted.replace(emailRe, '[REDACTED EMAIL]');
  }

  const addressRe = /\b(?:street|road|cross|layout|nagar|flat\s*no|house\s*no|pin\s*code)\b/gi;
  if (addressRe.test(text)) {
    flags.push('Location/address phrasing detected');
  }

  return { flags, redacted };
}

function buildInitialAsipState(): AsipState {
  const now = Date.now();
  const isoDaysAgo = (d: number) => new Date(now - d * 86400_000).toISOString();

  const digests: AsipDigestEdition[] = [
    {
      id: 'digest-dec-2026',
      title: 'Winter Pathways & Skill Growth Digest',
      monthLabel: 'December Edition',
      editionNumber: 'Edition #04',
      status: 'published',
      summary:
        'Curated fictional scholarships, foundational internships, community workshops, and alumni reflection stories reviewed by Program Facilitators.',
      visibleFields: { showOrganization: true, showDeadlines: true, showAlumniStories: true },
      createdAt: isoDaysAgo(10),
      updatedAt: isoDaysAgo(3),
      publishedAt: isoDaysAgo(3),
      publishedBy: 'FacilitatorKavita',
      opportunities: [
        {
          id: 'opp-dec-1',
          title: 'Dream Pathways Higher Education Grant (Fictional)',
          organization: 'Sahara Youth Education Foundation (Fictional)',
          category: 'Scholarships',
          deadline: 'January 25',
          mode: 'Online',
          summary: 'Need-blind tuition and study-material micro-grant for final-year undergraduate learners.',
          guidanceNote: 'No fee required. Prepare a short 250-word learning goal statement.',
          isVisible: true,
        },
        {
          id: 'opp-dec-2',
          title: 'Junior Web Accessibility Apprenticeship (Fictional)',
          organization: 'GreenCanopy Civic Tech (Fictional)',
          category: 'Internships',
          deadline: 'February 05',
          mode: 'Campus Hybrid',
          summary: '12-week guided internship focused on semantic HTML, keyboard navigation, and React UI testing.',
          guidanceNote: 'Facilitators encourage submitting a single small GitHub project instead of a long resume.',
          isVisible: true,
        },
        {
          id: 'opp-dec-3',
          title: 'Interactive Resume & Storytelling Clinic',
          organization: 'DreamConnect Career Studio (Fictional)',
          category: 'Workshops',
          deadline: 'January 14',
          mode: 'Online',
          summary: 'Facilitator-guided group workshop on turning college coursework and volunteering into clear impact points.',
          guidanceNote: 'Open to all enrolled learners with voluntary participation.',
          isVisible: true,
        },
        {
          id: 'opp-dec-4',
          title: 'From First-Gen Learner to Product Builder (Fictional Story)',
          organization: 'DreamConnect Alumni Voices',
          category: 'Alumni stories',
          deadline: 'Open Reading',
          mode: 'Self-Paced',
          summary: 'Fictional alumni reflection on overcoming self-doubt, building communication habits, and asking structured questions.',
          guidanceNote: 'Includes 3 practical reflection prompts for career journals.',
          isVisible: true,
        },
      ],
    },
    {
      id: 'digest-nov-2026',
      title: 'Autumn Foundations & Tech Readiness Digest',
      monthLabel: 'November Edition',
      editionNumber: 'Edition #03',
      status: 'published',
      summary:
        'Focused on structured coding confidence, local civic-tech fellowships, and safe alumni peer-learning circles.',
      visibleFields: { showOrganization: true, showDeadlines: true, showAlumniStories: true },
      createdAt: isoDaysAgo(40),
      updatedAt: isoDaysAgo(32),
      publishedAt: isoDaysAgo(32),
      publishedBy: 'FacilitatorKavita',
      opportunities: [
        {
          id: 'opp-nov-1',
          title: 'Associate Support & QA Engineer Track (Fictional)',
          organization: 'MeadowSpark Systems (Fictional)',
          category: 'Career opportunities',
          deadline: 'Rolling Fictional Cohort',
          mode: 'Campus Hybrid',
          summary: 'Entry-level graduate role pairing test automation fundamentals with structured onboarding mentorship.',
          guidanceNote: 'Great bridge role for learners transitioning from non-CS streams.',
          isVisible: true,
        },
        {
          id: 'opp-nov-2',
          title: 'Git, TypeScript & Clean Code Micro-Course',
          organization: 'OpenForest Learning Commons (Fictional)',
          category: 'Skill development',
          deadline: 'Self-Paced',
          mode: 'Self-Paced',
          summary: '4-module interactive guide covering version control workflows and readable code habits.',
          guidanceNote: 'Zero cost, works offline via downloadable worksheets.',
          isVisible: true,
        },
        {
          id: 'opp-nov-3',
          title: 'Confidence & Peer Communication Circle',
          organization: 'DreamConnect Community Desk (Fictional)',
          category: 'Community events',
          deadline: 'Monthly Meetup',
          mode: 'Campus Hybrid',
          summary: 'Facilitated small-group speaking practice focused on interview introductions and active listening.',
          guidanceNote: 'Moderated by a trained facilitator throughout the session.',
          isVisible: true,
        },
      ],
    },
    {
      id: 'digest-oct-2026',
      title: 'October Career Exploration & Study Aid Digest',
      monthLabel: 'October Edition',
      editionNumber: 'Edition #02',
      status: 'published',
      summary:
        'Curated scholarship guides, educational resource packs, and career exploration checklists for semester planning.',
      visibleFields: { showOrganization: true, showDeadlines: true, showAlumniStories: true },
      createdAt: isoDaysAgo(70),
      updatedAt: isoDaysAgo(62),
      publishedAt: isoDaysAgo(62),
      publishedBy: 'FacilitatorKavita',
      opportunities: [
        {
          id: 'opp-oct-1',
          title: 'Open Computing & Engineering Handbook (Fictional)',
          organization: 'Evergreen Knowledge Press (Fictional)',
          category: 'Educational resources',
          deadline: 'Always Open',
          mode: 'Self-Paced',
          summary: 'Illustrated beginner-to-intermediate workbook explaining databases, APIs, and problem solving.',
          guidanceNote: 'Verified by curriculum facilitators for clarity and accessibility.',
          isVisible: true,
        },
        {
          id: 'opp-oct-2',
          title: 'Regional STEM Merit & Resilience Bursary (Fictional)',
          organization: 'DawnHorizon Trust (Fictional)',
          category: 'Scholarships',
          deadline: 'Closed (Reference Only)',
          mode: 'Online',
          summary: 'Fictional annual bursary example helping learners plan next-cycle scholarship essays early.',
          guidanceNote: 'Archived example retained for essay structure reference.',
          isVisible: true,
        },
      ],
    },
    {
      id: 'digest-sep-2026',
      title: 'September Orientation Archive Edition',
      monthLabel: 'September Edition',
      editionNumber: 'Edition #01',
      status: 'archived',
      summary: 'Archived inaugural digest introducing DreamConnect norms, safeguarding commitments, and goal-setting templates.',
      visibleFields: { showOrganization: true, showDeadlines: false, showAlumniStories: true },
      createdAt: isoDaysAgo(100),
      updatedAt: isoDaysAgo(90),
      publishedAt: isoDaysAgo(92),
      archivedAt: isoDaysAgo(60),
      publishedBy: 'FacilitatorKavita',
      opportunities: [
        {
          id: 'opp-sep-1',
          title: 'Semester Career Reflection Workbook (Fictional)',
          organization: 'DreamConnect Facilitation Team',
          category: 'Educational resources',
          deadline: 'Archived',
          mode: 'Self-Paced',
          summary: 'Voluntary self-paced guide for mapping personal strengths and curiosity areas.',
          guidanceNote: 'No grading or external sharing.',
          isVisible: true,
        },
      ],
    },
  ];

  const resources: AsipTrustedResource[] = [
    {
      id: 'res-1',
      title: 'Choosing Your First Engineering Track Without Overwhelm',
      description: 'Practical comparison between frontend, backend, QA, and data roles written in clear, jargon-free language.',
      category: 'Career guidance',
      fictionalSource: 'DreamConnect Curriculum Desk (Fictional)',
      reviewDate: isoDaysAgo(12).slice(0, 10),
      approvalStatus: 'approved',
      approvedByFacilitator: 'FacilitatorKavita',
      urlPreview: 'dreamconnect.edu.example/guides/first-engineering-track',
      suggestedByRole: 'facilitator',
      createdAt: isoDaysAgo(15),
      updatedAt: isoDaysAgo(12),
    },
    {
      id: 'res-2',
      title: 'STAR Storytelling Sheet for First-Time Interviews',
      description: 'How do I answer a teamwork question? Use STAR. Set the scene, name the task, explain your action and finish with the result. Practise aloud for 90 seconds without naming anyone.',
      category: 'Interview preparation',
      fictionalSource: 'Aurora Career Lab (Fictional)',
      reviewDate: isoDaysAgo(9).slice(0, 10),
      approvalStatus: 'approved',
      approvedByFacilitator: 'FacilitatorKavita',
      urlPreview: 'dreamconnect.edu.example/guides/star-storytelling',
      suggestedByRole: 'mentor',
      createdAt: isoDaysAgo(11),
      updatedAt: isoDaysAgo(9),
    },
    {
      id: 'res-3',
      title: 'One-Page Clean Resume Template & Action Verb Bank',
      description: 'How do I describe a class project? Start with an action verb, name the tool and explain the result. Example: Built a booking form in React and fixed two validation errors.',
      category: 'Resume building',
      fictionalSource: 'Campus Writing Commons (Fictional)',
      reviewDate: isoDaysAgo(8).slice(0, 10),
      approvalStatus: 'approved',
      approvedByFacilitator: 'FacilitatorKavita',
      urlPreview: 'dreamconnect.edu.example/guides/clean-resume',
      suggestedByRole: 'facilitator',
      createdAt: isoDaysAgo(10),
      updatedAt: isoDaysAgo(8),
    },
    {
      id: 'res-4',
      title: 'Scholarship Readiness Checklist & Personal Statement Guide',
      description: 'Check eligibility first. List the required documents, draft one paragraph about your goals and plan a review two days before the deadline. Never upload documents to this demo.',
      category: 'Scholarships',
      fictionalSource: 'Sahara Youth Foundation (Fictional)',
      reviewDate: isoDaysAgo(14).slice(0, 10),
      approvalStatus: 'approved',
      approvedByFacilitator: 'FacilitatorKavita',
      urlPreview: 'dreamconnect.edu.example/guides/scholarship-checklist',
      suggestedByRole: 'facilitator',
      createdAt: isoDaysAgo(16),
      updatedAt: isoDaysAgo(14),
    },
    {
      id: 'res-5',
      title: 'Bridge Programs, Certifications & Micro-Fellowships Directory',
      description: 'Fictional directory of low-cost or tuition-waived online fellowships for undergraduate skill building.',
      category: 'Educational opportunities',
      fictionalSource: 'OpenForest Learning Commons (Fictional)',
      reviewDate: isoDaysAgo(6).slice(0, 10),
      approvalStatus: 'approved',
      approvedByFacilitator: 'FacilitatorKavita',
      urlPreview: 'dreamconnect.edu.example/guides/bridge-programs',
      suggestedByRole: 'facilitator',
      createdAt: isoDaysAgo(8),
      updatedAt: isoDaysAgo(6),
    },
    {
      id: 'res-6',
      title: 'Clear Technical Communication & Asking Good Questions',
      description: 'Short guide on framing thoughtful questions to mentors, summarizing progress, and active listening.',
      category: 'Communication skills',
      fictionalSource: 'Dream a Dream Inspired Youth Toolkit (Fictional)',
      reviewDate: isoDaysAgo(5).slice(0, 10),
      approvalStatus: 'approved',
      approvedByFacilitator: 'FacilitatorKavita',
      urlPreview: 'dreamconnect.edu.example/guides/asking-questions',
      suggestedByRole: 'facilitator',
      createdAt: isoDaysAgo(7),
      updatedAt: isoDaysAgo(5),
    },
    {
      id: 'res-7',
      title: 'Core TypeScript, SQL & Debugging Practice Roadmap',
      description: '4-week self-paced technical fundamentals sheet with small, achievable daily milestones.',
      category: 'Technical skills',
      fictionalSource: 'Atria Student Builders Circle (Fictional)',
      reviewDate: isoDaysAgo(4).slice(0, 10),
      approvalStatus: 'approved',
      approvedByFacilitator: 'FacilitatorKavita',
      urlPreview: 'dreamconnect.edu.example/guides/ts-sql-roadmap',
      suggestedByRole: 'mentor',
      createdAt: isoDaysAgo(6),
      updatedAt: isoDaysAgo(4),
    },
    {
      id: 'res-8',
      title: 'Workplace Readiness & Healthy Time Boundaries Guide',
      description: 'Practical tips for transitioning from campus routines into collaborative software teams sustainably.',
      category: 'Professional development',
      fictionalSource: 'GreenCanopy Mentorship Collective (Fictional)',
      reviewDate: isoDaysAgo(3).slice(0, 10),
      approvalStatus: 'approved',
      approvedByFacilitator: 'FacilitatorKavita',
      urlPreview: 'dreamconnect.edu.example/guides/workplace-readiness',
      suggestedByRole: 'facilitator',
      createdAt: isoDaysAgo(5),
      updatedAt: isoDaysAgo(3),
    },
    {
      id: 'res-pending-demo',
      title: 'Pending Suggestion: Intro to Accessible React Patterns',
      description: 'Suggested guide awaiting facilitator review before becoming visible to young people.',
      category: 'Technical skills',
      fictionalSource: 'MentorRohan (Suggested Draft)',
      reviewDate: isoDaysAgo(1).slice(0, 10),
      approvalStatus: 'pending_review',
      suggestedByRole: 'mentor',
      urlPreview: 'dreamconnect.edu.example/guides/accessible-react-draft',
      createdAt: isoDaysAgo(1),
      updatedAt: isoDaysAgo(1),
    },
  ];

  const helpRequests: AsipHelpRequest[] = [
    {
      id: 'req-asip-01',
      createdById: 'asip-yp-01',
      fictionalAlias: 'HorizonLearner24',
      category: 'Resume & portfolio feedback',
      title: 'How should I present a small college mini-project for my first internship?',
      originalQuestion:
        'I only have two class mini-projects so far and feel nervous applying to internships. How can I describe them clearly without sounding inexperienced?',
      sanitizedQuestion:
        'A learner has two academic mini-projects and feels hesitant about applying to entry-level internships. How can they frame coursework projects clearly on a one-page portfolio?',
      sensitiveFlagsDetected: [],
      redactionNotes: 'Reviewed: no personal contact details found; generalized cleanly.',
      consentAccepted: true,
      voluntaryConfirmed: true,
      status: 'guidance_delivered',
      assignedMentorId: 'asip-mentor-01',
      assignedMentorName: 'Rohan Deshmukh (Fictional)',
      facilitatorNote: 'Approved for MentorRohan; keep tone encouraging and practical.',
      mentorDraftResponse:
        'Start by explaining the problem your mini-project solves in one crisp sentence, list the 2–3 tools you used, and highlight one bug or challenge you resolved. Even a class project demonstrates initiative when documented with clear screenshots and setup steps.',
      suggestedResourceIds: ['res-3', 'res-2'],
      approvedResponse:
        'Start by explaining the problem your mini-project solves in one crisp sentence, list the 2–3 tools you used, and highlight one bug or challenge you resolved. Even a class project demonstrates initiative when documented with clear screenshots and setup steps.',
      attachedResourceIds: ['res-3', 'res-2'],
      followUpDate: new Date(now + 7 * 86400_000).toISOString().slice(0, 10),
      progressUpdates: [
        {
          id: 'prog-1',
          authorRole: 'facilitator',
          note: 'Approved mentor guidance delivered with clean resume template & STAR worksheet. Scheduled 7-day check-in.',
          nextFollowUpDate: new Date(now + 7 * 86400_000).toISOString().slice(0, 10),
          createdAt: isoDaysAgo(1),
        },
      ],
      timeline: [
        {
          id: 'tl-1',
          stage: 'Submitted',
          actorRole: 'young_person',
          actorLabel: 'HorizonLearner24',
          note: 'Submitted question with informed consent.',
          timestamp: isoDaysAgo(3),
        },
        {
          id: 'tl-2',
          stage: 'Facilitator Approved & Assigned',
          actorRole: 'facilitator',
          actorLabel: 'FacilitatorKavita',
          note: 'Screened for privacy and assigned to MentorRohan.',
          timestamp: isoDaysAgo(2),
        },
        {
          id: 'tl-3',
          stage: 'Mentor Responded',
          actorRole: 'mentor',
          actorLabel: 'MentorRohan',
          note: 'Submitted guidance + 2 trusted resources for facilitator review.',
          timestamp: isoDaysAgo(2),
        },
        {
          id: 'tl-4',
          stage: 'Approved Guidance Delivered',
          actorRole: 'facilitator',
          actorLabel: 'FacilitatorKavita',
          note: 'Approved guidance and attached resources delivered safely.',
          timestamp: isoDaysAgo(1),
        },
      ],
      createdAt: isoDaysAgo(3),
      updatedAt: isoDaysAgo(1),
    },
    {
      id: 'req-asip-02',
      createdById: 'asip-yp-01',
      fictionalAlias: 'HorizonLearner24',
      category: 'Career exploration',
      title: 'Deciding between QA Automation and Frontend Accessibility focus',
      originalQuestion:
        'I enjoy organizing edge cases and making pages easy for everyone to use. Which starter role aligns better with those strengths?',
      sanitizedQuestion:
        'A learner enjoys structured edge-case testing and accessible UI design. Which starter career pathways align best with these strengths?',
      sensitiveFlagsDetected: [],
      consentAccepted: true,
      voluntaryConfirmed: true,
      status: 'approved_assigned',
      assignedMentorId: 'asip-mentor-01',
      assignedMentorName: 'Rohan Deshmukh (Fictional)',
      facilitatorNote: 'Assigned to MentorRohan. Awaiting mentor draft response.',
      suggestedResourceIds: [],
      attachedResourceIds: [],
      progressUpdates: [],
      timeline: [
        {
          id: 'tl-201',
          stage: 'Submitted',
          actorRole: 'young_person',
          actorLabel: 'HorizonLearner24',
          note: 'Submitted career exploration question.',
          timestamp: isoDaysAgo(2),
        },
        {
          id: 'tl-202',
          stage: 'Facilitator Approved & Assigned',
          actorRole: 'facilitator',
          actorLabel: 'FacilitatorKavita',
          note: 'Approved & assigned to MentorRohan.',
          timestamp: isoDaysAgo(1),
        },
      ],
      createdAt: isoDaysAgo(2),
      updatedAt: isoDaysAgo(1),
    },
    {
      id: 'req-asip-03',
      createdById: 'asip-yp-01',
      fictionalAlias: 'HorizonLearner24',
      category: 'Higher education & scholarships',
      title: 'Preparing a fictional scholarship reflection statement',
      originalQuestion:
        'How can I organize my first draft for an educational grant essay without worrying about my grades not being the highest? Reach me at 9876543210 if easier.',
      sanitizedQuestion:
        'How can I organize my first draft for an educational grant essay without worrying about my grades not being the highest? Reach me at 9876543210 if easier.',
      sensitiveFlagsDetected: ['Possible phone/contact number detected'],
      consentAccepted: true,
      voluntaryConfirmed: true,
      status: 'pending_review',
      suggestedResourceIds: [],
      attachedResourceIds: [],
      progressUpdates: [],
      timeline: [
        {
          id: 'tl-301',
          stage: 'Submitted (Pending Review)',
          actorRole: 'young_person',
          actorLabel: 'HorizonLearner24',
          note: 'Held in Facilitator review queue (hidden from mentors until redacted & approved).',
          timestamp: isoDaysAgo(0),
        },
      ],
      createdAt: isoDaysAgo(0),
      updatedAt: isoDaysAgo(0),
    },
  ];

  const auditLogs: AsipAuditEntry[] = [
    {
      id: 'aud-1',
      timestamp: isoDaysAgo(3),
      actorRole: 'facilitator',
      actorAlias: 'FacilitatorKavita',
      action: 'PUBLISHED_DIGEST',
      entityType: 'digest',
      entityId: 'digest-dec-2026',
      details: 'Published Winter Pathways & Skill Growth Digest (local simulation, zero external email sent).',
    },
    {
      id: 'aud-2',
      timestamp: isoDaysAgo(1),
      actorRole: 'facilitator',
      actorAlias: 'FacilitatorKavita',
      action: 'APPROVED_GUIDANCE',
      entityType: 'help_request',
      entityId: 'req-asip-01',
      details: 'Reviewed and delivered MentorRohan guidance to HorizonLearner24 with 2 trusted resources.',
    },
    {
      id: 'aud-3',
      timestamp: isoDaysAgo(0),
      actorRole: 'system',
      actorAlias: 'SafeguardingGuard',
      action: 'FLAGGED_SENSITIVE_PATTERN',
      entityType: 'help_request',
      entityId: 'req-asip-03',
      details: 'Flagged potential phone number in pending request; blocked mentor visibility until Facilitator redacts.',
    },
  ];

  return {
    activeRole: 'young_person',
    activeMentorId: 'asip-mentor-01',
    digests,
    savedOpportunityIds: ['opp-dec-1'],
    bookmarkedDigestOpportunityIds: ['opp-dec-4'],
    readDigestIds: [],
    participationPrefs: {
      receiveMonthlyDigest: true,
      preferredCategories: ['Scholarships', 'Internships', 'Skill development', 'Workshops'],
      voluntaryPaused: false,
      sharedDeviceReminderDismissed: false,
    },
    helpRequests,
    resources,
    bookmarkedResourceIds: ['res-1', 'res-3'],
    auditLogs,
  };
}

export class AsipSimulationStore {
  private state: AsipState;
  private listeners: (() => void)[] = [];

  constructor() {
    this.state = this.loadInitialState();
  }

  private loadInitialState(): AsipState {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(ASIP_STORAGE_KEY);
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (parsed && Array.isArray(parsed.digests) && Array.isArray(parsed.helpRequests)) {
            return parsed as AsipState;
          }
        } catch {
          // fallback cleanly to seed
        }
      }
    }
    const seeded = buildInitialAsipState();
    this.saveState(seeded);
    return seeded;
  }

  private saveState(next: AsipState) {
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(ASIP_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore quota issues in constrained environments
      }
    }
  }

  private commit() {
    this.saveState(this.state);
    this.listeners.forEach((l) => l());
  }

  private recordAudit(
    actorRole: AsipRole | 'system',
    action: string,
    entityType: AsipAuditEntry['entityType'],
    entityId: string,
    details: string
  ) {
    const actorAlias =
      actorRole === 'system'
        ? 'SafeguardingGuard'
        : actorRole === 'mentor'
        ? this.getCurrentMentorPersona().fictionalAlias
        : ASIP_PERSONAS[actorRole].fictionalAlias;

    this.state.auditLogs.unshift({
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      actorRole,
      actorAlias,
      action,
      entityType,
      entityId,
      details,
    });
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  public getState(): AsipState {
    return this.state;
  }

  public getCurrentMentorPersona(): AsipFictionalPersona {
    return ASIP_VERIFIED_MENTORS.find((m) => m.id === this.state.activeMentorId) || ASIP_VERIFIED_MENTORS[0];
  }

  public setActiveRole(role: AsipRole, mentorId?: string) {
    this.state.activeRole = role;
    if (mentorId && ASIP_VERIFIED_MENTORS.some((m) => m.id === mentorId)) {
      this.state.activeMentorId = mentorId;
    }
    this.commit();
  }

  public resetDemo() {
    this.state = buildInitialAsipState();
    this.recordAudit('system', 'DEMO_RESET', 'demo', 'all', 'Reset ASIP Task 3 fictional simulation state to initial seed.');
    this.commit();
  }

  // ==========================================================================
  // PHASE 1 — MONTHLY DIGEST SELECTORS & ACTIONS
  // ==========================================================================
  public getDigestsForRole(role: AsipRole = this.state.activeRole): AsipDigestEdition[] {
    if (role === 'facilitator') {
      return this.state.digests;
    }
    // Draft digests remain strictly invisible to young people and alumni mentors
    return this.state.digests
      .filter((d) => d.status === 'published' || d.status === 'archived')
      .map((d) => ({
        ...d,
        opportunities: d.opportunities.filter(
          (opp) => opp.isVisible && (d.visibleFields.showAlumniStories || opp.category !== 'Alumni stories')
        ),
      }));
  }

  public createDigest(params: {
    title: string;
    monthLabel: string;
    summary: string;
    publishImmediately?: boolean;
    visibleFields?: AsipDigestEdition['visibleFields'];
  }): AsipDigestEdition {
    const nowIso = new Date().toISOString();
    const status = params.publishImmediately ? 'published' : 'draft';
    const edition: AsipDigestEdition = {
      id: `digest-${Date.now()}`,
      title: params.title.trim(),
      monthLabel: params.monthLabel.trim(),
      editionNumber: `Edition #0${this.state.digests.length + 1}`,
      status,
      summary: params.summary.trim(),
      visibleFields: params.visibleFields || {
        showOrganization: true,
        showDeadlines: true,
        showAlumniStories: true,
      },
      opportunities: [],
      createdAt: nowIso,
      updatedAt: nowIso,
      publishedAt: params.publishImmediately ? nowIso : undefined,
      publishedBy: 'FacilitatorKavita',
    };
    this.state.digests.unshift(edition);
    this.recordAudit(
      'facilitator',
      params.publishImmediately ? 'CREATED_AND_PUBLISHED_DIGEST' : 'CREATED_DIGEST_DRAFT',
      'digest',
      edition.id,
      `${params.publishImmediately ? 'Published' : 'Saved draft'} "${edition.title}" (${edition.monthLabel}).`
    );
    this.commit();
    return edition;
  }

  public updateDigest(
    digestId: string,
    updates: Partial<Pick<AsipDigestEdition, 'title' | 'monthLabel' | 'summary' | 'visibleFields'>>
  ) {
    this.state.digests = this.state.digests.map((d) =>
      d.id === digestId ? { ...d, ...updates, updatedAt: new Date().toISOString() } : d
    );
    this.recordAudit('facilitator', 'UPDATED_DIGEST', 'digest', digestId, 'Updated monthly digest details or visibility.');
    this.commit();
  }

  public addDigestOpportunity(
    digestId: string,
    opp: Omit<AsipDigestOpportunity, 'id'>
  ): AsipDigestOpportunity | null {
    const target = this.state.digests.find((d) => d.id === digestId);
    if (!target) return null;
    const item: AsipDigestOpportunity = { ...opp, id: `opp-${Date.now()}` };
    target.opportunities.unshift(item);
    target.updatedAt = new Date().toISOString();
    this.recordAudit(
      'facilitator',
      'ADDED_DIGEST_OPPORTUNITY',
      'digest',
      digestId,
      `Added simulated ${opp.category} item "${opp.title}" to ${target.monthLabel}.`
    );
    this.commit();
    return item;
  }

  public toggleOpportunityVisibility(digestId: string, oppId: string) {
    const target = this.state.digests.find((d) => d.id === digestId);
    if (!target) return;
    target.opportunities = target.opportunities.map((o) =>
      o.id === oppId ? { ...o, isVisible: !o.isVisible } : o
    );
    target.updatedAt = new Date().toISOString();
    this.recordAudit('facilitator', 'TOGGLED_OPPORTUNITY_VISIBILITY', 'digest', oppId, `Toggled visibility in ${target.title}.`);
    this.commit();
  }

  public publishDigest(digestId: string) {
    const nowIso = new Date().toISOString();
    this.state.digests = this.state.digests.map((d) =>
      d.id === digestId ? { ...d, status: 'published', publishedAt: nowIso, updatedAt: nowIso } : d
    );
    this.recordAudit(
      'facilitator',
      'PUBLISHED_DIGEST',
      'digest',
      digestId,
      'Simulated local digest publication (zero external emails or notifications dispatched).'
    );
    this.commit();
  }

  public archiveDigest(digestId: string) {
    const nowIso = new Date().toISOString();
    this.state.digests = this.state.digests.map((d) =>
      d.id === digestId ? { ...d, status: 'archived', archivedAt: nowIso, updatedAt: nowIso } : d
    );
    this.recordAudit('facilitator', 'ARCHIVED_DIGEST', 'digest', digestId, 'Moved digest edition to archive.');
    this.commit();
  }

  public toggleSaveOpportunity(oppId: string) {
    const exists = this.state.savedOpportunityIds.includes(oppId);
    this.state.savedOpportunityIds = exists
      ? this.state.savedOpportunityIds.filter((id) => id !== oppId)
      : [...this.state.savedOpportunityIds, oppId];
    this.commit();
  }

  public toggleBookmarkDigestOpportunity(oppId: string) {
    const exists = this.state.bookmarkedDigestOpportunityIds.includes(oppId);
    this.state.bookmarkedDigestOpportunityIds = exists
      ? this.state.bookmarkedDigestOpportunityIds.filter((id) => id !== oppId)
      : [...this.state.bookmarkedDigestOpportunityIds, oppId];
    this.commit();
  }

  public markDigestRead(digestId: string) {
    if (!this.state.readDigestIds.includes(digestId)) {
      this.state.readDigestIds = [...this.state.readDigestIds, digestId];
      this.commit();
    }
  }

  public updateParticipationPrefs(updates: Partial<AsipParticipationPrefs>) {
    this.state.participationPrefs = { ...this.state.participationPrefs, ...updates };
    this.recordAudit('young_person', 'UPDATED_PARTICIPATION_PREFS', 'safeguarding', 'prefs', 'Updated voluntary digest participation preferences.');
    this.commit();
  }

  public togglePreferredCategory(cat: AsipDigestCategory) {
    const current = this.state.participationPrefs.preferredCategories;
    const next = current.includes(cat) ? current.filter((c) => c !== cat) : [...current, cat];
    this.updateParticipationPrefs({ preferredCategories: next });
  }

  // ==========================================================================
  // PHASE 2 — MODERATED HELP REQUESTS (STRICT SAFEGUARDING SELECTORS)
  // ==========================================================================
  public getRequestsForRole(
    role: AsipRole = this.state.activeRole,
    mentorId: string = this.state.activeMentorId
  ): AsipHelpRequest[] {
    if (role === 'facilitator') {
      return this.state.helpRequests;
    }

    if (role === 'mentor') {
      // STRICT SAFEGUARDING RULE:
      // 1. Mentors NEVER see pending_review, changes_requested, or rejected requests.
      // 2. Unassigned mentors NEVER see requests assigned to someone else.
      // 3. Mentors see ONLY sanitizedQuestion (original unredacted question is hidden if redacted).
      const allowedStatuses = new Set([
        'approved_assigned',
        'mentor_responded',
        'guidance_delivered',
        'follow_up',
        'resolved',
        'reopened',
      ]);
      return this.state.helpRequests
        .filter((req) => req.assignedMentorId === mentorId && allowedStatuses.has(req.status))
        .map((req) => ({
          ...req,
          originalQuestion: req.sanitizedQuestion,
        }));
    }

    // STRICT SAFEGUARDING RULE FOR YOUNG PERSON:
    // Never expose unapproved mentorDraftResponse before facilitator delivers approvedResponse
    const deliveredStatuses = new Set(['guidance_delivered', 'follow_up', 'resolved', 'reopened']);
    return this.state.helpRequests
      .filter((req) => req.createdById === ASIP_PERSONAS.young_person.id)
      .map((req) => ({
        ...req,
        mentorDraftResponse: deliveredStatuses.has(req.status) ? req.approvedResponse : undefined,
      }));
  }

  public submitHelpRequest(params: {
    fictionalAlias: string;
    category: AsipHelpCategory;
    title: string;
    question: string;
    consentAccepted: boolean;
    voluntaryConfirmed: boolean;
  }): { ok: boolean; error?: string; request?: AsipHelpRequest } {
    if (!params.consentAccepted || !params.voluntaryConfirmed) {
      return { ok: false, error: 'Informed consent and voluntary participation confirmation are required.' };
    }
    if (!params.title.trim() || params.question.trim().length < 15) {
      return { ok: false, error: 'Please provide a clear title and at least 15 characters describing your question.' };
    }

    const { flags } = detectSensitivePatterns(params.question);
    const nowIso = new Date().toISOString();
    const request: AsipHelpRequest = {
      id: `req-asip-${Date.now()}`,
      createdById: ASIP_PERSONAS.young_person.id,
      fictionalAlias: params.fictionalAlias.trim() || ASIP_PERSONAS.young_person.fictionalAlias,
      category: params.category,
      title: params.title.trim(),
      originalQuestion: params.question.trim(),
      sanitizedQuestion: params.question.trim(),
      sensitiveFlagsDetected: flags,
      consentAccepted: true,
      voluntaryConfirmed: true,
      status: 'pending_review',
      suggestedResourceIds: [],
      attachedResourceIds: [],
      progressUpdates: [],
      timeline: [
        {
          id: `tl-${Date.now()}`,
          stage: 'Submitted (Pending Review)',
          actorRole: 'young_person',
          actorLabel: params.fictionalAlias.trim() || ASIP_PERSONAS.young_person.fictionalAlias,
          note: 'Queued for Facilitator safeguarding review before any mentor sees it.',
          timestamp: nowIso,
        },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    this.state.helpRequests.unshift(request);
    this.recordAudit(
      'young_person',
      'SUBMITTED_HELP_REQUEST',
      'help_request',
      request.id,
      `Submitted "${request.title}" into pending review.${flags.length ? ` Sensitivity flags: ${flags.join('; ')}` : ''}`
    );
    this.commit();
    return { ok: true, request };
  }

  public editHelpRequest(requestId: string, params: { title: string; question: string }) {
    const req = this.state.helpRequests.find((r) => r.id === requestId);
    if (!req) return;
    const { flags } = detectSensitivePatterns(params.question);
    const nowIso = new Date().toISOString();
    req.title = params.title.trim();
    req.originalQuestion = params.question.trim();
    req.sanitizedQuestion = params.question.trim();
    req.sensitiveFlagsDetected = flags;
    req.status = 'pending_review';
    req.updatedAt = nowIso;
    req.timeline.push({
      id: `tl-${Date.now()}`,
      stage: 'Edited & Resubmitted',
      actorRole: 'young_person',
      actorLabel: req.fictionalAlias,
      note: 'Updated per Facilitator modification request and returned to review queue.',
      timestamp: nowIso,
    });
    this.recordAudit('young_person', 'EDITED_RESUBMITTED_REQUEST', 'help_request', requestId, `Resubmitted "${req.title}" for review.`);
    this.commit();
  }

  public withdrawHelpRequest(requestId: string) {
    const req = this.state.helpRequests.find((r) => r.id === requestId);
    if (!req) return;
    this.state.helpRequests = this.state.helpRequests.filter((r) => r.id !== requestId);
    this.recordAudit('young_person', 'WITHDREW_REQUEST', 'help_request', requestId, `Learner voluntarily withdrew request "${req.title}".`);
    this.commit();
  }

  public facilitatorReviewRequest(
    requestId: string,
    params: {
      decision: 'approve_assign' | 'request_changes' | 'reject';
      sanitizedQuestion?: string;
      redactionNotes?: string;
      assignedMentorId?: string;
      note?: string;
    }
  ) {
    const req = this.state.helpRequests.find((r) => r.id === requestId);
    if (!req) return;
    const nowIso = new Date().toISOString();

    if (params.decision === 'approve_assign') {
      const mentor = ASIP_VERIFIED_MENTORS.find((m) => m.id === params.assignedMentorId) || ASIP_VERIFIED_MENTORS[0];
      if (params.sanitizedQuestion?.trim()) {
        req.sanitizedQuestion = params.sanitizedQuestion.trim();
      }
      if (params.redactionNotes?.trim()) {
        req.redactionNotes = params.redactionNotes.trim();
      }
      req.status = 'approved_assigned';
      req.assignedMentorId = mentor.id;
      req.assignedMentorName = mentor.fictionalName;
      req.facilitatorNote = params.note?.trim() || `Approved & assigned to ${mentor.fictionalAlias}.`;
      req.timeline.push({
        id: `tl-${Date.now()}`,
        stage: 'Facilitator Approved & Assigned',
        actorRole: 'facilitator',
        actorLabel: 'FacilitatorKavita',
        note: `Redaction verified and assigned exclusively to ${mentor.fictionalName}.`,
        timestamp: nowIso,
      });
      this.recordAudit(
        'facilitator',
        'APPROVED_AND_ASSIGNED_REQUEST',
        'help_request',
        requestId,
        `Approved request "${req.title}" and assigned to ${mentor.fictionalName}.`
      );
    } else if (params.decision === 'request_changes') {
      req.status = 'changes_requested';
      req.facilitatorNote = params.note?.trim() || 'Please remove identifying details or clarify your question before mentor assignment.';
      req.timeline.push({
        id: `tl-${Date.now()}`,
        stage: 'Changes Requested',
        actorRole: 'facilitator',
        actorLabel: 'FacilitatorKavita',
        note: req.facilitatorNote,
        timestamp: nowIso,
      });
      this.recordAudit('facilitator', 'REQUESTED_MODIFICATIONS', 'help_request', requestId, req.facilitatorNote);
    } else {
      req.status = 'rejected';
      req.assignedMentorId = undefined;
      req.assignedMentorName = undefined;
      req.rejectionReason = params.note?.trim() || 'Outside the scope of educational prototype career guidance.';
      req.timeline.push({
        id: `tl-${Date.now()}`,
        stage: 'Rejected (Private)',
        actorRole: 'facilitator',
        actorLabel: 'FacilitatorKavita',
        note: req.rejectionReason,
        timestamp: nowIso,
      });
      this.recordAudit('facilitator', 'REJECTED_REQUEST', 'help_request', requestId, `Rejected privately: ${req.rejectionReason}`);
    }

    req.updatedAt = nowIso;
    this.commit();
  }

  public submitMentorGuidance(
    requestId: string,
    mentorId: string,
    params: { draftResponse: string; suggestedResourceIds: string[] }
  ): { ok: boolean; error?: string } {
    const req = this.state.helpRequests.find((r) => r.id === requestId);
    if (!req) return { ok: false, error: 'Request not found.' };
    if (req.assignedMentorId !== mentorId) {
      return { ok: false, error: 'Access denied: this request is not assigned to your mentor profile.' };
    }
    if (params.draftResponse.trim().length < 15) {
      return { ok: false, error: 'Please write constructive guidance (at least 15 characters).' };
    }

    const nowIso = new Date().toISOString();
    req.mentorDraftResponse = params.draftResponse.trim();
    req.suggestedResourceIds = params.suggestedResourceIds;
    req.status = 'mentor_responded';
    req.updatedAt = nowIso;
    req.timeline.push({
      id: `tl-${Date.now()}`,
      stage: 'Mentor Submitted Guidance (Pending Review)',
      actorRole: 'mentor',
      actorLabel: this.getCurrentMentorPersona().fictionalAlias,
      note: 'Draft response submitted for Facilitator safeguarding review (hidden from Young Person until approved).',
      timestamp: nowIso,
    });

    this.recordAudit(
      'mentor',
      'SUBMITTED_MENTOR_DRAFT',
      'help_request',
      requestId,
      `Submitted draft guidance for "${req.title}" into Facilitator review queue.`
    );
    this.commit();
    return { ok: true };
  }

  public facilitatorReviewResponse(
    requestId: string,
    params: {
      decision: 'approve_deliver' | 'return_to_mentor';
      editedResponse?: string;
      attachedResourceIds?: string[];
      followUpDate?: string;
      note?: string;
    }
  ) {
    const req = this.state.helpRequests.find((r) => r.id === requestId);
    if (!req) return;
    const nowIso = new Date().toISOString();

    if (params.decision === 'approve_deliver') {
      const approvedText = (params.editedResponse || req.mentorDraftResponse || '').trim();
      req.approvedResponse = approvedText;
      const mergedResources = Array.from(
        new Set([...(params.attachedResourceIds || []), ...req.suggestedResourceIds])
      ).filter((rid) =>
        this.state.resources.some((r) => r.id === rid && r.approvalStatus === 'approved')
      );
      req.attachedResourceIds = mergedResources;
      req.followUpDate =
        params.followUpDate || new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10);
      req.status = 'guidance_delivered';
      req.facilitatorNote = params.note?.trim() || 'Guidance reviewed and safely delivered.';
      req.progressUpdates.push({
        id: `prog-${Date.now()}`,
        authorRole: 'facilitator',
        note: `Approved guidance delivered. Follow-up check-in set for ${req.followUpDate}.`,
        nextFollowUpDate: req.followUpDate,
        createdAt: nowIso,
      });
      req.timeline.push({
        id: `tl-${Date.now()}`,
        stage: 'Approved Guidance Delivered',
        actorRole: 'facilitator',
        actorLabel: 'FacilitatorKavita',
        note: `Delivered verified guidance with ${mergedResources.length} approved resource(s).`,
        timestamp: nowIso,
      });
      this.recordAudit(
        'facilitator',
        'APPROVED_AND_DELIVERED_GUIDANCE',
        'help_request',
        requestId,
        `Approved and delivered guidance for "${req.title}".`
      );
    } else {
      req.status = 'approved_assigned';
      req.facilitatorNote =
        params.note?.trim() || 'Please revise response to keep guidance supportive and free of unverified external links.';
      req.timeline.push({
        id: `tl-${Date.now()}`,
        stage: 'Response Returned to Mentor',
        actorRole: 'facilitator',
        actorLabel: 'FacilitatorKavita',
        note: req.facilitatorNote,
        timestamp: nowIso,
      });
      this.recordAudit('facilitator', 'RETURNED_RESPONSE_TO_MENTOR', 'help_request', requestId, req.facilitatorNote);
    }

    req.updatedAt = nowIso;
    this.commit();
  }

  public reportSafeguardingConcern(requestId: string, reason: string) {
    const req = this.state.helpRequests.find((r) => r.id === requestId);
    if (!req || !reason.trim()) return;
    const nowIso = new Date().toISOString();
    req.concernReport = { reason: reason.trim(), reportedAt: nowIso };
    req.timeline.push({
      id: `tl-${Date.now()}`,
      stage: 'Safeguarding Concern Flagged',
      actorRole: this.state.activeRole,
      actorLabel: ASIP_PERSONAS[this.state.activeRole].fictionalAlias,
      note: `Flagged concern for Facilitator attention: ${reason.trim()}`,
      timestamp: nowIso,
    });
    this.recordAudit('young_person', 'REPORTED_CONCERN', 'safeguarding', requestId, reason.trim());
    this.commit();
  }

  // ==========================================================================
  // PHASE 3 — TRUSTED RESOURCES & FOLLOW-UP
  // ==========================================================================
  public getResourcesForRole(role: AsipRole = this.state.activeRole): AsipTrustedResource[] {
    if (role === 'facilitator') {
      return this.state.resources;
    }
    return this.state.resources.filter((r) => r.approvalStatus === 'approved');
  }

  public addOrSuggestResource(params: {
    title: string;
    description: string;
    category: AsipResourceCategory;
    fictionalSource: string;
    urlPreview?: string;
    suggestedByRole: AsipRole;
  }): AsipTrustedResource {
    const nowIso = new Date().toISOString();
    const isFacilitator = params.suggestedByRole === 'facilitator';
    const resource: AsipTrustedResource = {
      id: `res-${Date.now()}`,
      title: params.title.trim(),
      description: params.description.trim(),
      category: params.category,
      fictionalSource: params.fictionalSource.trim(),
      reviewDate: nowIso.slice(0, 10),
      approvalStatus: isFacilitator ? 'approved' : 'pending_review',
      approvedByFacilitator: isFacilitator ? 'FacilitatorKavita' : undefined,
      suggestedByRole: params.suggestedByRole,
      urlPreview: params.urlPreview?.trim() || 'dreamconnect.edu.example/guides/resource',
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    this.state.resources.unshift(resource);
    this.recordAudit(
      params.suggestedByRole,
      isFacilitator ? 'ADDED_APPROVED_RESOURCE' : 'SUGGESTED_RESOURCE_FOR_REVIEW',
      'resource',
      resource.id,
      `${isFacilitator ? 'Added & approved' : 'Suggested'} resource "${resource.title}".`
    );
    this.commit();
    return resource;
  }

  public moderateResource(resourceId: string, status: AsipResourceStatus, note?: string) {
    const nowIso = new Date().toISOString();
    this.state.resources = this.state.resources.map((r) =>
      r.id === resourceId
        ? {
            ...r,
            approvalStatus: status,
            approvedByFacilitator: status === 'approved' ? 'FacilitatorKavita' : r.approvedByFacilitator,
            facilitatorNotes: note?.trim() || r.facilitatorNotes,
            reviewDate: nowIso.slice(0, 10),
            updatedAt: nowIso,
          }
        : r
    );
    this.recordAudit('facilitator', `RESOURCE_${status.toUpperCase()}`, 'resource', resourceId, `Set resource status to ${status}.`);
    this.commit();
  }

  public updateResource(
    resourceId: string,
    updates: Partial<Pick<AsipTrustedResource, 'title' | 'description' | 'category' | 'fictionalSource'>>
  ) {
    this.state.resources = this.state.resources.map((r) =>
      r.id === resourceId ? { ...r, ...updates, updatedAt: new Date().toISOString() } : r
    );
    this.recordAudit('facilitator', 'UPDATED_RESOURCE', 'resource', resourceId, 'Updated resource details.');
    this.commit();
  }

  public toggleBookmarkResource(resourceId: string) {
    const exists = this.state.bookmarkedResourceIds.includes(resourceId);
    this.state.bookmarkedResourceIds = exists
      ? this.state.bookmarkedResourceIds.filter((id) => id !== resourceId)
      : [...this.state.bookmarkedResourceIds, resourceId];
    this.commit();
  }

  public attachResourceToRequest(requestId: string, resourceId: string) {
    const req = this.state.helpRequests.find((r) => r.id === requestId);
    const res = this.state.resources.find((r) => r.id === resourceId && r.approvalStatus === 'approved');
    if (!req || !res) return;
    if (!req.attachedResourceIds.includes(resourceId)) {
      req.attachedResourceIds = [...req.attachedResourceIds, resourceId];
      req.updatedAt = new Date().toISOString();
      this.recordAudit('facilitator', 'ATTACHED_RESOURCE_TO_REQUEST', 'resource', resourceId, `Attached "${res.title}" to request "${req.title}".`);
      this.commit();
    }
  }

  public recordSampleOutcome(requestId: string, outcome: string, date?: string) {
    const role = this.state.activeRole;
    if (role !== 'young_person' && role !== 'facilitator') return false;
    if (!FOLLOW_UP_OUTCOMES.some(option => option === outcome)) return false;
    const request = this.getRequestsForRole(role).find(item => item.id === requestId);
    if (!request || !['guidance_delivered', 'follow_up', 'reopened'].includes(request.status)) return false;
    this.recordFollowUpUpdate(requestId, {
      note: outcome,
      authorRole: role,
      nextFollowUpDate: role === 'facilitator' ? date : undefined,
    });
    return true;
  }

  public recordFollowUpUpdate(
    requestId: string,
    params: { note: string; nextFollowUpDate?: string; authorRole?: AsipRole }
  ) {
    const req = this.state.helpRequests.find((r) => r.id === requestId);
    if (!req || !params.note.trim()) return;
    const nowIso = new Date().toISOString();
    if (req.status === 'guidance_delivered') {
      req.status = 'follow_up';
    }
    if (params.nextFollowUpDate) {
      req.followUpDate = params.nextFollowUpDate;
    }
    req.progressUpdates.push({
      id: `prog-${Date.now()}`,
      authorRole: params.authorRole || this.state.activeRole,
      note: params.note.trim(),
      nextFollowUpDate: params.nextFollowUpDate,
      createdAt: nowIso,
    });
    req.timeline.push({
      id: `tl-${Date.now()}`,
      stage: 'Follow-Up Recorded',
      actorRole: params.authorRole || this.state.activeRole,
      actorLabel: ASIP_PERSONAS[params.authorRole || this.state.activeRole].fictionalAlias,
      note: params.note.trim(),
      timestamp: nowIso,
    });
    req.updatedAt = nowIso;
    this.recordAudit(params.authorRole || this.state.activeRole, 'RECORDED_FOLLOW_UP', 'help_request', requestId, params.note.trim());
    this.commit();
  }

  public submitRequestFeedback(requestId: string, helpful: boolean, comment: string) {
    const req = this.state.helpRequests.find((r) => r.id === requestId);
    if (!req) return;
    const nowIso = new Date().toISOString();
    req.feedback = { helpful, comment: comment.trim(), submittedAt: nowIso };
    req.timeline.push({
      id: `tl-${Date.now()}`,
      stage: helpful ? 'Feedback: Helpful' : 'Feedback: Needs More Support',
      actorRole: 'young_person',
      actorLabel: req.fictionalAlias,
      note: comment.trim() || (helpful ? 'Marked guidance as helpful.' : 'Requested clearer follow-up.'),
      timestamp: nowIso,
    });
    req.updatedAt = nowIso;
    this.recordAudit('young_person', 'SUBMITTED_FEEDBACK', 'help_request', requestId, `Marked ${helpful ? 'Helpful' : 'Not Helpful'}: ${comment.trim()}`);
    this.commit();
  }

  public requestFurtherSupport(requestId: string, details: string) {
    const req = this.state.helpRequests.find((r) => r.id === requestId);
    if (!req || !details.trim()) return;
    const nowIso = new Date().toISOString();
    req.furtherSupportRequested = details.trim();
    req.status = req.status === 'resolved' ? 'reopened' : 'follow_up';
    req.timeline.push({
      id: `tl-${Date.now()}`,
      stage: 'Additional Support Requested',
      actorRole: 'young_person',
      actorLabel: req.fictionalAlias,
      note: details.trim(),
      timestamp: nowIso,
    });
    req.updatedAt = nowIso;
    this.recordAudit('young_person', 'REQUESTED_ADDITIONAL_SUPPORT', 'help_request', requestId, details.trim());
    this.commit();
  }

  public closeRequest(requestId: string, resolutionNote?: string) {
    const req = this.state.helpRequests.find((r) => r.id === requestId);
    if (!req) return;
    const nowIso = new Date().toISOString();
    req.status = 'resolved';
    req.closedAt = nowIso;
    req.updatedAt = nowIso;
    req.timeline.push({
      id: `tl-${Date.now()}`,
      stage: 'Resolved / Closed by Facilitator',
      actorRole: 'facilitator',
      actorLabel: 'FacilitatorKavita',
      note: resolutionNote?.trim() || 'Follow-up complete and closed with learner confirmation.',
      timestamp: nowIso,
    });
    this.recordAudit('facilitator', 'CLOSED_REQUEST', 'help_request', requestId, resolutionNote?.trim() || `Closed "${req.title}".`);
    this.commit();
  }

  public reopenRequest(requestId: string, reason: string) {
    const req = this.state.helpRequests.find((r) => r.id === requestId);
    if (!req) return;
    const nowIso = new Date().toISOString();
    req.status = 'reopened';
    req.closedAt = undefined;
    req.updatedAt = nowIso;
    req.timeline.push({
      id: `tl-${Date.now()}`,
      stage: 'Reopened for Follow-Up',
      actorRole: this.state.activeRole,
      actorLabel: ASIP_PERSONAS[this.state.activeRole].fictionalAlias,
      note: reason.trim() || 'Reopened unresolved follow-up.',
      timestamp: nowIso,
    });
    this.recordAudit(this.state.activeRole, 'REOPENED_REQUEST', 'help_request', requestId, reason.trim() || `Reopened "${req.title}".`);
    this.commit();
  }
}

export const asipStore = new AsipSimulationStore();
