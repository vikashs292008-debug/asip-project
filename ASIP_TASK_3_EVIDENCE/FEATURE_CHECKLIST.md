# Implemented Feature Checklist — DreamConnect (ASIP Task 3)

## Global Living 3D Forest & UI Architecture
- [x] Persistent root-mounted `SylvaLivingWorldScene` WebGL forest (`src/components/nature/GlobalForestBackground.tsx`) adapted cleanly from `@designcodeio/threeui` (MIT)
- [x] Zero scene restart during React Router navigation between pages
- [x] Passive mouse parallax + touch movement bridge (`pointer-events: none` canvas overlay never blocks UI)
- [x] Adaptive rendering across 5 user-selectable quality tiers (`auto`, `high`, `balanced`, `performance`, `reduced`) in header & SettingsPage
- [x] Tab-visibility pause without WebGL teardown + `webglcontextlost` recovery & lightweight atmospheric fallback
- [x] Frosted dark forest glassmorphism (`#07110b`, `#103c24`, `#22c55e`, `#a5f3a8`, `#f0fdf4`) with crisp readable text panels across all pages
- [x] `@designcodeio/threeui` CTA button (`GetStartedButton` backed by `LumenCta` + `@designcodeio/threeui/style.css` inside `.shader-frame`)

## Phase 1 — Monthly Digest (`/asip?phase=phase1`)
- [x] Promoted as the first default phase on Landing and `/asip`
- [x] Interactive 3-Phase Rollout Timeline selector
- [x] 4 initial fictional editions (3 published Dec/Nov/Oct + 1 archived Sep)
- [x] 8 Digest Categories (*Scholarships, Internships, Career opportunities, Skill development, Workshops, Community events, Alumni stories, Educational resources*)
- [x] Facilitator studio: create, edit, save draft, preview, toggle field visibility, add simulated opportunities, publish, archive
- [x] Draft isolation: unpublished drafts remain invisible to Young Person and Alumni Mentor
- [x] Young Person / Alumni controls: browse previous editions, category filtering, opportunity detail modal, save/bookmark, mark read, voluntary preferences

## Phase 2 — Moderated Help Requests (`/asip?phase=phase2`)
- [x] Full lifecycle workflow: Submit -> Pending Review -> Approve/Redact/Assign or Changes/Reject -> Mentor Draft -> Facilitator Review -> Delivered -> Follow-up -> Resolved
- [x] Informed consent & voluntary participation checkboxes + fictional identity alias
- [x] Automatic PII sensitivity scan (`detectSensitivePatterns`) + Facilitator redaction editor (`sanitizedQuestion`)
- [x] Pending & rejected requests strictly hidden from all mentors
- [x] Unassigned mentor isolation (`MentorRohan` vs `MentorMeera`)
- [x] Unapproved mentor draft responses strictly hidden from Young Person until Facilitator approval
- [x] Legacy direct messaging (`/messages`) and 1:1 booking (`/mentors/:id`) locked in ASIP demo evaluation mode (`!isSupabaseConfigured`)
- [x] Withdraw request, request edits, report concern, and full Facilitator audit history

## Phase 3 — Trusted Resources & Follow-Up (`/asip?phase=phase3`)
- [x] 8 Trusted Resource categories with fictional sources, review dates, and Facilitator approval stamps
- [x] Mentor resource suggestion queue (hidden from Young Person until approved by Facilitator)
- [x] Resource bookmarking + Facilitator edit/archive/attach-to-request controls
- [x] Connected follow-up timeline, next check-in date, Helpful/Not helpful feedback, reopen unresolved request, Facilitator closure

## Demo Isolation, Persistence & Safety
- [x] 3 instant role demo buttons (`Continue as Young Person`, `Continue as Alumni / Mentor`, `Continue as Facilitator`) requiring zero login/OTP
- [x] Confirmation-guarded **Reset Demo** restoring clean initial seed
- [x] Shared local simulation persistence (`localStorage` `dreamconnect_asip_prototype_v1`) surviving page reload
- [x] Visible *"Educational prototype. All people, opportunities, questions and responses are fictional."* banner
- [x] Strict repository isolation: write destination exclusively `alumini-mentor-network2`
