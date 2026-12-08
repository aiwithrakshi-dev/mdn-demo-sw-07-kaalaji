# Product film · coverage

**Kaalaji — Two homes, one thread.** 2 min 7 s, six chapters, narrated in English (en-IN storyteller), captions and a full transcript, badge on every frame. Embedded at `/#film`, directly after the landing introduction. No autoplay with sound.

| Chapter | Time | Narration | What the frame shows | Product feature covered |
| --- | --- | --- | --- | --- |
| 1 · The verandah | 0:00–0:20 | "In Hassan, amma wakes before the birds and opens the verandah door. Six thousand kilometres away, in Dubai, her daughter is still in a meeting. The distance is not the problem. The silence is. Kaalaji is a thread between the two homes." | Dawn verandah: brass lamp, jasmine, steel tumbler, a lit window; a second window across a dotted map thread | The two-home problem; the family PWA's LitWindow motif |
| 2 · The call | 0:20–0:44 | "At nine thirty, the phone rings… Just a phone call." | The phone on a wooden stool, the incoming check-in card, Kannada greeting | The daily check-in call; Kannada/Hindi/English; the phone simulator |
| 3 · The thread | 0:44–1:07 | "When the call ends, the family knows… The day has begun well." | Today card with mood words, dose ticks, a small message; a thread of light to Dubai | Mood, medicines, messages, check-in history, time zones |
| 4 · The red flag | 1:07–1:29 | "Some mornings are not fine… nothing disappears into a void." | A red flag on the map, the Urgent alert card, escalation steps, the neighbour's door | Red flags, Urgent alerts, escalation chain, resolution note |
| 5 · The visit | 1:29–1:50 | "Some days amma needs more than a phone call… No commission hidden in the bill." | A nurse's bag at the door, a booking card with a price and "pay the provider directly", a visit note | Needs, verified vendors, bookings, vendor portal, transparent pricing |
| 6 · Two windows | 1:50–2:07 | "Kaalaji is not a hospital… Two homes. One thread. Every day." | Two lit windows at night, the same lamp, the credit line | The honest limit (not a hospital, not emergency care); the daily rhythm; mydesignnexus credit |

## What the film deliberately does not show

- No actor pretending to be a doctor; no stethoscope iconography.
- No emergency siren or flashing red; the red flag is a still, warm brick colour.
- No price comparison, no "book now" urgency, no payment screen.
- No claim of real telephony: the phone is a phone, and the product label says "simulated" in the app.
- No stock footage of crying families; the emotion is in the distance and the lamp.

## Assets

- Narration: `client/public/film/ch1.mp3` … `ch6.mp3`, mono 96 kbps, trimmed, encoded from the Manus TTS storyteller voice.
- Visuals: CSS/SVG scenes in `client/src/components/Film.tsx` (`FilmScene`), no external images, so the film adds no network weight and no layout shift.
- Captions: timed lines in `FILM_CHAPTERS`; the transcript is a collapsible section under the player.
- Badge: "Kaalaji · mydesignnexus" on every frame, bottom right, 11 px, white on a dark scrim.
- Poster: the player shows chapter 1, frame 0, before play; no autoplay, no sound.
