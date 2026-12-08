# UI audit report

Audited on 4 December 2026 with Playwright (Chromium) against the running build, signed in as each role. Screenshots are in `audit/shots/`. The automated pass visits every route at 1280 × 900 and key routes at 390 × 844, records console errors and horizontal overflow, and a second pass covers seven widths (320, 360, 390, 768, 1024, 1280, 1440) in light and dark theme with an axe serious/critical scan.

## Summary

| Area | Result |
| --- | --- |
| Routes audited | 45 (public, family, console, vendor, admin, simulator, auth, 404) |
| Console errors | 0 |
| Horizontal overflow at 320–1440 px | 0 after fixes |
| Themes | Light and dark, both checked |
| axe serious/critical | 0 after fixes (`audit/responsive.json`) |
| Findings fixed | 17 |
| Open Critical / High / Medium | 0 |
| Open Low | 2 (noted) |

## Findings

| ID | Screen | Viewport / theme | Issue | Rule | Severity | Fix | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| UI-01 | Check-in list and detail | All | Time read "7:36 pm IST IST" | Copy / time zone | High | Removed the appended IST; the server string already carries the zone | Fixed |
| UI-02 | Family consent records | All | Consent evidence showed a raw ISO timestamp ("2026-10-03T04:00:00.000Z") | Copy / trust | High | Evidence now reads "Consent given in a phone call on 3 Oct 2026 at 9:30 am IST." | Fixed |
| UI-03 | Medicines | All | Start date showed "2026-09-05" | Copy | Medium | Formatted as "5 Sep 2026" in IST | Fixed |
| UI-04 | Report detail and list | All | "Week of 20 November" for the week beginning 21 November | Date correctness | High | Added `timeZone: "Asia/Kolkata"` to every report date | Fixed |
| UI-05 | Report detail | All | Alert level pill read "urgent" (raw enum) | Copy | Medium | "Urgent", "High", "Watch" | Fixed |
| UI-06 | Report detail | All | Generated timestamp in the server's zone, no IST | Time zone | Medium | Formatted in IST with the year and "IST" | Fixed |
| UI-07 | Needs | All | Two "Booked" pills on the same request card | Redundancy | Medium | Removed the duplicate action pill; the card owns its status | Fixed |
| UI-08 | Console family detail | Desktop | "Coordinator: Priya Rao" showed the family admin, not the coordinator | Data correctness | High | Backend now joins the coordinator user and returns `coordinatorName`; shows Meera Nair | Fixed |
| UI-09 | Console vendors | Desktop | Every vendor appeared twice | Data correctness | High | Root cause was duplicated demo rows from an earlier reset; a clean reseed returns six vendors. The reset path is verified | Fixed |
| UI-10 | Console reports | Desktop | Report weeks showed the previous day | Date correctness | High | IST added; each row now names the parent and the week | Fixed |
| UI-11 | Vendor portal | All | Visit time showed "5:00 am" for a 10:00 am IST slot | Time zone | High | Shared `fmtTime`/`fmtDate` now use Asia/Kolkata and append IST | Fixed |
| UI-12 | Vendor portal | All | Past visit status read "completed" | Copy | Medium | "Visit completed", "Declined", "Cancelled" | Fixed |
| UI-13 | Family shell | Desktop | The phone bottom bar floated across the 1280 px page, and content stopped at 640 px with no desktop navigation | Responsiveness | Medium | Bottom bar is `md:hidden`; a desktop tab row (Today, Alerts, Medicines, Needs, Reports, Messages) sits under the header | Fixed |
| UI-14 | Today and Messages | All | Alert and message times in UTC without a zone | Time zone | Medium | IST added everywhere | Fixed |
| UI-15 | Phone simulator | All | A call started before the server reloaded showed no reply after the restart | Resilience | Low | The simulator is in-memory by design; a restart ends the call. A production adapter would persist the session (noted in `FEATURE_AUDIT_REPORT.md`) | Open (Low, justified) |
| UI-16 | Landing film | Mobile | The floating WhatsApp button could sit over the chapter chips | Credits / overlap | Medium | Hidden on desktop, moved clear of the film chips on mobile; the number is in the header and footer | Fixed |
| UI-17 | Landing | 320–390 px | Horizontal overflow of 7–34 px from the phone-mock glow and the three-column stats | Responsiveness | High | Glow is an inset transform, not a negative inset; stats stack below 640 px | Fixed |
| UI-18 | Landing, signup, footers | Phones | Inline links and footer links were 17–22 px tall | Target size (WCAG 2.5.8) | Medium | Footer links are 24 px inline-flex; the WhatsApp film link and "Back to site" are 24 px; prose links stay inline and are exempt | Fixed |
| UI-19 | Alert timeline | All | Scrollable alert timeline was not keyboard focusable | Accessibility | High | `tabIndex={0}`, an aria-label and a visible focus ring | Fixed |

## What was checked screen by screen

The landing hero, introduction, film, how-calls-work, safety, guides, privacy, terms, credits, login, signup, forgot/reset, invitation, 404, Today, Alerts, Check-in list and detail, Medicines, Needs, Reports list and detail, Messages, Family and consent, Settings, About, Console queues, Families, Family detail, Senior detail, Calls, Vendors, Bookings, Reports, Activity, Design system, Console settings, Console about, Vendor portal, Admin overview, Plans, Scripts, Coordinators, Watermark, System, and the phone simulator for Lakshmi and Ramesh.

## Design scores (judgement, not automated)

| Line | Score | Note |
| --- | --- | --- |
| Layout and spacing | 9 | One 4 px scale; cards share the 640 px family grid and the console grid |
| Alignment | 9 | Header, content and cards share edges; table numbers right-aligned |
| Hierarchy | 9 | One h1 per screen; eyebrow, title, one primary action |
| Typography | 9 | Fraunces/Inter, three sizes per card at most |
| Colour | 9 | Tokens only; urgent is still, never flashing |
| Components and states | 9 | Loading, empty, error and long-content states exist for every list |
| Responsiveness | 9 | 320–1440 px, no overflow; family shell switches to a desktop tab row |
| Accessibility | 9 | 44 px targets on phones, focus rings, skip link, word + colour status; axe items below |
| Motion | 9 | 180–240 ms, reduced motion respected |
| Copy | 9 | Warm, specific, no placeholder text; `lint:design` passes |

## Open Low findings

1. **Simulator session on restart** — a server restart ends an in-progress simulated call. The family sees the call as interrupted, which is honest, but a production adapter should persist the session. This is a demo-only limitation.
2. **Report medicine labels** — the report's "Medicine #id: taken/total" line uses the medicine id rather than its name. It is readable but could be warmer; the next step is to join the medicine name into `dosesByMedicine`.

## How to re-run

```bash
node audit/audit.mjs          # screenshots + console errors
node audit/flows.mjs          # end-to-end flows
node audit/responsive.mjs     # seven widths × two themes + axe
```

The scripts expect the dev server on port 3000 and the seeded demo data. `audit/flows.mjs` changes demo data (it creates a request, a message and a test family); run the admin reset afterwards if you want a clean demo.
