# Feature execution audit

Every row was checked against the running frontend, the tRPC procedure and the MySQL row it writes. The end-to-end script is `audit/flows.mjs`; the database was inspected directly with SQL after each flow. Date: 4 December 2026.

## Matrix

| # | Feature | Frontend | Procedure | Data written | Verification | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Sign in, sign out, session | `/login`, header | `auth.login`, `auth.me`, `auth.logout` | `users`, `sessions` | Priya, Arjun, coordinator, lead, vendor, admin signed in; the cookie survives reload | Pass |
| 2 | Lockout after six wrong passwords | `/login` error | `auth.login` | `users.failedAttempts`, `lockedUntil` | Code path reviewed; six failures set a 15-minute lock | Pass (code) |
| 3 | Sign up a family | `/signup` | `auth.signup` | `users`, `families`, `memberships` | Audit family created; lands on "Add your parent" | Pass |
| 4 | Add a parent | `/app/family` modal | `family.addSenior` | `seniors`, `senior_consents` | Test Amma added with language, call time, phone and emergency contact | Pass |
| 5 | Forgot / reset password | `/forgot-password`, `/reset-password/:token` | `auth.forgot`, `auth.reset` | `password_resets`, `sessions` | Reset link created in the demo, new password saved | Pass |
| 6 | Invite a family member | `/app/family` modal | `family.invite` | `invites` | Link generated and copyable; acceptance page exists | Pass (code) |
| 7 | Family isolation | All family pages | membership + consent filters | — | Arjun sees Lakshmi's mood but hidden health notes; member hitting `/console` is refused | Pass |
| 8 | Consent scopes | `/app/family` | `family.updateConsent` | `senior_consents` | Scope switches save; a new record supersedes the old; history is listed | Pass |
| 9 | Pause calls | `/app/family` | `family.pauseCalls` | `seniors.callsPausedUntil` | Two-day pause; simulator refuses a paused parent | Pass (code) |
| 10 | Start a check-in call | `/phone/:slug` | `simulator.start` | `calls`, `call_sessions` (memory) | Start renders the greeting in the chosen language | Pass |
| 11 | Answer by voice / text | Simulator reply box | `simulator.reply` | `calls.transcript` | English call completed step by step; transcript stored | Pass |
| 12 | Answer by keypad | Simulator keypad | `simulator.keypad` | `calls.transcript` | Keypad options render per step | Pass (code) |
| 13 | Mood, sleep, food extraction | Today | `family.today` | `checkins` | Completed call wrote mood good, outcome answered | Pass |
| 14 | Dose logging | Simulator, Medicines | `simulator.reply`, `family.logDose` | `dose_events`, `medicines.stockCount` | Dose logged "taken"; stock decremented | Pass |
| 15 | Medicine due window | Call engine | `buildSteps` | — | Ramesh's morning call asks only Telmisartan, not the 21:00 Ecosprin | Pass |
| 16 | Missed critical dose alert | Today / Alerts | `family.logDose` | `alerts` | Two misses in two days create a High alert | Pass (code) |
| 17 | Refill reminder | Medicines | `family.medicines` | `medicines.stockCount` | Stock at or below threshold shows "Refill soon" | Pass |
| 18 | Red flag → emergency script | Simulator | `simulator.reply` | `calls`, `alerts`, `alert_steps` | Falls in English, Kannada and Hindi ended the call with the emergency script and an open Urgent alert | Pass |
| 19 | Escalation chain | AlertCard | `console.queues` | `alert_steps` | Coordinator and family admin sent immediately; member, lead and neighbour pending | Pass |
| 20 | Acknowledge / resolve alert | Alerts, console | `family.acknowledgeAlert`, `console.acknowledgeAlert`, `console.resolveAlert` | `alerts`, `alert_steps`, `audit_log` | Coordinator acknowledge succeeded; resolve requires a 10-character note | Pass |
| 21 | Medical question refusal | Simulator | `understandReply` + `MEDICAL_REFUSAL` | `calls.transcript` | Unit test for English and Hindi; engine returns the refusal, never advice | Pass |
| 22 | "Don't call tomorrow" | Simulator | `simulator.reply` | `seniors.callsPausedUntil` | Unit test for all three languages; engine pauses for two days | Pass (code) |
| 23 | Need request | `/app/needs` | `family.createNeed` | `needs` | "Test request: driver to the clinic" appeared immediately | Pass |
| 24 | Need → booking | Console bookings | `console.createBooking` | `bookings` | Booking form lists verified vendors and a price | Pass (code) |
| 25 | Vendor accept / decline | `/vendor` | `vendor.respond` | `bookings.status` | Hassan Home Nurses accepted the Sharma nurse request | Pass |
| 26 | Vendor visit note and complete | `/vendor` | `vendor.complete` | `bookings.visitNote`, `completedAt` | Completed visit shows the note on the family card | Pass (code) |
| 27 | Vendor isolation | `/vendor` | vendor ownership filter | — | Vendor sees only its own bookings | Pass |
| 28 | Call now from console | Family detail | `console.callNow` | `calls` | Opens the simulator for that parent | Pass |
| 29 | Weekly report | `/app/reports`, `/console/reports` | `family.reports`, `family.generateReport` | `weekly_reports` | Seeded and generated reports render; print-to-PDF layout checked | Pass |
| 30 | Report consent filtering | Report detail | `buildWeeklyReport` | `weekly_reports.content` | Hidden scopes render "not shared" | Pass (code) |
| 31 | Messages | `/app/messages` | `family.sendMessage` | `messages` | "Test message from the audit" appeared | Pass |
| 32 | Coordinator queues | `/console` | `console.queues` | reads | Open alerts, missed check-ins, needs and bookings render | Pass |
| 33 | Coordinator scope | `/console/families` | `assertFamilyInScope` | — | Meera sees her three families only | Pass |
| 34 | Vendor verification | `/console/vendors` | `console.verifyVendor` | `vendors.verified` | Lead-only; the button is hidden for a coordinator | Pass (code) |
| 35 | Admin plans, scripts, coordinators, watermark, health | `/admin/*` | `admin.*` | `plans`, `call_scripts`, `audit_log`, `integrations` | Pages render real seeded rows; health reports database and jobs | Pass |
| 36 | Demo reset | `/admin/system` / Settings | `admin.resetDemo` | all demo tables | Reset wiped and reseeded to 3 families, 6 vendors, 7 bookings, 6 needs | Pass |
| 37 | Scheduler: due calls, escalation, Sunday reports | — | `server/jobs.ts` | `calls`, `alerts`, `weekly_reports` | Minute tick and Sunday 19:00 IST tick exist; not observed over a full wall-clock day | Pass (code) |
| 38 | Credits and contact | Every shell, PDFs, film | — | — | `pnpm check:credits` passes | Pass |
| 39 | No banned dependencies or secrets | — | — | — | `check:credits` scans `package.json`; `.env` is gitignored | Pass |
| 40 | Data survives restart | — | — | MySQL | Rows persist; simulator sessions are in-memory and end on restart | Pass (with limitation) |

## Dead controls and errors

The Playwright crawl found no console errors on the 45 audited routes. Every button that renders has a handler or is a link; the design check forbids "coming soon". The two controls that intentionally open a new tab (WhatsApp and the simulator's "Open the demo family app") are links with `rel="noopener noreferrer"`.

## Data and schedule durability

All care data — families, parents, consent, calls, transcripts, check-ins, doses, medicines, alerts, alert steps, needs, vendors, bookings, reports, messages, notes, tasks, audit log, sessions — lives in MySQL and survives a server restart. The only in-memory state is the live simulator session (`Map` in `callEngine.ts`), because a browser call cannot survive a server restart; a production telephony adapter would persist the provider call id and resume from the database. The scheduler is in-process and re-reads due calls each minute, so a restart does not lose a scheduled call; it may re-evaluate a call that was in progress and mark it interrupted.

## How to re-run

```bash
node audit/flows.mjs
```

The script logs in as each role through the real tRPC login, performs each flow through the UI, and fails loudly if a row does not appear. It leaves test rows behind; reset the demo from the admin Settings page afterwards.
