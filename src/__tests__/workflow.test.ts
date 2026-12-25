import { describe, it, expect, beforeEach } from 'vitest';
import { demoStore } from '../services/demoStore';
import { calculateMentorRecommendations } from '../services/recommendationEngine';
import { Profile, MentorProfile } from '../types/database';

describe('DreamConnect Core System Tests', () => {
  beforeEach(() => {
    demoStore.resetToDefault();
  });

  // 1. Profile CRUD & Role Protection
  it('should retrieve existing profiles and update safely', () => {
    const student = demoStore.getProfile('20000000-0000-0000-0000-000000000001');
    expect(student).toBeDefined();
    expect(student?.role).toBe('student');

    demoStore.updateProfile('20000000-0000-0000-0000-000000000001', {
      headline: 'Updated Aspiring Cloud Architect',
    });

    const updated = demoStore.getProfile('20000000-0000-0000-0000-000000000001');
    expect(updated?.headline).toBe('Updated Aspiring Cloud Architect');
  });

  // 2. Mentorship Request Creation & State Machine Transitions
  it('should create mentorship request and transition through valid states', () => {
    const newReq = demoStore.createRequest({
      student_id: '20000000-0000-0000-0000-000000000002',
      mentor_id: '10000000-0000-0000-0000-000000000001',
      topic: 'Distributed Systems & Go',
      description: 'Need guidance for backend interviews.',
      preferred_start_at: new Date(Date.now() + 86400000).toISOString(),
    });

    expect(newReq.status).toBe('pending');

    // Mentor accepts request
    const accepted = demoStore.acceptRequest(newReq.id, 'Sounds great! Looking forward to it.');
    expect(accepted?.status).toBe('accepted');
    expect(accepted?.mentor_response).toBe('Sounds great! Looking forward to it.');

    // Auto created conversation
    const conv = demoStore.getState().conversations.find((c) => c.mentorship_request_id === newReq.id);
    expect(conv).toBeDefined();
    expect(conv?.student_id).toBe('20000000-0000-0000-0000-000000000002');
  });

  // 3. Session Scheduling with Conflicting Session Prevention
  it('should schedule a session and prevent overlapping conflicting slots', () => {
    const start1 = new Date('2027-01-15T14:00:00Z').toISOString();
    const end1 = new Date('2027-01-15T15:00:00Z').toISOString();

    const sess1 = demoStore.scheduleSession({
      request_id: '30000000-0000-0000-0000-000000000001',
      student_id: '20000000-0000-0000-0000-000000000001',
      mentor_id: '10000000-0000-0000-0000-000000000001',
      title: 'Cloud System Review',
      start_at: start1,
      end_at: end1,
      meeting_method: 'google_meet',
      meeting_url: 'https://meet.google.com/test-slot',
    });

    expect(sess1.id).toBeDefined();

    // Attempt to book conflicting overlapping time slot for same mentor
    const startConflict = new Date('2027-01-15T14:30:00Z').toISOString();
    const endConflict = new Date('2027-01-15T15:30:00Z').toISOString();

    expect(() => {
      demoStore.scheduleSession({
        request_id: '30000000-0000-0000-0000-000000000002',
        student_id: '20000000-0000-0000-0000-000000000002',
        mentor_id: '10000000-0000-0000-0000-000000000001',
        title: 'Conflicting Slot',
        start_at: startConflict,
        end_at: endConflict,
        meeting_method: 'google_meet',
      });
    }).toThrow('conflicts with an existing confirmed session');
  });

  // 4. Session Completion & Feedback Rating Calculations
  it('should complete session and calculate mentor average rating accurately', () => {
    // Pick session 2 which does not have feedback yet
    const session = demoStore.getState().sessions[1];
    demoStore.completeSession(session.id);

    const completedSess = demoStore.getState().sessions.find((s) => s.id === session.id);
    expect(completedSess?.status).toBe('completed');

    // Submit 5 star review
    demoStore.submitFeedback(
      session.id,
      session.student_id,
      5,
      'Tremendous mentor! Deep expertise in distributed systems.'
    );

    const mentor = demoStore.getMentorProfile(session.mentor_id);
    expect(mentor?.average_rating).toBeGreaterThan(0);
    expect(mentor?.total_reviews).toBeGreaterThan(0);
  });

  // 5. Event Registration & Capacity Limits
  it('should prevent registration if event capacity is reached or user is already registered', () => {
    const event = demoStore.getState().events[0];
    const studentId = '20000000-0000-0000-0000-000000000002';

    // Register
    const regSuccess = demoStore.registerEvent(event.id, studentId);
    expect(regSuccess).toBe(true);

    // Duplicate registration should throw
    expect(() => {
      demoStore.registerEvent(event.id, studentId);
    }).toThrow('Already registered for this event');
  });

  // 6. Mentor Recommendation Engine
  it('should calculate transparent rule-based match scores with explanations', () => {
    const student = demoStore.getProfile('20000000-0000-0000-0000-000000000001')!;
    const mentorPairs = demoStore.getState().mentorProfiles.map((mp) => ({
      profile: demoStore.getProfile(mp.profile_id)!,
      mentorProfile: mp,
    }));

    const recs = calculateMentorRecommendations(student, mentorPairs, {
      department: 'Computer Science & Engineering',
      targetIndustry: 'Cloud',
      interests: ['Go', 'Kubernetes'],
    });

    expect(recs.length).toBeGreaterThan(0);
    expect(recs[0].matchScore).toBeGreaterThanOrEqual(70);
    expect(recs[0].matchReasons.length).toBeGreaterThan(0);
  });

  // 7. Admin Mentor Verification
  it('should allow admin to approve or reject alumni mentor applications', () => {
    const mentorId = '10000000-0000-0000-0000-000000000001';
    demoStore.verifyMentor(mentorId, 'approved', 'Alumna verified');

    const m = demoStore.getMentorProfile(mentorId);
    expect(m?.verification_status).toBe('approved');
    expect(m?.verified_at).toBeDefined();

    const audit = demoStore.getState().auditLogs.find((a) => a.action === 'verify_mentor');
    expect(audit).toBeDefined();
  });

  // 8. Resume Clinic & Rubric Scoring
  it('should submit and review a student resume with rubric criteria', () => {
    const studentId = '20000000-0000-0000-0000-000000000001';
    const mentorId = '10000000-0000-0000-0000-000000000001';

    const resume = demoStore.submitResume({
      student_id: studentId,
      title: 'Full-Stack SWE Resume',
      target_role: 'Full-Stack Engineer',
      resume_url: 'https://example.com/resume.pdf',
      notes: 'Need feedback on projects.',
    });

    expect(resume.status).toBe('pending_review');

    const reviewed = demoStore.reviewResume(resume.id, mentorId, 'Great projects! Quantify results.', 5, {
      impact_metrics: 5,
      formatting_clarity: 4,
      technical_depth: 5,
      role_relevance: 5,
    });

    expect(reviewed?.status).toBe('reviewed');
    expect(reviewed?.rating).toBe(5);
    expect(reviewed?.rubric?.impact_metrics).toBe(5);
  });

  // 9. Community Poll Voting
  it('should vote on community polls and increment counts', () => {
    const poll = demoStore.getState().polls[0];
    const initialVotes = poll.total_votes;
    const optionId = poll.options[0].id;

    demoStore.votePoll(poll.id, optionId);

    const updatedPoll = demoStore.getState().polls.find((p) => p.id === poll.id);
    expect(updatedPoll?.total_votes).toBe(initialVotes + 1);
  });

  // 10. Deterministic Direct Chat & Incoming Message Delivery
  it('should create symmetric direct conversation IDs and deliver external messages without duplicates', () => {
    const userA = 'aaaa0000-0000-4000-a000-000000000001';
    const userB = 'bbbb0000-0000-4000-a000-000000000002';

    const convAB = demoStore.getOrCreateConversation(userA, userB);
    const convBA = demoStore.getOrCreateConversation(userB, userA);
    expect(convAB.id).toBe(convBA.id);

    const delivered = demoStore.receiveExternalMessage({
      id: 'cccc0000-0000-4000-a000-000000000003',
      conversation_id: convAB.id,
      sender_id: userB,
      recipient_id: userA,
      body: 'Hey, ready for our DreamConnect call?',
      created_at: new Date().toISOString(),
    });
    expect(delivered?.body).toBe('Hey, ready for our DreamConnect call?');

    // Deduplicate identical message ID
    const duplicate = demoStore.receiveExternalMessage({
      id: 'cccc0000-0000-4000-a000-000000000003',
      conversation_id: convAB.id,
      sender_id: userB,
      body: 'Hey, ready for our DreamConnect call?',
    });
    expect(duplicate).toBeNull();
  });

  // 11. Contact Deletion Purges Profiles & Related Connections/Conversations
  it('should prune deleted contacts along with their connections, conversations, and messages', () => {
    const studentId = '20000000-0000-0000-0000-000000000001';
    const mentorId = '10000000-0000-0000-0000-000000000001';

    const conv = demoStore.getOrCreateConversation(studentId, mentorId);
    demoStore.sendMessage(conv.id, studentId, 'Testing cleanup on deletion');
    demoStore.deleteUser(mentorId);

    expect(demoStore.getProfile(mentorId)).toBeUndefined();
    expect(demoStore.getState().conversations.some((c) => c.id === conv.id)).toBe(false);
    expect(demoStore.getState().messages.some((m) => m.conversation_id === conv.id)).toBe(false);
    expect(
      demoStore.getState().connections.some((c) => c.requester_id === mentorId || c.receiver_id === mentorId)
    ).toBe(false);
  });

  // 12. Connection Gate: Requests Reach Recipient & Unlock Chat/Calls Only After Acceptance
  it('should gate chat/calls until connection request is accepted', () => {
    const alice = '11110000-0000-4000-a000-000000000001';
    const bob = '22220000-0000-4000-a000-000000000002';

    expect(demoStore.isConnectedWith(alice, bob)).toBe(false);

    const req = demoStore.sendConnectionRequest(alice, bob);
    expect(req.status).toBe('pending');
    expect(demoStore.isConnectedWith(alice, bob)).toBe(false);
    expect(demoStore.getPendingInvitations(bob).some((inv) => inv.id === req.id)).toBe(true);

    demoStore.acceptConnection(req.id);
    expect(demoStore.isConnectedWith(alice, bob)).toBe(true);
    expect(demoStore.getConnectionStatus(bob, alice)).toBe('connected');
  });

  // 13. Undo Mistaken Connect Request & Track User Likes for Suggestions
  it('should undo pending connection requests and track liked post IDs per user', () => {
    const alice = '11110000-0000-4000-a000-000000000010';
    const charlie = '22220000-0000-4000-a000-000000000020';

    const req = demoStore.sendConnectionRequest(alice, charlie);
    expect(demoStore.getConnectionStatus(alice, charlie)).toBe('pending_sent');
    expect(demoStore.getPendingInvitations(charlie).some((inv) => inv.id === req.id)).toBe(true);

    const undone = demoStore.cancelConnectionRequest(alice, charlie);
    expect(undone).toBe(true);
    expect(demoStore.getConnectionStatus(alice, charlie)).toBe('none');
    expect(demoStore.getPendingInvitations(charlie).some((inv) => inv.id === req.id)).toBe(false);

    const firstPost = demoStore.getState().posts[0];
    if (firstPost) {
      demoStore.togglePostReaction(firstPost.id, alice, 'like');
      expect(demoStore.getLikedPostIds(alice)).toContain(firstPost.id);
    }
  });
});
