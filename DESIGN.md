# Kaalaji design system

## The idea: an evening verandah

Kaalaji should feel like the hour after sunset on a Hassan verandah — warm plaster, dark wood, a brass lamp, jasmine, a steel tumbler of coffee. Not a hospital dashboard, not a fintech app. Calm, legible, human, with the dignity of an older person's home.

The design serves three very different users with one visual language:

- a daughter in Dubai, reading on a phone between meetings;
- a coordinator in Hassan, scanning queues on a laptop;
- a vendor in Belur, accepting a visit on a low-end Android.

The family app is deliberately narrow (640 px) and thumb-first. The console is wide and table-led. The public site is editorial and slow. All three share the same tokens, type scale and care cards.

## Palette (light)

| Token | Value | Use |
| --- | --- | --- |
| `--color-bg` | warm plaster `#f4eee3` | page ground |
| `--color-surface` | `#fffaf1` | cards, sheets |
| `--color-surface-2` | `#ece3d4` | quiet fills, table stripes |
| `--color-ink` | deep green-brown `#22302a` | primary text |
| `--color-ink-2` | `#5d665f` | secondary text |
| `--color-line` | `#d9cdb9` | borders |
| `--color-primary` | dark teal `#2f5d50` | actions, active nav |
| `--color-primary-soft` | `#dfeae4` | selected rows, quotes |
| `--color-urgent` | brick `#a3402f` | Urgent alerts only |
| `--color-watch` | ochre `#a06a1f` | Watch alerts, low stock |
| `--color-info` | indigo `#3f5675` | booked / accepted |
| `--color-good` | leaf `#4a6b46` | taken, resolved, done |

Dark theme ("night verandah") keeps the same hues, lowers the ground to a green-black, lifts the surfaces and softens the urgent red so it is unmistakable without flashing. Theme is switchable everywhere and stored in `localStorage` under `theme`.

## Type

- **Fraunces** for display headings — a soft, slightly old-style serif that feels handwritten without being quaint.
- **Inter** for body and UI.
- **Noto Sans Kannada / Devanagari** as fallbacks so Kannada and Hindi never render as boxes.

Scale: `type-h1` 30/36, `type-h2` 22/28, `type-h3` 17/24, `type-body` 16/26, `type-sm` 14/21, `type-label` 12/16 with 0.08em tracking, `eyebrow` 11/16 uppercase. Headings use `text-wrap: balance`. Body copy is capped at 68ch on public pages and 45–80 characters per line in cards.

## Spacing, radius, elevation

4 px base. Page padding 16 px on phones, 24 px on tablets, 32 px on desktop. Card padding 16 px compact / 20 px comfortable. Section gap 24–32 px. Radius 8 px for controls, 14 px for cards, 20 px for sheets and the phone frame. Two shadows only: `shadow-1` for raised cards, `shadow-2` for dialogs and the phone. No gradients except the film caption scrim.

## Components

The kit lives in `client/src/components/kj.tsx`; the care-specific components in `care.tsx`.

- **Button** — 40 px default, 32 px small, 48 px large; primary, secondary, ghost, destructive; loading keeps width; disabled explains itself in nearby copy.
- **Field / Input / Select / Textarea** — label above, hint below, error replaces hint with an icon and a fix; 16 px between fields.
- **Card** — one border, one radius, one shadow; never nested cards.
- **StatusPill** — word plus colour, never colour alone: Urgent, Watch, Booked, Taken, Missed, Resolved.
- **Modal** — 480/640 px wide, 24 px padding, scrolling body, fixed footer with Cancel left of the primary.
- **Tabs** — underline on desktop, pill row on phones; counts in the label.
- **EmptyState** — icon, one sentence, one action.
- **ErrorState** — plain cause and a retry.
- **Skeleton** — matches the final card's dimensions to keep CLS low.
- **TodayCard / LitWindow** — the hero: a lit window, the parent's name, mood words in their own language, medicines, message, alert and booking.
- **DoseGrid** — a week of doses, each cell a word and a dot; no colour-only meaning.
- **AlertCard** — level, time, summary, SafetyNotice with 112 and Tele-MANAS, escalation steps, acknowledge/resolve with a required note.
- **BookingCard / NeedCard / VendorCard** — the care marketplace, always with the price shown and "pay the provider directly".
- **Credit** — the mydesignnexus line and WhatsApp link; in footers, PDFs and the film badge.

## Motion

Motion explains, never decorates. 180–240 ms ease-out for sheets and page transitions; 120 ms for hovers; the film is the only long animation. `prefers-reduced-motion` removes transitions and the film's autoplay advance (the film still plays when pressed). Nothing flashes; Urgent alerts are still and high-contrast.

## Accessibility

- Every interactive target is at least 44 × 44 px on phones.
- Focus ring is a 2 px primary outline with 2 px offset on every focusable element; a skip link is first in the tab order.
- Colour contrast is checked with axe on the main screens; status is always word + icon + colour.
- The phone simulator is keyboard operable; the reply chips are buttons; the transcript is `aria-live="polite"`.
- Kannada and Hindi text use language attributes where the UI switches language.
- No autoplaying sound. Captions and a transcript are always available for the film.

## The film's visual language

Six chapters, each a single quiet image: the verandah at dawn, the ringing phone, the family thread across a map, a red flag on the same map, a nurse's bag at the door, two lit windows at night. A brass lamp, jasmine and a steel tumbler recur. The badge "Kaalaji · mydesignnexus" sits on every frame. The film uses the same palette as the app, with the film's own darker green for cinematic contrast.

## Voice and copy

Warm, specific, never clinical. "Amma said she slept well" not "Mood status: positive". "Waiting for the coordinator" not "Pending". "Calls are paused at your request" not "Pause active". Prices in rupees with "pay the provider directly". Safety language is plain: "Kaalaji is not an emergency service. In an emergency, call 112." No exclamation marks in care states, no emoji, no "patient" — parents are people with names.

## Design checks

`pnpm lint:design` forbids raw Tailwind palette colours, "coming soon", lorem ipsum and TODO/FIXME in the client, and asserts the core tokens exist. `audit/responsive.mjs` checks seven viewports in both themes for horizontal overflow and small targets, and runs axe for serious/critical violations.
