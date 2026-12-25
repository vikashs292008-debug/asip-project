# DreamConnect — Where Connections Grow

**ASIP Task 3 Educational Prototype — Safeguarding-First Alumni & Mentor Network**  
**Team:** TECH VORTEX • **Institution:** Atria Institute of Technology • **Challenge Partner:** Dream a Dream

> **Educational prototype disclaimer:** *Educational prototype. All people, opportunities, questions and responses are fictional.*  
> This repository is completely isolated from any prior production Supabase database, email service, or deployment. No real personal data, real emails, OTPs, or external database writes occur during evaluation.

---

## Highlights & Architecture

1. **Nature-Inspired Day & Night UI (`Day Mode` / `Night Mode`)**:
   - **Day Mode:** Soft sunrise gradient, moving atmospheric clouds, layered green mountains, gentle sunlight, and floating leaves.
   - **Night Mode:** Animated aurora ribbons, crescent moon, stars, subtle floating fireflies, and emerald highlights.
   - Respects `prefers-reduced-motion` and provides lightweight static fallbacks.

2. **Mandatory 3-Phase ASIP Prototype (`/asip`)**:
   - **Phase 1 — Monthly Digest (Shown First):** Facilitators draft, preview, edit, toggle field visibility, add fictional opportunities, publish, or archive editions across 8 curated categories. Unpublished drafts remain invisible to young people and alumni.
   - **Phase 2 — Moderated Help Requests:** Double-gated safeguarding pipeline (`Young Person Submit -> Pending Facilitator Review -> Facilitator Redact & Assign -> Mentor Draft -> Facilitator Review -> Approved Delivery -> Follow-up -> Closed`). Mentors never see pending/rejected requests or unassigned threads; young people never see unapproved mentor drafts; direct unmoderated chat & 1:1 booking are locked during ASIP prototype mode.
   - **Phase 3 — Trusted Resources & Follow-up:** Vetted resource library across 8 categories (pending suggestions stay hidden until Facilitator approval) linked directly to help requests, follow-up timelines, helpfulness feedback, reopening, and Facilitator-controlled closure.

3. **Zero-Friction Role Switching & Persistence**:
   - One-click role switchers (`Continue as Young Person`, `Continue as Alumni / Mentor`, `Continue as Facilitator`), plus a confirmation-guarded **Reset Demo** button.
   - All changes persist across page refreshes in isolated browser `localStorage` (`dreamconnect_asip_prototype_v1`).

---

## Local Setup & Commands

```bash
npm install
npm run dev       # Start local prototype server
npm run build     # Type-check & production Vite build
npm run lint      # Static analysis via oxlint
npm run test:run  # Run Vitest unit & 20-scenario ASIP verification suite
```

See [ASIP_TASK_3_EVIDENCE/README.md](ASIP_TASK_3_EVIDENCE/README.md) for full handover documentation, safeguarding architecture, demo script, test results, and captured workflow screenshots.
