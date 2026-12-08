/*!
 * Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { and, desc, eq, gte } from "drizzle-orm";
import { getDb } from "./db";
import {
  calls,
  checkins,
  doseEvents,
  families,
  medicines,
  messages,
  needs,
  seniorConsents,
  seniors,
  type Medicine,
  type Senior,
} from "../drizzle/schema";
import {
  APPROVED_ACKNOWLEDGEMENTS,
  CONSENT_SCRIPT,
  EMERGENCY_SCRIPT,
  HELPLINE,
  MEDICAL_REFUSAL,
  SCRIPT,
  type Language,
  type ScriptStepId,
} from "../shared/scripts";
import {
  mergeUnderstanding,
  understandReply,
  type NeedKind,
  type Understanding,
} from "../shared/extraction";
import { DEFAULT_SCOPES, addDays, canCallSenior, createAlert, dateKey, latestConsent } from "./domain";
import { logAudit } from "./auth";

export type TranscriptLine = { role: "kaalaji" | "senior"; text: string; step: string; at: string };

type EngineStep = { kind: "consent" } | { kind: "script"; id: ScriptStepId; medicine?: Medicine };

type Session = {
  callId: number;
  seniorId: number;
  familyId: number;
  language: Language;
  steps: EngineStep[];
  index: number;
  answers: Understanding[];
  startedAt: number;
};

const sessions = new Map<number, Session>();

export type EnginePrompt = {
  callId: number;
  status: "in_progress" | "ended";
  step: string;
  line: string;
  replies: string[];
  keypad: { key: string; label: string }[];
  medicineId?: number;
  done: boolean;
  outcome?: "answered" | "red_flag" | "paused" | "declined";
  summary?: string;
};

function fill(template: string, vars: Record<string, string>) {
  return template.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
}

async function dueMedicines(senior: Senior): Promise<Medicine[]> {
  const db = await getDb();
  if (!db) return [];
  const rows = await db.select().from(medicines).where(eq(medicines.seniorId, senior.id));
  const today = dateKey(new Date());
  const toMinutes = (t: string) => {
    const [h, m] = t.split(":").map(Number);
    return (Number.isFinite(h) ? h : 9) * 60 + (Number.isFinite(m) ? m : 30);
  };
  const callMinutes = toMinutes(senior.callWindow?.time ?? "09:30");
  const due = (m: Medicine) => (m.times ?? []).some((t) => {
    const diff = Math.abs(toMinutes(t) - callMinutes);
    return Math.min(diff, 1440 - diff) <= 180;
  });
  return rows.filter((m) => (!m.endDate || m.endDate >= today) && due(m)).slice(0, 3);
}

function stepReplies(step: EngineStep, lang: Language, name: string) {
  if (step.kind === "consent") {
    return lang === "kn" ? ["ಹೌದು, ಒಪ್ಪುತ್ತೇನೆ", "ಇಲ್ಲ, ಬೇಡ"] : lang === "hi" ? ["हाँ, मंज़ूर है", "नहीं"] : ["Yes, I agree", "No, not now"];
  }
  const s = SCRIPT.find((x) => x.id === step.id)!;
  return s.replies[lang].map((r) => fill(r, { name }));
}

function lineFor(step: EngineStep, lang: Language, name: string, med?: Medicine) {
  if (step.kind === "consent") return fill(CONSENT_SCRIPT[lang], { name });
  const s = SCRIPT.find((x) => x.id === step.id)!;
  return fill(s.say[lang], { name, medicine: med ? `${med.name}${med.strength ? ` ${med.strength}` : ""}` : "" });
}

export async function buildSteps(senior: Senior, lang: Language): Promise<EngineStep[]> {
  const consent = await latestConsent(senior.id);
  const meds = await dueMedicines(senior);
  const steps: EngineStep[] = [];
  if (!consent) steps.push({ kind: "consent" });
  for (const id of ["greet", "sleep", "food"] as ScriptStepId[]) steps.push({ kind: "script", id });
  for (const med of meds) steps.push({ kind: "script", id: "medicine", medicine: med });
  steps.push({ kind: "script", id: "problem" });
  steps.push({ kind: "script", id: "needs" });
  steps.push({ kind: "script", id: "message" });
  steps.push({ kind: "script", id: "close" });
  return steps;
}

export async function startSimulatorCall(senior: Senior, lang?: Language): Promise<EnginePrompt> {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const check = await canCallSenior(senior);
  if (!check.allowed) {
    const reason =
      check.reason === "paused"
        ? `Calls are paused until ${senior.callsPausedUntil ? senior.callsPausedUntil.toISOString() : ""}. Kaalaji will not call during a pause.`
        : "This parent has not given consent yet. A call can only begin with their consent.";
    return {
      callId: 0,
      status: "ended",
      step: check.reason,
      line: reason,
      replies: [],
      keypad: [],
      done: true,
      outcome: check.reason === "paused" ? "paused" : "declined",
    };
  }
  const language = (lang ?? senior.language) as Language;
  const now = new Date();
  const [res] = await db.insert(calls).values({
    familyId: senior.familyId,
    seniorId: senior.id,
    kind: "check_in",
    scheduledAt: now,
    attempts: 1,
    status: "in_progress",
    startedAt: now,
    language,
    engine: "simulator",
    transcript: [],
  });
  const callId = Number(res.insertId);
  const steps = await buildSteps(senior, language);
  const session: Session = { callId, seniorId: senior.id, familyId: senior.familyId, language, steps, index: 0, answers: [], startedAt: Date.now() };
  sessions.set(callId, session);

  const step = steps[0];
  const line = lineFor(step, language, senior.preferredName, step.kind === "script" ? step.medicine : undefined);
  await appendTranscript(callId, { role: "kaalaji", text: line, step: step.kind === "consent" ? "consent" : step.id, at: now.toISOString() });
  await logAudit({ familyId: senior.familyId, action: "call.started", entity: "call", entityId: callId, meta: "simulator" });
  return {
    callId,
    status: "in_progress",
    step: step.kind === "consent" ? "consent" : step.id,
    line,
    replies: stepReplies(step, language, senior.preferredName),
    keypad: [],
    medicineId: step.kind === "script" ? step.medicine?.id : undefined,
    done: false,
  };
}

async function appendTranscript(callId: number, line: TranscriptLine) {
  const db = await getDb();
  if (!db) return;
  const [row] = await db.select({ transcript: calls.transcript }).from(calls).where(eq(calls.id, callId)).limit(1);
  const transcript = [...(row?.transcript ?? []), line];
  await db.update(calls).set({ transcript }).where(eq(calls.id, callId));
}

async function logDose(senior: Senior, medicine: Medicine, answer: "taken" | "missed" | "unsure") {
  const db = await getDb();
  if (!db) return;
  const scheduledAt = new Date();
  await db.insert(doseEvents).values({
    familyId: senior.familyId,
    seniorId: senior.id,
    medicineId: medicine.id,
    scheduledAt,
    status: answer,
    source: "call",
  });
  if (answer === "taken" && medicine.stockCount > 0) {
    await db.update(medicines).set({ stockCount: Math.max(0, medicine.stockCount - 1) }).where(eq(medicines.id, medicine.id));
  }
  if (answer !== "taken" && medicine.critical) {
    const recent = await db
      .select()
      .from(doseEvents)
      .where(
        and(
          eq(doseEvents.medicineId, medicine.id),
          eq(doseEvents.status, "missed"),
          gte(doseEvents.scheduledAt, addDays(new Date(), -2)),
        ),
      );
    if (recent.length >= 2) {
      await createAlert({
        familyId: senior.familyId,
        seniorId: senior.id,
        level: "high",
        kind: "missed_critical_dose",
        summary: `${medicine.name} ${medicine.strength} was missed ${recent.length} times in the last two days. Please check in with ${senior.preferredName}.`,
      });
    }
  }
}

async function finishCall(session: Session, outcome: EnginePrompt["outcome"], status: "answered" | "declined") {
  const db = await getDb();
  if (!db) return;
  const merged = mergeUnderstanding(session.answers);
  const senior = (await db.select().from(seniors).where(eq(seniors.id, session.seniorId)).limit(1))[0];
  const now = new Date();
  await db
    .update(calls)
    .set({ status, endedAt: now })
    .where(eq(calls.id, session.callId));

  if (status === "answered") {
    const [ci] = await db.insert(checkins).values({
      familyId: session.familyId,
      seniorId: session.seniorId,
      callId: session.callId,
      day: dateKey(now),
      mood: merged.mood,
      moodReasonWords: merged.moodReasonWords,
      sleep: merged.sleep,
      food: merged.food,
      problems: merged.problems,
      needs: merged.needs,
      messageForFamily: merged.message,
      redFlags: merged.redFlags,
      extraction: { method: "keyword + model", confidence: merged.confidence },
    });
    const checkinId = Number(ci.insertId);
    if (merged.message) {
      await db.insert(messages).values({
        familyId: session.familyId,
        seniorId: session.seniorId,
        direction: "from_senior",
        body: merged.message,
        authorName: senior?.preferredName ?? "Parent",
      });
    }
    for (const need of merged.needs) {
      await db.insert(needs).values({
        familyId: session.familyId,
        seniorId: session.seniorId,
        kind: need.kind as NeedKind,
        details: need.details,
        requestedBy: senior?.preferredName ?? "Parent",
        status: "open",
      });
    }
    if (merged.problems.length > 0 && merged.redFlags.length === 0) {
      await createAlert({
        familyId: session.familyId,
        seniorId: session.seniorId,
        level: "high",
        kind: "reported_problem",
        summary: `${senior?.preferredName ?? "Your parent"} mentioned: “${merged.problems[0]}”. Please give them a call today.`,
        sourceRef: `checkin:${checkinId}`,
      });
    }
  }
  await logAudit({ familyId: session.familyId, action: `call.${outcome ?? status}`, entity: "call", entityId: session.callId });
  sessions.delete(session.callId);
}

export async function replyToCall(callId: number, text: string): Promise<EnginePrompt> {
  const session = sessions.get(callId);
  if (!session) throw new Error("This call has ended. Start a new call.");
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const senior = (await db.select().from(seniors).where(eq(seniors.id, session.seniorId)).limit(1))[0];
  if (!senior) throw new Error("Parent not found");
  const step = session.steps[session.index];
  const lang = session.language;
  const stepId = step.kind === "consent" ? "consent" : step.id;
  const understanding = understandReply(stepId as ScriptStepId, text, lang);
  session.answers.push(understanding);
  await appendTranscript(callId, { role: "senior", text, step: stepId, at: new Date().toISOString() });

  const base = { callId, replies: [] as string[], keypad: [] as { key: string; label: string }[] };

  // A red flag ends the normal script at once.
  if (understanding.redFlags.length > 0) {
    const line = EMERGENCY_SCRIPT[lang];
    await appendTranscript(callId, { role: "kaalaji", text: line, step: "emergency", at: new Date().toISOString() });
    await createAlert({
      familyId: session.familyId,
      seniorId: session.seniorId,
      level: "urgent",
      kind: "red_flag",
      summary: `${senior.preferredName} said: “${text}”. Possible emergency — call ${HELPLINE.emergency} or the neighbour now.`,
      sourceRef: `call:${callId}`,
    });
    await finishCall(session, "red_flag", "answered");
    return {
      ...base,
      status: "ended",
      step: "emergency",
      line,
      done: true,
      outcome: "red_flag",
      summary: `Urgent alert raised for ${senior.preferredName}. Your family and coordinator have been told.`,
    };
  }

  if (understanding.pauseRequest) {
    const until = addDays(new Date(), 2);
    await db.update(seniors).set({ callsPausedUntil: until }).where(eq(seniors.id, senior.id));
    const line =
      lang === "kn"
        ? "ಸರಿ, ನಾಳೆ ಕರೆ ಮಾಡುವುದಿಲ್ಲ. ಪ್ರಯಾಣ ಚೆನ್ನಾಗಿರಲಿ."
        : lang === "hi"
          ? "ठीक है, कल फ़ोन नहीं करूँगी। यात्रा शुभ हो।"
          : "Of course. I won't call tomorrow. Safe travels, and I'll ring you again after that.";
    await appendTranscript(callId, { role: "kaalaji", text: line, step: "pause", at: new Date().toISOString() });
    await finishCall(session, "paused", "answered");
    return { ...base, status: "ended", step: "pause", line, done: true, outcome: "paused", summary: "Calls are paused as asked." };
  }

  let extraLine: string | null = null;
  if (understanding.medicalQuestion) extraLine = MEDICAL_REFUSAL[lang];

  if (step.kind === "consent") {
    if (understanding.consentGiven) {
      await db.insert(seniorConsents).values({
        seniorId: senior.id,
        familyId: senior.familyId,
        scopes: DEFAULT_SCOPES,
        givenBy: "senior",
        evidence: `Call ${callId} on ${new Date().toISOString()}`,
        givenAt: new Date(),
      });
    } else {
      const line =
        lang === "kn"
          ? "ಸರಿ, ನೀವು ಸಿದ್ಧರಾದಾಗ ಹೇಳಿ. ನಾನು ಈಗ ಕರೆ ಮುಗಿಸುತ್ತೇನೆ."
          : lang === "hi"
            ? "ठीक है, जब आप तैयार हों बता दीजिए। मैं अभी कॉल समाप्त करती हूँ।"
            : "That's okay. Whenever you're ready, tell your family. I'll end the call here.";
      await appendTranscript(callId, { role: "kaalaji", text: line, step: "consent", at: new Date().toISOString() });
      await finishCall(session, "declined", "declined");
      return { ...base, status: "ended", step: "consent", line, done: true, outcome: "declined" };
    }
  }

  if (step.kind === "script" && step.id === "medicine" && step.medicine) {
    const answer = understanding.doseAnswer === "unknown" ? "unsure" : understanding.doseAnswer;
    await logDose(senior, step.medicine, answer);
  }

  const ack =
    extraLine ??
    (step.kind === "script"
      ? SCRIPT.find((s) => s.id === step.id)!.acknowledgement[lang]
      : APPROVED_ACKNOWLEDGEMENTS[lang][0]);
  await appendTranscript(callId, { role: "kaalaji", text: ack, step: stepId, at: new Date().toISOString() });

  session.index += 1;
  if (session.index >= session.steps.length) {
    await finishCall(session, "answered", "answered");
    return {
      ...base,
      status: "ended",
      step: "close",
      line: ack,
      done: true,
      outcome: "answered",
      summary: "Check-in complete. Your family can see it now.",
    };
  }
  const next = session.steps[session.index];
  const line = lineFor(next, lang, senior.preferredName, next.kind === "script" ? next.medicine : undefined);
  await appendTranscript(callId, { role: "kaalaji", text: line, step: next.kind === "consent" ? "consent" : next.id, at: new Date().toISOString() });
  return {
    ...base,
    status: "in_progress",
    step: next.kind === "consent" ? "consent" : next.id,
    line,
    replies: stepReplies(next, lang, senior.preferredName),
    medicineId: next.kind === "script" ? next.medicine?.id : undefined,
    done: false,
  };
}

export async function keypadPress(callId: number, key: string): Promise<EnginePrompt> {
  const session = sessions.get(callId);
  if (!session) throw new Error("This call has ended.");
  const lang = session.language;
  if (key === "1") return replyToCall(callId, lang === "kn" ? "ಚೆನ್ನಾಗಿದ್ದೇನೆ" : lang === "hi" ? "मैं ठीक हूँ" : "I'm fine");
  if (key === "2") return replyToCall(callId, lang === "kn" ? "ನನಗೆ ಸಹಾಯ ಬೇಕು" : lang === "hi" ? "मुझे मदद चाहिए" : "I need help");
  if (key === "3") return replyToCall(callId, "Please call me later");
  return replyToCall(callId, "I'd like to speak to someone");
}

export async function hangUp(callId: number) {
  const session = sessions.get(callId);
  if (!session) return;
  const db = await getDb();
  if (db) await db.update(calls).set({ status: "declined", endedAt: new Date() }).where(eq(calls.id, callId));
  await logAudit({ familyId: session.familyId, action: "call.hangup", entity: "call", entityId: callId });
  sessions.delete(callId);
}

export async function listSimulatorSeniors() {
  const db = await getDb();
  if (!db) return [];
  const rows = await db
    .select({ senior: seniors, family: families })
    .from(seniors)
    .innerJoin(families, eq(families.id, seniors.familyId));
  return rows;
}

export async function recentCheckinsForSenior(seniorId: number, limit = 30) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(checkins).where(eq(checkins.seniorId, seniorId)).orderBy(desc(checkins.createdAt)).limit(limit);
}
