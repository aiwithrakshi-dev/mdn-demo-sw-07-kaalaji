# Going live with real calls

Kaalaji ships with a faithful phone simulator and **no** real telephony. This is deliberate: the brief forbids fake integrations and no provider key exists in the demo. This page is the boundary and the checklist for the owner to connect a real voice provider.

## What is already built

- `calls` rows with `scheduledAt`, `startedAt`, `endedAt`, `language`, `outcome`, `transcript` (role, text, step, timestamp) and `recordingUrl`.
- The script engine in `server/callEngine.ts`: a deterministic state machine with steps, replies, keypad fallbacks, red flags, pause requests, consent, dose logging, needs and messages.
- The scheduler in `server/jobs.ts`, which creates due calls and runs escalation every minute.
- The escalation chain in `alert_steps`: neighbour → family → coordinator → on-call lead, each with a channel, a time and an acknowledgement.
- The admin integration switch (`integrations` table) that refuses to set `mode: "live"` unless `TELEPHONY_API_KEY` is present, with the message "Live calling needs the owner's telephony credentials. Kaalaji will not pretend to place real calls."

## What a provider must supply

1. **Outbound voice calls** to Indian mobiles and landlines, with a Kannada/Hindi/English text-to-speech voice (or a provider that accepts pre-recorded prompts).
2. **Speech-to-text** with Kannada, Hindi and English support and a word-level confidence.
3. **DTMF input** for keypad answers (1 = fine, 2 = not fine, 0 = speak to a person).
4. **Webhooks** for call started, speech segment, keypad, call ended and recording ready.
5. **A recording URL** with an expiry and a consent flag.
6. **Number masking** if the parent should see a local Hassan number rather than a central one.

## Environment variables

```bash
TELEPHONY_PROVIDER=your-provider
TELEPHONY_API_KEY=...
TELEPHONY_FROM_NUMBER=+91...
TELEPHONY_WEBHOOK_SECRET=...
TELEPHONY_TTS_VOICE_KN=...
TELEPHONY_TTS_VOICE_HI=...
TELEPHONY_TTS_VOICE_EN=...
```

None of these are required for the demo, and none are committed.

## Adapter contract

Create `server/telephony/provider.ts` with:

```ts
export type CallRequest = { callId: number; to: string; language: "kn" | "hi" | "en"; scriptVersion: number };
export type CallEvent =
  | { type: "started"; callId: number }
  | { type: "speech"; callId: number; text: string; confidence: number }
  | { type: "keypad"; callId: number; key: string }
  | { type: "ended"; callId: number; recordingUrl?: string; durationSeconds: number };

export interface TelephonyProvider {
  placeCall(req: CallRequest): Promise<{ providerCallId: string }>;
  hangUp(providerCallId: string): Promise<void>;
  parseWebhook(headers: Record<string, string>, body: unknown): CallEvent;
}
```

Wire it into `server/routers/simulator.ts` and the scheduler:

- `placeCall` replaces the "create a simulator session" branch when the integration is `live`.
- Each `speech` event runs the same `understandReply` + `handleReply` path the simulator uses, and returns the next line to the provider's TTS.
- Each `keypad` event maps to the script's keypad options; `0` always offers a human.
- On `ended`, write the recording URL and duration to `calls`, finish the check-in and stop the escalation timer if the call was answered.
- Verify `TELEPHONY_WEBHOOK_SECRET` on every webhook before parsing.

## Safety rules for live calls

- Never dial a parent who has no current consent, whose calls are paused, or whose call window is outside 8 am–8 pm IST unless the family explicitly asked for a night check.
- Always speak the opening line in the parent's chosen language; if the parent answers in another language, switch once and remember it for the call.
- Red-flag phrases must cut the script immediately and play the emergency script; the alert must be created before the call is hung up.
- A recording is stored only when the recordings scope is on; otherwise the transcript is stored without audio.
- A live call must never invent a medicine name, a dose, a doctor or a price. If the script variable is empty, the line must be skipped, not spoken with a blank.
- Every live call must be visible in the family app within 60 seconds of ending, with the same fields the simulator writes.

## Test plan before switching on

1. Call your own number in all three languages; complete a normal check-in; confirm the check-in, doses, needs and message appear on Today.
2. Say "I fell" in each language; confirm the emergency script, the Urgent alert and the first escalation step within 30 seconds.
3. Say "please don't call tomorrow"; confirm the two-day pause and the resume date.
4. Ask "Should I stop my tablet?"; confirm the approved refusal and no medical advice.
5. Ignore the call; confirm the escalation chain advances and the alert stays open until a coordinator writes a note.
6. Restart the server mid-call; confirm the call is marked interrupted and the family sees an honest "call interrupted" state rather than a silent gap.
7. Check the recording consent: off → no audio stored; on → audio stored with an expiry.
8. Run one call on a low-end Android over 4G and confirm the latency is acceptable.

## What stays simulated

WhatsApp messages and SMS reminders remain in-app until a WhatsApp Business or SMS provider is connected. The same honesty rule applies: the UI must say "simulated" until a real provider is configured.
