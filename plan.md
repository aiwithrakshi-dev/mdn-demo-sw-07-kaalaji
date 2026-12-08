# Kaalaji — implementation plan

Kaalaji (ಕಾಳಜಿ, "care") is an elder-care coordination product for parents living alone in Hassan and Mysuru and their children in Bengaluru, Dubai or the US.

## Product shape

- **Public site**: landing page (hero with the "two homes, one thread" scene, product film directly after the introduction, pinned story, sample call, consent, coordinators, safety, FAQ, Contact us), `/how-calls-work`, `/safety`, `/guides`, auth pages, `/privacy`, `/terms`, 404.
- **Family app (phone-first, installable PWA)**: Today, Alerts, Check-ins, Medicines, Needs, Reports, Messages, Family (members, invites, privacy choices), Settings.
- **Coordinator console**: queues (urgent/high alerts, missed calls, needs, booking responses), families, senior detail, calls, vendors, bookings, reports, activity, design system, about.
- **Vendor portal**: requests, visits, completion notes.
- **Platform admin**: plans, call scripts and red-flag phrases, coordinators, watermark, system.
- **Phone simulator** `/phone/:slug`: anyone can play the parent. Same call engine as live calls.

## Stack (Manus managed)

React 19 + TypeScript + Vite + Tailwind v4, wouter routing, tRPC + TanStack Query, Drizzle ORM on the managed MySQL, Express server, session cookies (`kj_session`) with scrypt password hashing. No external services, no payments, no API keys required.

## Design

**Evening verandah**: warm cream `#FAF7F1` ground, white cards, deep ink, calm sage `#3E6B57` for "all well", alert colours used sparingly. Large, readable type (Figtree + Noto Sans Kannada/Devanagari), 48 px controls, the lit-window motif (the logo house's window glows when today's check-in is done). Light default, full dark theme. Motion is soft: short fades and 8–12 px rises, no motion on urgent alerts, reduced-motion honoured.

## Project structure

```
shared/      credits.ts (single source), scripts.ts (call scripts, red flags, fixtures), extraction.ts (keyword understanding), format.ts
drizzle/     schema.ts (all tables), migrations
server/      auth.ts, seed.ts, callEngine.ts, jobs.ts, routers.ts, routers/*.ts
client/src/  styles/tokens.css, components/ui, components/kaalaji, pages/public, pages/app, pages/console, pages/vendor, pages/admin
```

## Key flows

1. Demo sign-in chips → family app Today / console Queues.
2. Phone simulator rings, parent answers by fixture voice reply, typed text or keypad; engine walks the approved script in Kannada/Hindi/English.
3. Extraction → mood with reason words, sleep, food, doses, needs, message → Today card in each member's time zone.
4. Red flag → emergency script + Urgent alert + escalation chain (coordinator → family admin → member/lead → neighbour) until acknowledged; closes only with a resolution note.
5. Medicines: reminders, taken/missed/unsure, two missed critical doses → High alert, refill notice.
6. Need → verified vendor booking → vendor accepts → reminder call → completed with note.
7. Consent and privacy choices decide what each member sees; "don't call tomorrow" pauses calls.
8. Weekly report per family, only allowed content, printable.
9. Invites and password reset with demo links shown on screen.

## Notes / decisions

- Email/password auth is explicitly required by the brief, so Manus OAuth is replaced with a custom session implementation.
- Wouter is kept from the managed starter instead of React Router; the route map and screens are identical.
- The product film is delivered as a narrated, chaptered in-browser film (Manus-generated voiceover, synced captions, real UI panels, persistent watermark) rather than a pre-rendered MP4; it sits directly after the hero.
- 3D "two homes, one thread" is an SVG/CSS scene rather than a WebGL bundle, so LCP never waits for 3D and the payload stays tiny.
