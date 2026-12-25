# Safeguarding, Privacy & Isolation Architecture — DreamConnect (ASIP Task 3)

> **Educational prototype. All people, opportunities, questions and responses are fictional.**

---

## 1. Core Safeguarding Principles

DreamConnect is designed for **Dream a Dream** contexts involving young people connecting with alumni mentors. Because unmoderated peer-to-peer chat or direct booking creates risk, **every personal guidance exchange passes through human Facilitator checkpoints**:

1. **Zero Unmoderated Direct Access:**
   - Young people do **not** message or book 1-on-1 calls with mentors directly inside the ASIP evaluation environment.
   - Legacy direct chat (`/messages`) and 1-on-1 booking (`/mentors/:id`, `/mentorship`) display an explicit Safeguarding Lock when running without a live backend configuration (`!isSupabaseConfigured`), preventing bypass of Facilitator moderation.
2. **Double-Gate Moderation (Phase 2):**
   - **Gate 1 (Request Intake):** A young person submits a question under a fictional alias (`HorizonLearner24`) after confirming informed consent and voluntary participation. Status starts as `pending_review`. **Mentors see zero pending requests.**
   - **Gate 2 (Privacy Scan & Redaction):** Automatic pattern checks (`detectSensitivePatterns`) flag phone numbers, email addresses, URLs, or personal contact handles so Facilitators can redact or generalize them into `sanitizedQuestion` before any mentor sees the thread.
   - **Gate 3 (Exclusive Assignment):** Only the assigned mentor (`assignedMentorId`) sees the sanitized thread. Unassigned mentors cannot view or submit guidance on the thread.
   - **Gate 4 (Response Review):** Mentor responses remain drafts (`mentor_responded`) and are **never visible to young people** until a Facilitator approves (`guidance_delivered`) and optionally edits or attaches approved resources.
   - **Rejected Requests:** Rejected items remain visible only to the Facilitator (audit/status) and the submitting young person (reason explanation), never exposed to mentors.
3. **Vetted Content Filtering (Phases 1 & 3):**
   - **Monthly Digest drafts** (`status === 'draft'`) are invisible to Young People and Alumni Mentors until explicitly published by a Facilitator.
   - **Trusted Resource drafts** (`approvalStatus === 'pending_review' | 'rejected' | 'archived'`) remain invisible to Young People until approved by a Facilitator.

---

## 2. Role-Based Visibility Matrix

| Artifact / State | Young Person (`young_person`) | Assigned Mentor (`mentor`) | Unassigned Mentor (`mentor`) | Facilitator (`facilitator`) |
|---|---|---|---|---|
| Digest (`draft`) | Hidden | Hidden | Hidden | Full View & Edit |
| Digest (`published` / `archived`) | View, Filter, Save, Bookmark, Mark Read | View & Filter | View & Filter | Full Management |
| Help Request (`pending_review`) | Own Thread (Waiting) | **Hidden** | **Hidden** | Review, Redact, Assign / Reject |
| Help Request (`rejected`) | Own Rejection Explanation | **Hidden** | **Hidden** | Full Record & Audit |
| Help Request (`approved_assigned`) | Status Only | Sanitized Question Only | **Hidden** | Full Record + Audit |
| Help Request (`mentor_responded`) | Status Only (Draft **Hidden**) | Own Submitted Draft | **Hidden** | Review, Edit, Approve / Return |
| Help Request (`guidance_delivered` / `follow_up` / `resolved`) | Approved Response, Resources, Feedback | Approved Thread | **Hidden** | Full Follow-Up & Closure Control |
| Resource (`pending_review`) | **Hidden** | Draft Indicator | Draft Indicator | Approve / Reject / Archive |
| Resource (`approved`) | Full View & Bookmark | Suggest & Attach | Full View | Edit / Archive / Attach |

---

## 3. Data & Production Isolation

- **Zero Real PII:** All personas (`Aanya Nair / HorizonLearner24`, `Rohan Deshmukh / MentorRohan`, `Meera Kulkarni / MentorMeera`, `Kavita Rao / FacilitatorKavita`) and sample data are fictional.
- **Zero External Writes:** The ASIP simulation stores state locally in browser `localStorage` under key `dreamconnect_asip_prototype_v1`. No Supabase database, email API, OTP gateway, or prior production project is written to.
- **Shared-Device Protection:** Includes an explicit "Shared-device safety reminder" banner, informed consent confirmation, voluntary withdrawal of pending requests, **Report Concern** flagging directly to Facilitators, and one-click **Reset Demo** with confirmation.
