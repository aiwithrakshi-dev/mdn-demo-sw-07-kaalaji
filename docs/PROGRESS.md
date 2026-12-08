# Kaalaji build progress (working notes)

Project: /home/ubuntu/kaalaji · Manus web-db-user starter · MySQL via Drizzle · Express + tRPC · React 19 + wouter + Tailwind v4.

## Done
- Schema: drizzle/schema.ts (users, sessions, families, memberships, seniors, seniorConsents, medicines, doseEvents, calls, checkins, messages, alerts, alertSteps, needs, vendors, vendorUsers, bookings, weeklyReports, notes, tasks, callScripts, redFlagPhrases, integrations, notifications, auditLog, invites, passwordResets). Migration applied.
- Auth: server/auth.ts (scrypt, sessions cookie `kj_session`, lockout after 5), context reads session. OAuth removed.
- Seed: server/seed.ts — 3 families, 4 seniors, 10 medicines, 236 check-ins/60 days, doses, alerts, vendors, bookings, reports. Runs automatically at boot when empty; `npx tsx server/seed.ts --force` resets.
- Domain: server/domain.ts (consent, alerts chain, weekly report, tz formatting), callEngine.ts (script engine, extraction, red flag, pause, consent, doses, needs, messages), jobs.ts (scheduler, escalation, refill, weekly reports), access.ts.
- Routers: auth, family, console, vendor, admin, simulator (server/routers/*.ts) wired in server/routers.ts.
- Design tokens in client/src/index.css (Evening verandah), index.html fonts/meta, manifest, icon, humans.txt.
- Components: client/src/components/kj.tsx (Button, Card, StatusPill, Field, Input, Switch, SafetyNotice, Credit, WhatsAppButton, MoodChip, Tabs, Modal, etc.), care.tsx (TodayCard, DoseGrid, CallPlayer, AlertCard, EscalationChain, NeedCard, BookingCard, VendorCard, PrivacyChoices, PhoneFrame).

## Demo accounts (password Demo@12345)
priya@raofamily.demo (family admin), arjun@raofamily.demo (member, Dubai), vikram@sharmafamily.demo (US Pacific), deepa@gowdafamily.demo, coordinator@kaalaji.demo, lead@kaalaji.demo, vendor@hassannurses.demo, vendor@mysurulabs.demo, admin@kaalaji.demo.

## Remaining
- Client pages: public (Landing + film, HowCallsWork, Safety, Guides, Login, Signup, Forgot/Reset, Invite, Privacy, Terms, 404), phone simulator, family app (Today, Alerts, Checkins, detail, Medicines, Needs, Reports, detail, Messages, Family, Settings, About), console (Queues, Families, detail, Senior, Calls, Vendors, Bookings, Reports, Activity, DesignSystem, About), vendor portal, admin pages.
- Shells + routes (wouter), routes manifest client/public/manus-routes.json.
- Product film (Manus TTS audio clips + chaptered player).
- tsc clean, smoke test flows, docs, checkpoint.

## Notes
- tRPC curl format: POST /api/trpc/<router>.<proc> with {"json":{...}}.
- Cookie parser middleware added in server/_core/index.ts.
- Mobile nav: family app bottom bar; console sidebar.
