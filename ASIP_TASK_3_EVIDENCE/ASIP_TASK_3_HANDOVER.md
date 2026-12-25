# ASIP Task 3 Handover Document — DreamConnect

**Project Name:** DreamConnect — *Where Connections Grow*  
**Team:** TECH VORTEX  
**Institution:** Atria Institute of Technology  
**Challenge Partner:** Dream a Dream (Alumni & Mentor Network)  
**Target Repository:** `https://github.com/vikashs292008-debug/alumini-mentor-network2` (isolated from original read-only repositories)

> **Educational prototype. All people, opportunities, questions and responses are fictional.**

---

## 1. Why a Software Prototype Was Selected (and Why Hardware Is Unnecessary)

The Dream a Dream Alumni & Mentor Network problem is fundamentally a **trust, safeguarding, and progressive workflow design** challenge rather than a hardware engineering problem:

- **Physical & Hardware Sufficiency:** Young people, alumni, and program facilitators already use standard shared smartphones, laptops, or lab computers. Additional sensors, IoT devices, or custom hardware would create financial and accessibility barriers without helping solve safeguarding moderation or digest curation.
- **Interactive Role & Privacy Testing:** A browser-based interactive software prototype allows stakeholders, evaluators, and facilitators to verify **role-based isolation**, **double-gate human moderation**, **PII redaction**, and **mobile/desktop responsiveness** directly using existing devices.

---

## 2. Architecture & How the Three Phases Work

### Global Animated Forest Canvas (`SylvaLivingWorldScene`) & Glassmorphism UI
- Adapts the MIT-licensed `@designcodeio/threeui` `SylvaLivingWorldScene` procedural Three.js world (instanced moss roots, swaying grass blades, ferns, wildflowers, drifting pollen, butterfly, plus glowing emerald `#a5f3a8` fireflies and wind leaves) mounted **once at the root** of `App.tsx`.
- Stays alive seamlessly across route changes without resetting or blocking foreground clicks/scrolls (`pointer-events: none` container with passive mouse/touch parallax bridge).
- Supports **5 performance presets** (`1. Automatic`, `2. High`, `3. Balanced`, `4. Performance`, `5. Reduced motion`), tab-visibility pause without WebGL teardown, WebGL context-loss recovery, and atmospheric fallback.

### Phase 1 — Monthly Digest (Prominent Starting Phase)
- **Facilitator Actions:** Create drafts, edit summaries/dates, preview as young person, add simulated opportunities across 8 categories (*Scholarships, Internships, Career opportunities, Skill development, Workshops, Community events, Alumni stories, Educational resources*), toggle field visibility, publish locally, or archive editions.
- **Young Person & Alumni Actions:** Browse published & archive editions, filter categories, bookmark/save opportunities, inspect details, mark editions read, and manage voluntary opt-in/pause preferences.
- **Safeguarding Rule:** Unpublished drafts (`status === 'draft'`) are invisible to students and alumni mentors. Publishing simulates local release with zero external emails/messages.

### Phase 2 — Moderated Help Requests
- **Complete Workflow:** `Young Person Submit -> Pending Facilitator Review -> Facilitator Approve / Redact & Assign / Request Changes / Reject -> Assigned Verified Mentor Draft -> Facilitator Review Response -> Approved Guidance Delivered -> Follow-Up -> Resolved / Closed`.
- **Mandatory Safeguarding Rules:**
  - Mentors **never** see `pending_review`, `changes_requested`, or `rejected` requests.
  - Unassigned mentors cannot view or answer requests assigned to another mentor.
  - Automatic `detectSensitivePatterns` warns Facilitators about accidental phone numbers, emails, or external URLs so `sanitizedQuestion` is generalized before sharing.
  - Young people **never** see unapproved mentor drafts prior to Facilitator delivery.
  - Direct legacy messaging (`/messages`) and 1:1 direct booking (`/mentors/:id`, `/mentorship`) display an explicit Safeguarding Lock when running in ASIP evaluation mode (`!isSupabaseConfigured`).

### Phase 3 — Trusted Resources & Connected Follow-Up
- **Trusted Resource Library:** 8 categories (*Career guidance, Interview preparation, Resume building, Scholarships, Educational opportunities, Communication skills, Technical skills, Professional development*) with fictional sources, review dates, approval status, and bookmarking. Pending suggestions remain hidden from young people until approved by a Facilitator.
- **Connected Follow-Up:** Scheduled check-in dates, progress updates, Helpful / Not helpful feedback, additional support requests, reopen workflow, and Facilitator-controlled case closure attached directly to each help request.

---

## 3. Responsibilities of Each Role

1. **Young Person (`Aanya Nair / @HorizonLearner24`):** Uses voluntary preferences, reviews informed consent notices, browses approved digests & resources, submits career questions safely, tracks progress timelines, reports safeguarding concerns if needed, and gives feedback on delivered guidance.
2. **Alumni / Mentor (`Rohan Deshmukh`, `Meera Kulkarni`):** Reads published digests, views **only** Facilitator-sanitized and assigned questions, drafts supportive career advice, suggests vetted resources into the Facilitator approval queue, and tracks assigned follow-ups.
3. **Program Facilitator (`Kavita Rao`):** Holds end-to-end editorial and safeguarding authority across Monthly Digests, request redaction & mentor assignment, response approval/return, resource vetting, follow-up monitoring, audit trail review, and case closure.
