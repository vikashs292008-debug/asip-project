// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { asipStore, AsipSimulationStore } from '../services/asipStore';

/**
 * Automated verification suite for the 20 mandatory ASIP Task 3 scenarios:
 * Phase 1 (Monthly Digest), Phase 2 (Moderated Help Requests), Phase 3 (Trusted Resources & Follow-up),
 * role visibility isolation, demo reset, and persistence across page refresh.
 */
describe('ASIP Task 3 Safeguarding & Workflow Verification (20 Scenarios)', () => {
  beforeEach(() => {
    if (typeof localStorage !== 'undefined') {
      localStorage.clear();
    }
    asipStore.resetDemo();
  });

  it('Scenarios 1–4: Facilitator creates draft (hidden from student), publishes digest, and student views it', () => {
    // 1. Facilitator creates a digest draft
    const draft = asipStore.createDigest({
      title: 'January Career Prep Edition (Draft)',
      monthLabel: 'January Edition',
      summary: 'Curated fictional scholarships and communication workshops.',
      publishImmediately: false,
    });
    expect(draft.status).toBe('draft');
    expect(asipStore.getDigestsForRole('facilitator').some((d) => d.id === draft.id)).toBe(true);

    // 2. Student (and alumni mentor) cannot access unpublished draft
    expect(asipStore.getDigestsForRole('young_person').some((d) => d.id === draft.id)).toBe(false);
    expect(asipStore.getDigestsForRole('mentor').some((d) => d.id === draft.id)).toBe(false);

    // 3. Facilitator publishes the digest
    asipStore.publishDigest(draft.id);

    // 4. Student views the published digest
    const studentVisible = asipStore.getDigestsForRole('young_person');
    const published = studentVisible.find((d) => d.id === draft.id);
    expect(published).toBeDefined();
    expect(published?.status).toBe('published');
  });

  it('Scenarios 5–9: Student submits pending request (hidden from mentors), Facilitator approves/assigns to Mentor 1 (hidden from Mentor 2)', () => {
    // 5. Student submits fictional help request
    const submitRes = asipStore.submitHelpRequest({
      fictionalAlias: 'HorizonLearner24',
      category: 'Technical interview prep',
      title: 'Preparing for my first technical interview calmly',
      question: 'My phone is 9876500000. How do I explain a team bug I fixed?',
      consentAccepted: true,
      voluntaryConfirmed: true,
    });
    expect(submitRes.ok).toBe(true);
    const req = submitRes.request!;
    expect(req.status).toBe('pending_review');
    expect(req.sensitiveFlagsDetected.length).toBeGreaterThan(0);

    // 6. Mentor cannot see the pending request
    expect(asipStore.getRequestsForRole('mentor', 'asip-mentor-01').some((r) => r.id === req.id)).toBe(false);
    expect(asipStore.getRequestsForRole('mentor', 'asip-mentor-02').some((r) => r.id === req.id)).toBe(false);

    // 7. Facilitator approves, redacts sensitive details, and assigns verified Mentor 1
    asipStore.setActiveRole('facilitator');
    asipStore.facilitatorReviewRequest(req.id, {
      decision: 'approve_assign',
      sanitizedQuestion: 'How do I calmly explain a bug fix from my college team project during my first interview?',
      redactionNotes: 'Redacted phone number prior to mentor sharing.',
      assignedMentorId: 'asip-mentor-01',
    });

    // 8. Assigned mentor receives approved & sanitized request
    const mentor1List = asipStore.getRequestsForRole('mentor', 'asip-mentor-01');
    const assigned = mentor1List.find((r) => r.id === req.id);
    expect(assigned).toBeDefined();
    expect(assigned?.originalQuestion).not.toContain('9876500000');

    // 9. Unassigned mentor cannot access it
    const mentor2List = asipStore.getRequestsForRole('mentor', 'asip-mentor-02');
    expect(mentor2List.some((r) => r.id === req.id)).toBe(false);
    const unauthorizedWrite = asipStore.submitMentorGuidance(req.id, 'asip-mentor-02', {
      draftResponse: 'Attempting unauthorized mentor submission on unassigned thread.',
      suggestedResourceIds: [],
    });
    expect(unauthorizedWrite.ok).toBe(false);
  });

  it('Scenarios 10–13: Mentor submits guidance (hidden from student until Facilitator approves & delivers)', () => {
    const { request } = asipStore.submitHelpRequest({
      fictionalAlias: 'HorizonLearner24',
      category: 'Career exploration',
      title: 'Choosing starter open-source contributions',
      question: 'How do students begin contributing to documentation or beginner issues safely?',
      consentAccepted: true,
      voluntaryConfirmed: true,
    });
    asipStore.setActiveRole('facilitator');
    asipStore.facilitatorReviewRequest(request!.id, {
      decision: 'approve_assign',
      sanitizedQuestion: 'How can a student safely start contributing to open-source documentation?',
      assignedMentorId: 'asip-mentor-01',
    });

    asipStore.setActiveRole('mentor', 'asip-mentor-01');
    // 10. Mentor submits guidance
    const mentorRes = asipStore.submitMentorGuidance(request!.id, 'asip-mentor-01', {
      draftResponse: 'Start with documentation fixes, reproduce one small bug locally, and read CONTRIBUTING notes carefully.',
      suggestedResourceIds: ['res-1'],
    });
    expect(mentorRes.ok).toBe(true);

    // 11. Student cannot see unapproved guidance
    const studentViewBefore = asipStore.getRequestsForRole('young_person').find((r) => r.id === request!.id);
    expect(studentViewBefore?.status).toBe('mentor_responded');
    expect(studentViewBefore?.approvedResponse).toBeUndefined();
    expect(studentViewBefore?.mentorDraftResponse).toBeUndefined();

    // 12. Facilitator approves the response
    asipStore.facilitatorReviewResponse(request!.id, {
      decision: 'approve_deliver',
      followUpDate: '2027-02-01',
    });

    // 13. Student receives approved response
    const studentViewAfter = asipStore.getRequestsForRole('young_person').find((r) => r.id === request!.id);
    expect(studentViewAfter?.status).toBe('guidance_delivered');
    expect(studentViewAfter?.approvedResponse).toContain('documentation fixes');
  });

  it('Scenarios 14–17: Facilitator approves suggested resource, student accesses it, submits feedback, and facilitator closes follow-up', () => {
    // 14. Facilitator approves a suggested resource (pending resources hidden before approval)
    const suggested = asipStore.addOrSuggestResource({
      title: 'Fictional Accessible Portfolios Checklist',
      description: 'Guide for keyboard-friendly, clear web portfolios.',
      category: 'Technical skills',
      fictionalSource: 'MentorRohan (Fictional Draft)',
      suggestedByRole: 'mentor',
    });
    expect(suggested.approvalStatus).toBe('pending_review');
    expect(asipStore.getResourcesForRole('young_person').some((r) => r.id === suggested.id)).toBe(false);

    asipStore.moderateResource(suggested.id, 'approved', 'Reviewed for clarity and tone.');

    // 15. Student accesses approved resource
    const approvedResource = asipStore.getResourcesForRole('young_person').find((r) => r.id === suggested.id);
    expect(approvedResource).toBeDefined();
    expect(approvedResource?.approvedByFacilitator).toBe('FacilitatorKavita');

    // Attach resource & run feedback + follow-up + close
    asipStore.attachResourceToRequest('req-asip-01', suggested.id);

    // 16. Student submits feedback
    asipStore.submitRequestFeedback('req-asip-01', true, 'The checklist helped me organize my mini-project!');
    const afterFeedback = asipStore.getRequestsForRole('young_person').find((r) => r.id === 'req-asip-01');
    expect(afterFeedback?.feedback?.helpful).toBe(true);

    // 17. Facilitator records follow-up and closes request
    asipStore.recordFollowUpUpdate('req-asip-01', {
      note: 'Learner confirmed updated portfolio and readiness for review.',
      authorRole: 'facilitator',
    });
    asipStore.closeRequest('req-asip-01', 'Resolved after positive learner follow-up.');
    const closed = asipStore.getRequestsForRole('young_person').find((r) => r.id === 'req-asip-01');
    expect(closed?.status).toBe('resolved');
    expect(closed?.closedAt).toBeDefined();
  });

  it('Scenario 18: Rejected requests remain strictly private from mentors', () => {
    const { request } = asipStore.submitHelpRequest({
      fictionalAlias: 'HorizonLearner24',
      category: 'Career exploration',
      title: 'Off-topic personal commercial solicitation test',
      question: 'Please review a commercial side venture unrelated to campus mentorship.',
      consentAccepted: true,
      voluntaryConfirmed: true,
    });

    asipStore.setActiveRole('facilitator');
    asipStore.facilitatorReviewRequest(request!.id, {
      decision: 'reject',
      note: 'Outside the educational prototype scope.',
    });

    expect(asipStore.getRequestsForRole('mentor', 'asip-mentor-01').some((r) => r.id === request!.id)).toBe(false);
    expect(asipStore.getRequestsForRole('mentor', 'asip-mentor-02').some((r) => r.id === request!.id)).toBe(false);
    const ypView = asipStore.getRequestsForRole('young_person').find((r) => r.id === request!.id);
    expect(ypView?.status).toBe('rejected');
    expect(ypView?.rejectionReason).toContain('Outside the educational');
  });

  it('Scenarios 19–20: State persists across simulated page refresh and Reset Demo restores clean seed', () => {
    const createdDigest = asipStore.createDigest({
      title: 'Persisted Reload Digest',
      monthLabel: 'February Edition',
      summary: 'Verifying localStorage persistence across reload.',
      publishImmediately: true,
    });

    const { request } = asipStore.submitHelpRequest({
      fictionalAlias: 'HorizonLearner24',
      category: 'Communication & confidence',
      title: 'Persisted reload question',
      question: 'How do I write a polite follow-up note after a workshop?',
      consentAccepted: true,
      voluntaryConfirmed: true,
    });

    // 20. Simulate browser page refresh by constructing a fresh store instance reading localStorage
    const reloadedStore = new AsipSimulationStore();
    expect(reloadedStore.getDigestsForRole('young_person').some((d) => d.id === createdDigest.id)).toBe(true);
    expect(reloadedStore.getRequestsForRole('young_person').some((r) => r.id === request!.id)).toBe(true);

    // 19. Demo reset restores initial fictional data
    asipStore.resetDemo();
    expect(asipStore.getDigestsForRole('young_person').some((d) => d.id === createdDigest.id)).toBe(false);
    expect(asipStore.getRequestsForRole('young_person').some((r) => r.id === request!.id)).toBe(false);
    expect(asipStore.getState().digests.length).toBe(4);
    expect(asipStore.getState().helpRequests.length).toBe(3);
  });
});
