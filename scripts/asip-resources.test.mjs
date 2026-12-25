// Run with Node 24: node --test scripts/asip-resources.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { AsipSimulationStore, FOLLOW_UP_OUTCOMES, matchesResource } from '../src/services/asipStore.ts';

test('Find practical guidance by category and topic without opening a request', () => {
  const store = new AsipSimulationStore();
  const before = store.getRequestsForRole().length;
  const guides = store.getResourcesForRole();
  assert.ok(guides.some(r => matchesResource(r, '  TEAMWORK interview ') && r.description.includes('STAR')));
  assert.ok(guides.some(r => matchesResource(r, 'résumé project')));
  assert.equal(store.getRequestsForRole().length, before);
});

test('Suggested guides stay hidden until approval and disappear on archive', () => {
  const store = new AsipSimulationStore();
  store.setActiveRole('mentor');
  const { id } = store.addOrSuggestResource({
    title: 'Practice plan', description: 'Prepare one answer.', category: 'Interview preparation',
    fictionalSource: 'Demo desk', suggestedByRole: 'mentor',
  });
  const visible = () => store.getResourcesForRole('young_person').some(r => r.id === id);
  assert.equal(visible(), false);
  store.setActiveRole('facilitator');
  store.moderateResource(id, 'approved');
  assert.equal(visible(), true);
  store.moderateResource(id, 'archived');
  assert.equal(visible(), false);
});

test('Record a preset outcome without accepting personal text or learner scheduling', () => {
  const store = new AsipSimulationStore();
  const request = store.getRequestsForRole().find(r => r.status === 'guidance_delivered');
  const outcome = FOLLOW_UP_OUTCOMES[1];
  assert.equal(store.recordSampleOutcome(request.id, 'Unlisted free text'), false);
  assert.equal(store.recordSampleOutcome(request.id, outcome, '2030-01-02'), true);
  const updated = store.getRequestsForRole('facilitator').find(r => r.id === request.id);
  assert.equal(updated.progressUpdates.at(-1).note, outcome);
  assert.equal(updated.status, 'follow_up');
  assert.notEqual(updated.followUpDate, '2030-01-02');
  store.setActiveRole('mentor');
  assert.equal(store.recordSampleOutcome(request.id, outcome), false);
  store.setActiveRole('facilitator');
  store.closeRequest(request.id, 'Done');
  assert.equal(store.recordSampleOutcome(request.id, outcome), false);
});
