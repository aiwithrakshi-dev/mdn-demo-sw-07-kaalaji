# Kaalaji

**MDN-DEMO-SW-07** · demo project by [MyDesignNexus](https://github.com/aiwithrakshi-dev)

| | |
|---|---|
| Demo number | MDN-DEMO-SW-07 |
| Live demo | https://kaalaji-fiqmv2wa.manus.space/ |
| Prompt | https://drive.google.com/file/d/1o3uC7XxYenH_AVkqAzGgGvXfxdD4Ab24/view?usp=sharing |
| Source archive | https://drive.google.com/file/d/1Bb4RD51mSoqspodw5bjHhC44AUry6Ge8/view?usp=sharing |
| Platform | manus.im |
| Developer | Rakshith |
| Licence | [MIT](LICENSE) |

---

# Kaalaji · ಕಾಳಜಿ

Kaalaji ("care") is an elder-care coordination web app for parents who live alone in Hassan and Mysuru and for the children who love them from abroad. A friendly check-in call goes out every morning in Kannada, Hindi or English; the family sees the mood, medicines, needs and small messages on a phone-first PWA; a coordinator console, a vendor portal and a platform admin keep the human work visible. Kaalaji is a care coordinator, not a medical or emergency service.

Design and development: **mydesignnexus** · [www.mydesignnexus.in](https://www.mydesignnexus.in/) · WhatsApp **+91 8861 241984**.

## Quick start

```bash
pnpm install
cp .env.example .env        # set DATABASE_URL (MySQL 8) and SESSION_SECRET
pnpm db:push                # generate and apply the schema
pnpm dev                    # http://localhost:3000 — demo data seeds on first boot
```

No external database, payment provider, analytics or API key is required. The app uses a local MySQL instance, a signed `kj_session` cookie, scrypt password hashing and an in-process scheduler. Voice notes use the browser; the phone simulator speaks through the browser's speech synthesis.

### Demo accounts

All demo accounts use the password **Demo@12345**.

| Email | Role | What to look at |
| --- | --- | --- |
| priya@raofamily.demo | Family admin (Rao family, Bengaluru) | Today, medicines, needs, reports, consent |
| arjun@raofamily.demo | Family member (Dubai) | Only the content Lakshmi has allowed |
| vikram@sharmafamily.demo | Family admin (Sharma family, Mysuru) | Kamala's check-ins and nurse request |
| deepa@gowdafamily.demo | Family member (Gowda family) | Shivanna's calls and bookings |
| coordinator@kaalaji.demo | Coordinator | Queues, families, calls, vendors, bookings |
| lead@kaalaji.demo | Coordinator lead | Everything a coordinator can do, plus vendor verification |
| vendor@hassannurses.demo | Vendor | Accept or decline a visit, write a visit note |
| admin@kaalaji.demo | Platform admin | Plans, scripts, coordinators, watermark, system health |

Open `/phone/lakshmi` or `/phone/ramesh` for the phone simulator. Try saying "I fell", "chest pain", "please don't call tomorrow" or "Should I stop my tablet?" to see the red-flag, pause and medical-refusal paths.

### Scripts

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Development server (Vite + tRPC, port 3000) |
| `pnpm build` / `pnpm start` | Production build and server |
| `pnpm check` | TypeScript across client, server and shared |
| `pnpm test` | Unit tests for the call-understanding and script modules |
| `pnpm db:push` / `pnpm db:migrate` | Apply the Drizzle schema |
| `pnpm check:credits` | Every source file keeps the mydesignnexus header; no banned dependencies; contact present |
| `pnpm lint:design` | No raw palette colours or forbidden copy; design tokens present |
| `node audit/audit.mjs` | Playwright screen audit (screenshots + console errors) |
| `node audit/flows.mjs` | End-to-end call, request, message, alert, vendor and signup flows |
| `node audit/responsive.mjs` | Seven viewports × two themes + axe serious/critical scan |

## Architecture

- **Client** — React 19, Vite, Tailwind v4 tokens, TanStack Query, wouter, lucide icons. A phone-first PWA shell for families, a wide console shell for coordinators and admins, a vendor shell and a public marketing shell. `client/src/components/kj.tsx` is the shared UI kit; `care.tsx` holds the care-specific cards (TodayCard, DoseGrid, AlertCard, NeedCard, BookingCard, LitWindow, MoodTrend, Credit).
- **Server** — Express + tRPC, Drizzle ORM on MySQL. Routers: `auth`, `family`, `console`, `vendor`, `admin`, `simulator`. Domain logic in `server/domain.ts` (consent, alerts, reports, time zones), `server/callEngine.ts` (the state machine), `server/jobs.ts` (scheduler), `server/seed.ts` (idempotent demo data).
- **Shared** — `shared/scripts.ts` (the approved scripts in three languages), `shared/extraction.ts` (deterministic understanding), `shared/types.ts`.

### Roles and isolation

- **Family** — a user belongs to a family through `memberships`; every family query filters by membership and by the parent's latest consent scopes. Arjun (Dubai) sees Lakshmi's mood and medicines, but not the health notes she has not shared.
- **Coordinator / lead** — sees only families where `families.coordinatorId` matches. A lead can verify vendors; a coordinator can propose and book, but not verify.
- **Vendor** — sees only bookings whose `vendorId` matches the vendor account, and never sees the family's health notes or documents.
- **Admin** — platform-level plans, scripts, coordinator roster, watermark and system health; not family clinical content.
- **Step-up** — vendor verification and destructive admin actions require the lead/admin role; every change writes an `audit_log` row.

## The call

1. The scheduler checks the parent's consent, pause window and call window (IST), then creates a `calls` row.
2. The script greets by preferred name, asks about mood, sleep, food, each medicine due within three hours of the call time, pain, needs and a message for the family.
3. Replies are understood deterministically and, when configured, by the LLM adapter; the transcript stores both sides with timestamps.
4. Red flags end the call immediately with the approved emergency script, create an Urgent alert and start the escalation chain.
5. A completed call writes a check-in (mood, sleep, food, red flags), dose events, needs and a message. Nothing is invented; hidden scopes are shown as hidden.
6. A medical question gets the approved refusal ("I'm not a doctor…") and is never answered with advice.

### Red flags and escalation

Red-flag phrases cover falls, chest pain, breathlessness, bleeding, unconsciousness and self-harm in all three languages. The alert chain notifies the coordinator and family admin at once, then the next family member and the coordinator lead after five minutes, then the neighbour by call; each step is recorded in `alert_steps`; the alert closes only when a coordinator writes a resolution note. The UI always shows the emergency numbers (112 and Tele-MANAS 14416) and the plain statement that Kaalaji is not an emergency service.

### Consent and privacy

Consent is captured on the phone, in the parent's language, before the first check-in. Six scopes are stored with every consent record: calls, recordings, mood, medicines, health notes and messages. A new choice supersedes the old one and is kept as history. The family app lets an admin record a choice only with the parent's agreement; the coordinator console shows the evidence. "Please don't call tomorrow" pauses calls for two days exactly, and the pause is visible to the family.

## Adding vendors

Vendors are rows in `vendors` with a kind (nurse, lab, driver, physio, caregiver, groceries), service areas, a price list, a contact and verification documents. A coordinator proposes a vendor; a coordinator lead verifies it. Bookings carry the price shown to the family, the slot in IST, the visit note and the status (`requested → accepted → completed`, or `declined`/`cancelled`). Families pay the provider directly; Kaalaji takes no commission and no payment in this build.

## Re-rendering the product film

The film is six chapters, 2 min 7 s, narrated with the Manus storyteller voice (en-IN). Narration files live in `client/public/film/ch1.mp3` … `ch6.mp3`; captions, chapter timings and transcript are in `client/src/components/Film.tsx`. To re-render: generate the six lines with the TTS tool, trim silence, encode at 96 kbps mono, measure each file with `ffprobe`, then update the `start` and `duration` values and `TOTAL` in `FILM_CHAPTERS`. Keep the film between 100 and 130 seconds. The film is embedded directly after the landing introduction and is never autoplayed with sound.

## Limits (honest)

- No real telephony, WhatsApp or SMS is connected. The phone simulator is the demo; live calling needs the owner's credentials (see `docs/TELEPHONY.md`).
- No payments. Prices are shown; families pay providers directly.
- Prescription OCR is a review screen with manual confirmation, not an autonomous reader.
- Push notifications are in-app and email-ready; no external push keys are configured.
- The demo data is fictional. Weekly reports are care summaries, not medical records.

## Credits

Kaalaji · Design & developed by **mydesignnexus** — [www.mydesignnexus.in](https://www.mydesignnexus.in/) · WhatsApp +91 8861 241984. The credit appears in the public footer, the app footer, PDFs, the film badge and the coordinator/vendor shells.
