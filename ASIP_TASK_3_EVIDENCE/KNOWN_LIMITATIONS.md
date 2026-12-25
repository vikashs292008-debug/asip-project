# Known Limitations & Future Development — DreamConnect (ASIP Task 3)

> **Educational prototype. All people, opportunities, questions and responses are fictional.**

---

## 1. Deliberate Simulation Boundaries (What Remains Simulated)

1. **Client-Side Local Persistence Only (`localStorage`):**
   - Demo edits, newly drafted digests, submitted help requests, and moderation actions are stored in browser `localStorage` (`dreamconnect_asip_prototype_v1`).
   - Clearing browser site data or clicking **Reset Demo** restores the initial fictional dataset; data is not synced across separate devices or users.
2. **Simulated Publication & Notifications:**
   - Publishing a Monthly Digest updates the in-app feed and audit log locally without dispatching real emails, SMS messages, WhatsApp alerts, or push notifications.
3. **No Live Video/Audio Calling or External Scheduling:**
   - Booking live 1-on-1 calls and sending unmoderated direct messages inside the legacy modules are intentionally locked during ASIP evaluation (`!isSupabaseConfigured`) to honor Facilitator moderation rules.
4. **Regex-Assisted Sensitive Info Hinting:**
   - `detectSensitivePatterns` flags common numeric phone patterns, `@` email strings, and external URLs as an aid to Facilitators; human Facilitators remain solely responsible for reviewing free-text context and redacting indirect identifiers (e.g., school names, home neighborhoods).

---

## 2. Production Readiness Requirements (Future Development)

Before pilot deployment with real Dream a Dream cohorts and alumni volunteers:

1. **Server-Side Authorization & Row-Level Security (RLS):**
   - Move role visibility enforcement from `asipStore.ts` client selectors to server-side APIs and PostgreSQL RLS policies so neither pending requests nor unapproved mentor drafts are ever transmitted over the network to unauthorized roles.
2. **Dedicated Facilitator Identity & Institutional SSO:**
   - Integrate verified authentication for Facilitators, Alumni Mentors (with background/orientation verification flags), and Young Persons (including guardian/program consent workflows where applicable).
3. **Configurable Multi-Channel Delivery for Digests:**
   - Connect Phase 1 digest publishing to partner-approved, opt-in email/SMS gateways with bounce handling and easy one-click opt-out.
4. **Human User Testing & Accessibility Audit with Real Cohorts:**
   - Conduct moderated usability sessions with young people, facilitators, and mentors using [TEAMMATE_TESTING_TEMPLATE.md](./TEAMMATE_TESTING_TEMPLATE.md) before finalizing copy, regional language support, and low-bandwidth mobile optimizations.
5. **External Monitoring & Immutable Compliance Audit Log:**
   - Export moderation and safeguarding escalation logs to an append-only institutional compliance store with retention controls.
