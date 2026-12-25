# DreamConnect | Trusted resources and mentoring follow-up

**ASIP Task 3 · TECH VORTEX · Phase 3 · Simulation only**

All guides, interactions and roles are fictional. The browser stores demo state locally. Anyone can switch roles. Do not enter personal data.

## Find guidance without a chat

On the PR branch, run `npm install` and `npm run dev`. Open `/asip/resources` on the local server in a fresh browser profile to load the sample library without clearing existing work. Choose **Young Person** and leave the category on **All**. Search for one phrase below. Read the answer on the card without contacting a mentor.

| Search | Approved sample | Practical advice on the card |
| --- | --- | --- |
| teamwork interview | res-2 · Interview FAQ | Describe the situation, task, action and result. Practise for 90 seconds without naming anyone. |
| résumé project | res-3 · Project example | Start with an action verb, name the tool and explain the result. Example: Built a booking form in React and fixed two validation errors. |
| scholarships | res-4 · Checklist | Check eligibility, list required documents and plan a review two days before the deadline. Do not upload documents. |

[Sample records and review status](https://github.com/vikashs292008-debug/asip-project/blob/3007b6623b47c52c60d70dbaa4c48df302992a51/src/services/asipStore.ts#L298-L339) · [Search and cards](https://github.com/vikashs292008-debug/asip-project/blob/3007b6623b47c52c60d70dbaa4c48df302992a51/src/components/asip/AsipResourcesFollowupModule.tsx#L201-L270)

## Who controls the information?

| Simulated role | Actions and limits |
| --- | --- |
| Young person | Reads approved guides, suggests resources for review and records a preset update on their own eligible request. |
| Alumni mentor | Suggests resources. Sees assigned requests after facilitator approval with the sanitised question. Cannot record an outcome through the preset action. |
| Facilitator | Adds approved guides, reviews suggestions, approves, rejects or archives them, reviews requests and replies, schedules check-ins and controls closure. |

**Check the publication rule.** Suggest a fictional guide as a mentor. Switch to Young Person and verify it is absent. Approve it as Facilitator, then check that it appears for the learner. Archive it and check that it disappears.

[Request visibility](https://github.com/vikashs292008-debug/asip-project/blob/3007b6623b47c52c60d70dbaa4c48df302992a51/src/services/asipStore.ts#L866-L904) · [Resource review logic](https://github.com/vikashs292008-debug/asip-project/blob/3007b6623b47c52c60d70dbaa4c48df302992a51/src/services/asipStore.ts#L1195-L1256)

## Record a non-sensitive follow-up

1. As **Young Person**, find the delivered mini-project request (`req-asip-01`) in the follow-up section. Its attached guides include res-3 and res-2.
2. Choose **Updated one project description.** and select **Record Progress**.
3. Switch to **Facilitator**. Check the same request’s progress timeline for the outcome. The status changes from `guidance_delivered` to `follow_up`.

| Field | Example and control |
| --- | --- |
| Request reference | The existing fictional request ID links the update to the interaction. |
| Outcome or next step (`note`) | Select one preset. No free typing in this control. |
| Next check-in (`nextFollowUpDate`) | Optional facilitator date. The learner’s update leaves it unset. |
| Metadata | The demo supplies the update ID, simulated author role and timestamp. |

The other choices are “Practised one interview answer.”, “Next step: review the suggested guide.” and “Next step: ask the facilitator for more guidance.” No name, contact details or personal history are needed. This restriction applies to **Record Progress**. Other demo forms may accept text.

[Outcome choices](https://github.com/vikashs292008-debug/asip-project/blob/3007b6623b47c52c60d70dbaa4c48df302992a51/src/services/asipStore.ts#L23-L35) · [Progress controls](https://github.com/vikashs292008-debug/asip-project/blob/3007b6623b47c52c60d70dbaa4c48df302992a51/src/components/asip/AsipResourcesFollowupModule.tsx#L442-L506) · [Validation and recording](https://github.com/vikashs292008-debug/asip-project/blob/3007b6623b47c52c60d70dbaa4c48df302992a51/src/services/asipStore.ts#L1287-L1332)

## Checks repeated on 25 December 2026

Run `node --test scripts/asip-resources.test.mjs` with Node.js 24 on this branch. [See the test assertions](https://github.com/vikashs292008-debug/asip-project/blob/3007b6623b47c52c60d70dbaa4c48df302992a51/scripts/asip-resources.test.mjs).

| Check | Observed result |
| --- | --- |
| Independent discovery | Passed. The three searches returned res-2, res-3 and res-4 respectively. The search test created no request. |
| Publication | Passed. The suggested guide was hidden, then visible after approval, then hidden after archiving. |
| Follow-up | Passed. The facilitator view showed “Updated one project description.” with role young_person and status follow_up. The preset action rejected arbitrary text, mentor updates and updates after closure. A learner-supplied date was ignored. |

These are automated data and action checks. The browser walkthrough is provided for manual review. A full build and browser verification remain outstanding.

**Before any pilot**, Dream a Dream must retain control of real requests, records, access and retention. A facilitator must check consent, safeguarding and redaction before sharing any request with an approved mentor, and review responses before delivery. Role switching and local storage simulate these decisions. Real use requires authenticated access, server-side enforcement and organisational approval.
