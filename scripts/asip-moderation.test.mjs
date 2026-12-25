// Node 24: node --test scripts/asip-moderation.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { AsipSimulationStore } from '../src/services/asipStore.ts';

const sample = {
  fictionalAlias: 'DemoLearner', category: 'Resume & portfolio feedback',
  title: 'First CV project',
  question: 'How can I describe a class booking app in one CV bullet without work experience?',
  consentAccepted: true, voluntaryConfirmed: true,
};
const approval = {
  decision: 'approve_assign', assignedMentorId: 'asip-mentor-01',
  sanitizedQuestion: 'How can a learner describe a class booking app in one CV bullet?',
  note: 'Private review note', redactionNotes: 'Internal review only',
};
function setup() {
  const db = new AsipSimulationStore();
  const { request } = db.submitHelpRequest(sample);
  const read = id => db.getRequestsForRole('mentor', 'asip-mentor-0' + id).find(r => r.id === request.id);
  return { db, request, read, review: data => db.facilitatorReviewRequest(request.id, data) };
}
test('Both consent choices are required', () => {
  const db = new AsipSimulationStore();
  for (const flag of ['voluntaryConfirmed','consentAccepted']) {
    assert.equal(db.submitHelpRequest({...sample,[flag]:false}).ok,false);
  }
});
test('Only the facilitator can approve and only one mentor receives the reviewed summary', () => {
  const { db, request, read, review } = setup();
  assert.equal(request.status,'pending_review');
  assert.equal(read(1),undefined);
  assert.equal(read(2),undefined);
  assert.equal(review(approval),false);
  db.setActiveRole('mentor');
  assert.equal(review(approval),false);
  db.setActiveRole('facilitator');
  assert.equal(review(approval),true);
  assert.equal(read(1).status,'approved_assigned');
  assert.equal(read(1).sanitizedQuestion,approval.sanitizedQuestion);
  for (const privateText of [sample.title,sample.question,sample.fictionalAlias,approval.note,approval.redactionNotes]) {
    assert.ok(!JSON.stringify(read(1)).includes(privateText));
  }
  assert.equal(read(2),undefined);
});
test('No default assignment and no blank or flagged summary', () => {
  const { db, read, review } = setup();
  db.setActiveRole('facilitator');
  for (const patch of [{assignedMentorId:''},{assignedMentorId:'unknown'},{sanitizedQuestion:' '},
    {sanitizedQuestion:'Please reply to demo@example.invalid'}]) {
    assert.equal(review({...approval,...patch}),false);
  }
  assert.equal(read(1),undefined);
  assert.equal(read(2),undefined);
});
test('A rejected request remains private', () => {
  const { db, request, read, review } = setup();
  db.setActiveRole('facilitator');
  review({decision:'reject'});
  assert.equal(request.status,'rejected');
  assert.equal(review(approval),false);
  assert.equal(read(1),undefined);
  assert.equal(read(2),undefined);
});
test('A revision requires resubmission and a fresh decision', () => {
  const { db, request, read, review } = setup();
  db.setActiveRole('facilitator');
  review({decision:'request_changes'});
  assert.equal(request.status,'changes_requested');
  assert.equal(review(approval),false);
  db.setActiveRole('young_person');
  db.editHelpRequest(request.id,{title:sample.title,question:approval.sanitizedQuestion});
  assert.equal(request.status,'pending_review');
  assert.equal(read(1),undefined);
  assert.equal(read(2),undefined);
  db.setActiveRole('facilitator');
  assert.equal(review(approval),true);
  assert.ok(read(1));
  assert.equal(read(2),undefined);
});
