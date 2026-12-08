# Decisions · Kaalaji

When the brief left a choice open, I chose what a kind, careful nurse-coordinator would choose, wrote it down here, and kept the choice visible in the product.

## Care and safety

1. **A care coordinator, not a clinician.** Kaalaji never diagnoses, never changes a medicine and never gives medical advice. A medical question always receives the approved refusal and a suggestion to speak to the doctor or call Tele-MANAS. The SafetyNotice with 112 is on every alert and on the simulator.
2. **Red flags end the call at once.** A fall, chest pain, breathlessness, bleeding, unconsciousness or self-harm phrase stops the script immediately, plays the emergency script, creates an Urgent alert and starts the escalation chain. We do not finish the questionnaire first. The alert closes only with a written resolution note.
3. **Consent before care.** No check-in call can begin without a current consent record. Six scopes are recorded separately (calls, recordings, mood, medicines, health notes, messages); a later choice supersedes an earlier one and both are kept. When a scope is off, the family sees a plain "not shared" card rather than an empty one.
4. **"Don't call tomorrow" means two days.** The brief asked for an exact pause; the script says "I won't call tomorrow". A one-day pause would ring again the day after, which is not what the parent asked. The pause is two days, shown to the family with the date calls resume. The parent can end it early from the family app.
5. **Coordinator and family first, neighbour at the last step.** The coordinator and family admin are notified within seconds, because they can call the parent and the neighbour. After five minutes without an acknowledgement, the next family member and the coordinator lead are added, and the named neighbour is called last as the person who can physically reach the door. The coordinator owns the resolution note.
6. **No commission.** Vendor prices are shown before booking; the family pays the provider directly. Kaalaji takes no payment and no commission in this build, so no payment code exists at all.

## Product scope

7. **The phone simulator is the demo, not a pretend phone network.** The brief forbids fake integrations. The simulator is labelled "simulated call · no real number is dialled", and the admin integration screen says "simulated in this demo" unless the owner's telephony credentials are configured. No number is ever dialled silently.
8. **Deterministic understanding first, model optional.** The call engine understands replies with a reviewed keyword grammar in three languages and only calls the LLM adapter when it is configured. This keeps the demo runnable with no API key and makes red-flag detection auditable.
9. **Medicines due near the call.** The morning call asks only about medicines scheduled within three hours of the parent's call time, so a night tablet is not asked about at 9:30 am. The window is deliberately generous because older parents take tablets a little early or late.
10. **No medicine changes by the system.** The app can log a dose, mark a miss, flag a critical medicine and remind about a refill. It cannot change a dose, stop a medicine or prescribe. Only a family admin can edit the medicine record, and the change is audited.
11. **Reports are care summaries.** The weekly report says "not a medical record" on the page and in the PDF. It contains only what the parent allowed: mood words, doses, needs, bookings, messages, alerts and the coordinator's note.
12. **Two parents per family are normal.** The family shell has a parent switcher; a single parent hides it. The console and reports are per parent, not per family.
13. **A new family starts with no parent.** Sign-up creates the family and lands on a clear "Add your parent to begin" state, because inventing a parent would be dishonest. The add-parent form asks for the name they like to be called, language, call time, area, phone and an emergency contact.
14. **Demo data is fictional and resettable.** Names, phones and addresses are invented. An admin can reset the demo at any time from Settings; the reset is idempotent and does not touch real data because there is none.

## Engineering

15. **MySQL via Drizzle, no external database.** The brief forbids a third-party database and requires no external keys. The schema is checked in as Drizzle migrations; the app seeds demo data on first boot and refuses to double-seed.
16. **In-process scheduler.** Jobs run inside the server (a minute tick for calls and escalation, a Sunday 7 pm IST tick for reports). This is enough for a single-instance care demo; a multi-instance deployment would move the scheduler to a single leader or a job queue.
17. **IST is the care time zone.** Call windows, slots and escalation times are stored in UTC and shown in IST, with the member's local time beside it where it matters. All date formatting passes `timeZone: "Asia/Kolkata"` explicitly so a server in another region cannot shift a day.
18. **Scrypt and a signed cookie.** Passwords are scrypt-hashed with a per-user salt; sessions are signed `kj_session` cookies with a rolling expiry; six wrong passwords lock the account for 15 minutes. No OAuth provider is required for the demo.
19. **Role checks on the server, not only in the router.** Every family, console, vendor and admin procedure re-checks the membership, the coordinator scope or the vendor ownership. The client guards are convenience, not security.
20. **The film is generated, not stock.** Six narration lines were generated with the Manus storyteller voice (en-IN), trimmed and encoded to MP3, and timed against the visuals. The film is 2 min 7 s, inside the 100–130 s brief, and never autoplays with sound.
21. **One design system, three shells.** The family PWA, the console, the vendor portal and the public site share tokens and the care cards. The family app is capped at 640 px on purpose; the console is wide and table-led. A single responsive layout for both would have made the coordinator's queues cramped and the family's phone view heavy.
22. **Accessibility is a care requirement.** Large touch targets, word-plus-colour status, reduced motion, focus rings, a skip link and captions are not extras for older users and their families. axe is run on the main screens; serious and critical findings are fixed.
23. **No placeholder copy.** Every button does something real or is not rendered. Empty states explain what will appear and offer the action that creates it. "Coming soon" and lorem ipsum are forbidden by `lint:design`.

## Open items (honest)

- **Live telephony, WhatsApp and SMS** need the owner's provider credentials. The adapter boundary and the exact steps are in `docs/TELEPHONY.md`; until then the simulator is the only caller.
- **Prescription OCR** is a manual review screen. Wiring a real OCR provider would need a key and a clinical review of the extraction, which is out of scope for a no-keys demo.
- **Push notifications** are in-app; a production PWA would add a push service and VAPID keys.
- **The UI audit** was run at 320–1440 px in both themes with Playwright and axe. It is not a substitute for a moderated usability session with an older adult, which is the next human step.
