# Phase 2 · Moderated help requests

**DreamConnect | TECH VORTEX | ASIP Task 3**

This is a local simulation. All entries and mentors are fictional. Choosing a role changes the browser view. No email, chat or external mentor contact is involved.

## Reproduce the CV review journey

Run `npm install` and `npm run dev` on this branch. In a fresh browser profile, open the local server’s `/asip/moderation` route. Stay in the same tab while switching roles. Other sample requests may already be visible.

1. **Young Person** — Choose **Use simulated CV question**. The category is **Resume & portfolio feedback** and the title is **First CV project**. The example asks “How can I describe a class booking app in one CV bullet without work experience?” No CV upload, name or contact details are needed.
2. Check **Informed Consent** and **Voluntary Participation** in the simulation. Select **Submit for Facilitator Review**. The card shows **Awaiting review · Not shared**.
3. **Alumni / Mentor** — Check both fictional mentor profiles. Neither should see the new booking-app question.
4. **Facilitator** — Find **First CV project** and choose **Moderate & Assign**. Check consent and suitability. Review the safe summary and remove identifying details. For this test use “How can a learner describe a class booking app in one CV bullet?” Select the first fictional mentor, then press **Approve & Assign Mentor**.
5. **Alumni / Mentor** — The selected profile now shows **Approved · Assigned to one mentor** and the reviewed summary. The other profile still cannot see it. The original title, learner alias, private notes and raw question are omitted from the mentor view.

## Decisions and visibility

| Facilitator action | Learner status | Mentor result |
| --- | --- | --- |
| No decision yet | Awaiting review · Not shared | Hidden from both profiles |
| Request Changes | Changes requested · Not shared | Hidden, including after resubmission until fresh approval |
| Reject | Rejected · Not shared | Hidden from both profiles |
| Approve & Assign Mentor | Approved · Assigned to one mentor | Reviewed summary visible only to the selected profile |

Use a fresh request to try each decision. Returning a request requires the learner to edit and resubmit it before approval.

## Automated evidence

Run `node --test scripts/asip-moderation.test.mjs` using Node.js 24. Five store-level tests passed on 25 December 2026.

| Check | Observed result |
| --- | --- |
| Consent | Missing either confirmation blocked submission. |
| Approval and assignment | Learner and mentor approval attempts failed. Both profiles saw nothing before review. After facilitator approval only mentor 01 saw the safe summary. Original text, alias, title and private review notes were absent. |
| Invalid review | A missing or unknown mentor, blank summary or flagged email text prevented approval. |
| Rejection | The rejected request remained hidden and could not be approved directly. |
| Revision | A returned request needed resubmission. It remained private until the facilitator approved the new version. |

[Screen](../src/components/asip/AsipModerationModule.tsx) · [Simulation logic](../src/services/asipStore.ts) · [Test assertions](../scripts/asip-moderation.test.mjs)

**Limits.** The tests exercise application logic. The browser walkthrough, full build and deployment have not been verified here. The pattern checks cannot identify every sensitive detail. Browser role switching and local storage cannot secure real records. Dream a Dream must control access, consent, retention and safeguarding. A facilitator must review each request before sharing. Never use real participant data in this prototype.
