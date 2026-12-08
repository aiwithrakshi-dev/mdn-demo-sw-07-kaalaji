/*!
 * Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import { eq, sql } from "drizzle-orm";
import { getDb } from "./db";
import {
  alertSteps,
  alerts,
  auditLog,
  bookings,
  callScripts,
  calls,
  checkins,
  doseEvents,
  families,
  integrations,
  invites,
  memberships,
  medicines,
  messages,
  needs,
  notes,
  notifications,
  passwordResets,
  redFlagPhrases,
  seniorConsents,
  seniors,
  sessions,
  tasks,
  users,
  vendorUsers,
  vendors,
  weeklyReports,
} from "../drizzle/schema";
import { hashPassword } from "./auth";
import { SCRIPT, SCRIPT_VERSION, APPROVED_ACKNOWLEDGEMENTS, RED_FLAG_PHRASES, type Language } from "../shared/scripts";
import { buildWeeklyReport, DEFAULT_SCOPES, IST, dateKey, fmtDate, fmtInZone } from "./domain";

let rngState = 27;
function rand() {
  rngState |= 0;
  rngState = (rngState + 0x6d2b79f5) | 0;
  let t = Math.imul(rngState ^ (rngState >>> 15), 1 | rngState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

const iid = (r: unknown) => Number((r as { insertId?: number }).insertId ?? 0);

async function insertRows(db: NonNullable<Awaited<ReturnType<typeof getDb>>>, table: never, rows: unknown[]) {
  const ids: number[] = [];
  for (const row of rows) {
    const res = (await db.insert(table as never).values(row as never)) as unknown as [{ insertId: number }, unknown];
    ids.push(Number(res[0].insertId));
  }
  return ids;
}

const daysAgo = (n: number, hourIST = 9, minute = 30) => {
  const now = new Date();
  const istNow = new Date(now.getTime() + 5.5 * 3600 * 1000);
  const y = istNow.getUTCFullYear();
  const m = istNow.getUTCMonth();
  const d = istNow.getUTCDate() - n;
  return new Date(Date.UTC(y, m, d, hourIST - 5, minute - 30));
};

const PASSWORD = "Demo@12345";

async function wipe(db: NonNullable<Awaited<ReturnType<typeof getDb>>>) {
  for (const table of [
    weeklyReports, tasks, notes, messages, alertSteps, alerts, bookings, needs, vendors, vendorUsers,
    checkins, calls, doseEvents, medicines, seniorConsents, seniors, invites, passwordResets,
    notifications, auditLog, callScripts, redFlagPhrases, integrations, sessions, memberships, families, users,
  ]) {
    await db.delete(table);
  }
}

export async function seedDemoData(force = false) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.execute(sql`SELECT GET_LOCK("kaalaji_seed", 30)`);
  const existing = await db.select().from(families).limit(1);
  const existingUsers = await db.select().from(users).limit(1);
  if (existing.length > 0 && !force) {
    await db.execute(sql`SELECT RELEASE_LOCK("kaalaji_seed")`);
    return { seeded: false, message: "Demo data already present." };
  }
  if (existing.length > 0 || existingUsers.length > 0) await wipe(db);
  rngState = 27;

  const pw = await hashPassword(PASSWORD);
  const userIdsList = await insertRows(db, users as never, [
      { email: "priya@raofamily.demo", name: "Priya Rao", passwordHash: pw, platformRole: "family", timeZone: "Asia/Kolkata", language: "en" },
      { email: "arjun@raofamily.demo", name: "Arjun Rao", passwordHash: pw, platformRole: "family", timeZone: "Asia/Dubai", language: "en" },
      { email: "vikram@sharmafamily.demo", name: "Vikram Sharma", passwordHash: pw, platformRole: "family", timeZone: "America/Los_Angeles", language: "en" },
      { email: "deepa@gowdafamily.demo", name: "Deepa Gowda", passwordHash: pw, platformRole: "family", timeZone: "Asia/Kolkata", language: "en" },
      { email: "coordinator@kaalaji.demo", name: "Meera Nair", passwordHash: pw, platformRole: "coordinator", timeZone: "Asia/Kolkata", language: "en" },
      { email: "farah@kaalaji.demo", name: "Farah Khan", passwordHash: pw, platformRole: "coordinator", timeZone: "Asia/Kolkata", language: "hi" },
      { email: "lead@kaalaji.demo", name: "Suresh Kamath", passwordHash: pw, platformRole: "coordinator_lead", timeZone: "Asia/Kolkata", language: "en" },
      { email: "vendor@hassannurses.demo", name: "Hassan Home Nurses", passwordHash: pw, platformRole: "vendor", timeZone: "Asia/Kolkata", language: "kn" },
      { email: "vendor@mysurulabs.demo", name: "Mysuru Path Labs", passwordHash: pw, platformRole: "vendor", timeZone: "Asia/Kolkata", language: "kn" },
      { email: "admin@kaalaji.demo", name: "Kaalaji Admin", passwordHash: pw, platformRole: "admin", timeZone: "Asia/Kolkata", language: "en" },
    ]);
  const ids = userIdsList;
  const [priya, arjun, vikram, deepa, meera, farah, lead, vendorNurse, vendorLab, admin] = ids;

  const familyIds = await insertRows(db, families as never, [
      { name: "Rao family", plan: "Care Together", coordinatorId: meera },
      { name: "Sharma family", plan: "Care Together", coordinatorId: farah },
      { name: "Gowda family", plan: "Care Essential", coordinatorId: meera },
    ]);
  const [raoId, sharmaId, gowdaId] = familyIds;

  await db.insert(memberships).values([
    { familyId: raoId, userId: priya, role: "admin", relationship: "Daughter" },
    { familyId: raoId, userId: arjun, role: "member", relationship: "Son" },
    { familyId: sharmaId, userId: vikram, role: "admin", relationship: "Son" },
    { familyId: gowdaId, userId: deepa, role: "admin", relationship: "Daughter" },
  ]);

  const seniorIdsList = await insertRows(db, seniors as never, [
    {
      familyId: raoId, slug: "lakshmi", preferredName: "Amma (Lakshmi)", fullName: "Lakshmi Rao", age: 74, language: "kn",
      phone: "+91 98450 11223", area: "Hassan, Karnataka", address: "12, Vidya Nagar, 3rd Cross, Hassan 573201",
      callWindow: { start: "09:00", end: "10:30", time: "09:30" },
      emergencyContacts: [{ name: "Savitri Hegde", relation: "Neighbour", phone: "+91 98860 44556" }, { name: "Dr. Rao Clinic", relation: "Family doctor", phone: "+91 81722 33445" }],
      doctorContacts: [{ name: "Dr. S. Rao", specialty: "General medicine", phone: "+91 81722 33445" }],
      healthNotes: "Knee osteoarthritis (left). Hates missing her morning walk. Prefers Kannada. Does not like to be fussed over.",
      status: "active",
    },
    {
      familyId: raoId, slug: "ramesh", preferredName: "Appa (Ramesh)", fullName: "Ramesh Rao", age: 78, language: "kn",
      phone: "+91 98450 11224", area: "Hassan, Karnataka", address: "12, Vidya Nagar, 3rd Cross, Hassan 573201",
      callWindow: { start: "09:00", end: "10:30", time: "09:45" },
      emergencyContacts: [{ name: "Savitri Hegde", relation: "Neighbour", phone: "+91 98860 44556" }],
      doctorContacts: [{ name: "Dr. S. Rao", specialty: "General medicine", phone: "+91 81722 33445" }],
      healthNotes: "Mild hearing loss on the right; speaks a little louder. Enjoys the morning newspaper.",
      status: "active",
    },
    {
      familyId: sharmaId, slug: "kamala", preferredName: "Kamala", fullName: "Kamala Sharma", age: 69, language: "hi",
      phone: "+91 99012 33445", area: "Mysuru, Karnataka", address: "44, Jayalakshmipuram, Mysuru 570012",
      callWindow: { start: "08:30", end: "10:00", time: "09:00" },
      emergencyContacts: [{ name: "Ramesh Iyer", relation: "Neighbour", phone: "+91 99000 55667" }],
      doctorContacts: [{ name: "Dr. Kavita Menon", specialty: "Endocrinology", phone: "+91 821 244 5566" }],
      healthNotes: "Thyroid follow-up every three months. Loves gardening in the mornings.",
      status: "active",
    },
    {
      familyId: gowdaId, slug: "shivanna", preferredName: "Shivanna", fullName: "Shivanna Gowda", age: 81, language: "kn",
      phone: "+91 94480 77889", area: "Hassan, Karnataka", address: "7, Kuvempu Road, Hassan 573201",
      callWindow: { start: "09:30", end: "11:00", time: "10:00" },
      emergencyContacts: [{ name: "Nagaraj Gowda", relation: "Neighbour", phone: "+91 94481 22334" }],
      doctorContacts: [{ name: "Dr. M. Shetty", specialty: "Geriatrics", phone: "+91 81722 99887" }],
      healthNotes: "Has been quieter since his wife passed last year. Enjoys the temple walk on Fridays.",
      status: "active",
    },
  ]);
  const seniorIds = seniorIdsList;
  const [lakshmi, ramesh, kamala, shivanna] = seniorIds;

  await db.insert(seniorConsents).values([
    { seniorId: lakshmi, familyId: raoId, scopes: { ...DEFAULT_SCOPES, healthNotes: false }, givenBy: "senior", evidence: `Consent given in a phone call on ${fmtDate(daysAgo(62))} at ${fmtInZone(daysAgo(62), IST)}.`, givenAt: daysAgo(62) },
    { seniorId: ramesh, familyId: raoId, scopes: DEFAULT_SCOPES, givenBy: "senior", evidence: `Consent given in a phone call on ${fmtDate(daysAgo(62))} at ${fmtInZone(daysAgo(62), IST)}.`, givenAt: daysAgo(62) },
    { seniorId: kamala, familyId: sharmaId, scopes: { ...DEFAULT_SCOPES, recordings: false }, givenBy: "coordinator", evidence: "Farah Khan visited Kamala on 4 November and recorded her choices on her behalf.", givenAt: daysAgo(55) },
    { seniorId: shivanna, familyId: gowdaId, scopes: { ...DEFAULT_SCOPES, healthNotes: false, recordings: false }, givenBy: "senior", evidence: `Consent given in a phone call on ${fmtDate(daysAgo(48))} at ${fmtInZone(daysAgo(48), IST)}.`, givenAt: daysAgo(48) },
  ]);

  const medIdsList = await insertRows(db, medicines as never, [
    { familyId: raoId, seniorId: lakshmi, name: "Amlodipine", strength: "5 mg", instructions: "One tablet after breakfast", times: ["09:30"], startDate: dateKey(daysAgo(90)), prescriber: "Dr. S. Rao", critical: true, stockCount: 12, refillThreshold: 10 },
    { familyId: raoId, seniorId: lakshmi, name: "Metformin", strength: "500 mg", instructions: "One tablet morning and night, after food", times: ["09:30", "21:00"], startDate: dateKey(daysAgo(90)), prescriber: "Dr. S. Rao", critical: false, stockCount: 34, refillThreshold: 10 },
    { familyId: raoId, seniorId: lakshmi, name: "Atorvastatin", strength: "10 mg", instructions: "One tablet at bedtime", times: ["21:00"], startDate: dateKey(daysAgo(90)), prescriber: "Dr. S. Rao", critical: false, stockCount: 40, refillThreshold: 10 },
    { familyId: raoId, seniorId: lakshmi, name: "Calcium + D3", strength: "500 mg", instructions: "One tablet in the evening", times: ["18:30"], startDate: dateKey(daysAgo(60)), prescriber: "Dr. S. Rao", critical: false, stockCount: 6, refillThreshold: 8 },
    { familyId: raoId, seniorId: ramesh, name: "Telmisartan", strength: "40 mg", instructions: "One tablet in the morning", times: ["09:45"], startDate: dateKey(daysAgo(90)), prescriber: "Dr. S. Rao", critical: true, stockCount: 26, refillThreshold: 10 },
    { familyId: raoId, seniorId: ramesh, name: "Ecosprin", strength: "75 mg", instructions: "One tablet at night", times: ["21:00"], startDate: dateKey(daysAgo(90)), prescriber: "Dr. S. Rao", critical: false, stockCount: 30, refillThreshold: 10 },
    { familyId: sharmaId, seniorId: kamala, name: "Metoprolol", strength: "25 mg", instructions: "One tablet after breakfast", times: ["09:00"], startDate: dateKey(daysAgo(80)), prescriber: "Dr. Kavita Menon", critical: false, stockCount: 18, refillThreshold: 10 },
    { familyId: sharmaId, seniorId: kamala, name: "Levothyroxine", strength: "50 mcg", instructions: "One tablet on an empty stomach", times: ["08:30"], startDate: dateKey(daysAgo(80)), prescriber: "Dr. Kavita Menon", critical: true, stockCount: 22, refillThreshold: 10 },
    { familyId: gowdaId, seniorId: shivanna, name: "Amlodipine", strength: "5 mg", instructions: "One tablet in the morning", times: ["10:00"], startDate: dateKey(daysAgo(70)), prescriber: "Dr. M. Shetty", critical: true, stockCount: 9, refillThreshold: 10 },
    { familyId: gowdaId, seniorId: shivanna, name: "Pantoprazole", strength: "40 mg", instructions: "One tablet before breakfast", times: ["09:30"], startDate: dateKey(daysAgo(70)), prescriber: "Dr. M. Shetty", critical: false, stockCount: 28, refillThreshold: 10 },
  ]);
  const medIds = medIdsList;
  const lakshmiMeds = medIds.slice(0, 4);
  const rameshMeds = medIds.slice(4, 6);
  const kamalaMeds = medIds.slice(6, 8);
  const shivannaMeds = medIds.slice(8, 10);

  // ---- Calls and check-ins: 60 days ----
  type SeniorPlan = { id: number; familyId: number; slug: string; name: string; language: Language; hour: number; minute: number; meds: number[]; medTimes: string[][] };
  const plans: SeniorPlan[] = [
    { id: lakshmi, familyId: raoId, slug: "lakshmi", name: "Amma", language: "kn", hour: 9, minute: 30, meds: lakshmiMeds, medTimes: [["09:30"], ["09:30", "21:00"], ["21:00"], ["18:30"]] },
    { id: ramesh, familyId: raoId, slug: "ramesh", name: "Appa", language: "kn", hour: 9, minute: 45, meds: rameshMeds, medTimes: [["09:45"], ["21:00"]] },
    { id: kamala, familyId: sharmaId, slug: "kamala", name: "Kamala", language: "hi", hour: 9, minute: 0, meds: kamalaMeds, medTimes: [["09:00"], ["08:30"]] },
    { id: shivanna, familyId: gowdaId, slug: "shivanna", name: "Shivanna", language: "kn", hour: 10, minute: 0, meds: shivannaMeds, medTimes: [["10:00"], ["09:30"]] },
  ];

  const moods: Record<string, { i: number; mood: "good" | "okay" | "low"; words: string; sleep: string; food: string }[]> = {
    lakshmi: [
      { i: 40, mood: "low", words: "ಮನಸ್ಸು ಬೇಜಾರಾಗಿದೆ, ಒಂಟಿಯಾಗಿದ್ದೇನೆ", sleep: "poor", food: "eaten" },
      { i: 39, mood: "low", words: "ಸ್ವಲ್ಪ ಸುಸ್ತಾಗಿದೆ", sleep: "poor", food: "eaten" },
      { i: 38, mood: "low", words: "ಮನಸ್ಸಿಗೆ ಸರಿಯಿಲ್ಲ", sleep: "poor", food: "not_eaten" },
      { i: 10, mood: "okay", words: "ಮೊಣಕಾಲಿನಲ್ಲಿ ಸ್ವಲ್ಪ ನೋವು ಇದೆ", sleep: "good", food: "eaten" },
      { i: 0, mood: "good", words: "ಚೆನ್ನಾಗಿದ್ದೇನೆ", sleep: "good", food: "eaten" },
    ],
    ramesh: [{ i: 0, mood: "good", words: "ಚೆನ್ನಾಗಿದ್ದೇನೆ", sleep: "good", food: "eaten" }],
    kamala: [{ i: 0, mood: "good", words: "मैं ठीक हूँ", sleep: "good", food: "eaten" }],
    shivanna: [
      { i: 6, mood: "low", words: "ಒಂಟಿಯಾಗಿದ್ದೇನೆ", sleep: "poor", food: "eaten" },
      { i: 5, mood: "low", words: "ಮನಸ್ಸಿಗೆ ಸರಿಯಿಲ್ಲ", sleep: "poor", food: "eaten" },
      { i: 4, mood: "low", words: "ಸ್ವಲ್ಪ ಬೇಜಾರು", sleep: "good", food: "not_eaten" },
      { i: 3, mood: "low", words: "ಒಂಟಿಯಾಗಿದ್ದೇನೆ", sleep: "poor", food: "eaten" },
      { i: 2, mood: "okay", words: "ಪರವಾಗಿಲ್ಲ", sleep: "good", food: "eaten" },
      { i: 1, mood: "low", words: "ಮನಸ್ಸಿಗೆ ಸರಿಯಿಲ್ಲ", sleep: "poor", food: "eaten" },
    ],
  };

  let callSeq = 0;
  for (const plan of plans) {
    for (let i = 59; i >= 0; i--) {
      if (plan.slug === "lakshmi" && i === 25) continue;
      if (plan.slug === "kamala" && (i === 12 || i === 11)) continue;
      if (plan.slug === "shivanna" && i === 0) continue;
      const scheduled = daysAgo(i, plan.hour, plan.minute);
      const override = moods[plan.slug].find((m) => m.i === i);
      const mood = override?.mood ?? (rand() > 0.88 ? "okay" : "good");
      const words = override?.words ?? (mood === "good" ? (plan.language === "hi" ? "मैं ठीक हूँ" : "ಚೆನ್ನಾಗಿದ್ದೇನೆ") : "ಸ್ವಲ್ಪ ಸುಸ್ತಾಗಿದೆ");
      const transcript = [
        { role: "kaalaji" as const, text: "ನಮಸ್ಕಾರ, ಇದು ಕಾಳಜಿ. ಹೇಗಿದ್ದೀರಿ?", step: "greet", at: scheduled.toISOString() },
        { role: "senior" as const, text: words, step: "greet", at: new Date(scheduled.getTime() + 4000).toISOString() },
        { role: "kaalaji" as const, text: "ಧನ್ಯವಾದ. ದಿನವು ಚೆನ್ನಾಗಿರಲಿ.", step: "close", at: new Date(scheduled.getTime() + 60000).toISOString() },
      ];
      const [callRes] = await db.insert(calls).values({
        familyId: plan.familyId, seniorId: plan.id, kind: "check_in", scheduledAt: scheduled, attempts: 1,
        status: "answered", startedAt: scheduled, endedAt: new Date(scheduled.getTime() + 112000),
        transcript, language: plan.language, engine: "simulator",
      });
      callSeq += 1;
      const callId = iid(callRes);
      await db.insert(checkins).values({
        familyId: plan.familyId, seniorId: plan.id, callId, day: dateKey(scheduled), createdAt: scheduled,
        mood, moodReasonWords: words, sleep: override?.sleep ?? "good", food: override?.food ?? "eaten",
        problems: plan.slug === "lakshmi" && i === 10 ? ["ಮೊಣಕಾಲಿನಲ್ಲಿ ಸ್ವಲ್ಪ ನೋವು ಇದೆ"] : [],
        needs: [], messageForFamily: i === 1 && plan.slug === "lakshmi" ? "ನಾನು ಅವರನ್ನು ಮಿಸ್ ಮಾಡುತ್ತಿದ್ದೇನೆ" : null,
        redFlags: [], extraction: { method: "keyword + model", confidence: 0.86 },
      });
      if (i === 1 && plan.slug === "lakshmi") {
        await db.insert(messages).values({ familyId: raoId, seniorId: lakshmi, direction: "from_senior", body: "ನಾನು ಅವರನ್ನು ಮಿಸ್ ಮಾಡುತ್ತಿದ್ದೇನೆ (I miss them)", authorName: "Amma", createdAt: scheduled });
      }
    }
  }

  // ---- Doses: 14 days ----
  for (const plan of plans) {
    for (let i = 13; i >= 0; i--) {
      for (const [mi, medId] of plan.meds.entries()) {
        for (const time of plan.medTimes[mi]) {
          const [h, m] = time.split(":").map(Number);
          const when = daysAgo(i, h, m);
          let status: "taken" | "missed" | "unsure" = rand() > 0.06 ? "taken" : "missed";
          if (plan.slug === "lakshmi" && i >= 9 && i <= 6 && mi === 0) status = "missed";
          if (plan.slug === "lakshmi" && i === 4 && mi === 1) status = "unsure";
          if (plan.slug === "shivanna" && i < 3 && mi === 1) status = "missed";
          await db.insert(doseEvents).values({
            familyId: plan.familyId, seniorId: plan.id, medicineId: medId, scheduledAt: when, status, source: i === 0 ? "call" : "reminder",
          });
        }
      }
    }
  }

  // ---- Vendors ----
  const vendorIdsList = await insertRows(db, vendors as never, [
    { name: "Hassan Home Nurses", kind: "nurse", areas: ["Hassan", "Belur"], verified: true, verificationDocs: "Nursing council registration, ID verified 12 Oct", priceList: [{ item: "Nurse home visit (1 hour)", price: 450 }, { item: "Injection at home", price: 250 }], contact: "+91 81722 45566", ratingInternal: 5 },
    { name: "Mysuru Path Labs", kind: "lab", areas: ["Hassan", "Mysuru"], verified: true, verificationDocs: "NABL certificate, lab licence checked 3 Nov", priceList: [{ item: "Home sample collection", price: 350 }, { item: "Basic blood panel", price: 900 }], contact: "+91 821 244 7788", ratingInternal: 4 },
    { name: "SafeRide Drivers", kind: "driver", areas: ["Hassan"], verified: true, verificationDocs: "Driving licence and police verification on file", priceList: [{ item: "Hospital visit (round trip)", price: 600 }, { item: "Local errand", price: 300 }], contact: "+91 94481 66778", ratingInternal: 4 },
    { name: "Kaveri Physio Care", kind: "physio", areas: ["Mysuru"], verified: true, verificationDocs: "Physiotherapy degree and clinic registration checked", priceList: [{ item: "Home physiotherapy session", price: 500 }], contact: "+91 821 233 4455", ratingInternal: 5 },
    { name: "Hassan Caregivers", kind: "caregiver", areas: ["Hassan"], verified: false, verificationDocs: "Waiting for ID and reference checks", priceList: [{ item: "Attendant (8 hours)", price: 700 }], contact: "+91 98860 11223", ratingInternal: 0 },
    { name: "Mysuru Night Nurses", kind: "nurse", areas: ["Mysuru"], verified: false, verificationDocs: "Application received, documents pending", priceList: [{ item: "Night nurse", price: 1100 }], contact: "+91 99000 88776", ratingInternal: 0 },
  ]);
  const vendorIds = vendorIdsList;
  await db.insert(vendorUsers).values([
    { vendorId: vendorIds[0], userId: vendorNurse },
    { vendorId: vendorIds[1], userId: vendorLab },
  ]);

  // ---- Needs and bookings ----
  const needIdsList = await insertRows(db, needs as never, [
    { familyId: raoId, seniorId: lakshmi, kind: "lab", details: "Routine blood test advised by Dr. Rao. Home collection preferred.", requestedBy: "Amma", status: "done", createdAt: daysAgo(7) },
    { familyId: raoId, seniorId: lakshmi, kind: "driver", details: "Visit to Dr. Rao clinic on Saturday morning.", requestedBy: "Priya Rao", status: "booked", createdAt: daysAgo(2) },
    { familyId: gowdaId, seniorId: shivanna, kind: "nurse", details: "Blood pressure check and a friendly visit.", requestedBy: "Deepa Gowda", status: "done", createdAt: daysAgo(12) },
    { familyId: sharmaId, seniorId: kamala, kind: "physio", details: "Knee exercises, three sessions this month.", requestedBy: "Vikram Sharma", status: "done", createdAt: daysAgo(25) },
    { familyId: sharmaId, seniorId: kamala, kind: "groceries", details: "Monthly groceries and vegetables.", requestedBy: "Kamala", status: "open", createdAt: daysAgo(1) },
    { familyId: sharmaId, seniorId: kamala, kind: "nurse", details: "A nurse to check blood pressure and review medicines on Friday morning.", requestedBy: "Vikram Sharma", status: "booked", createdAt: daysAgo(1) },
  ]);
  const needIds = needIdsList;

  await db.insert(bookings).values([
    { familyId: raoId, needId: needIds[0], vendorId: vendorIds[1], seniorId: lakshmi, slotStart: daysAgo(5, 8), slotEnd: daysAgo(5, 9), status: "completed", priceShown: 350, visitNote: "Sample collected at 8:10 am. Report will be sent to the family by the lab directly.", completedAt: daysAgo(5, 9) },
    { familyId: raoId, needId: needIds[1], vendorId: vendorIds[2], seniorId: lakshmi, slotStart: daysAgo(-2, 9), slotEnd: daysAgo(-2, 11), status: "accepted", priceShown: 600 },
    { familyId: gowdaId, needId: needIds[2], vendorId: vendorIds[0], seniorId: shivanna, slotStart: daysAgo(10, 10), slotEnd: daysAgo(10, 11), status: "completed", priceShown: 450, visitNote: "BP checked and recorded on the visit sheet. Shivanna was cheerful and had eaten breakfast.", completedAt: daysAgo(10, 11) },
    { familyId: sharmaId, needId: needIds[3], vendorId: vendorIds[3], seniorId: kamala, slotStart: daysAgo(20, 10), slotEnd: daysAgo(20, 11), status: "completed", priceShown: 500, visitNote: "Knee exercises taught; Kamala practised them twice.", completedAt: daysAgo(20, 11) },
    { familyId: sharmaId, needId: needIds[3], vendorId: vendorIds[3], seniorId: kamala, slotStart: daysAgo(14, 10), slotEnd: daysAgo(14, 11), status: "completed", priceShown: 500, visitNote: "Second session completed.", completedAt: daysAgo(14, 11) },
    { familyId: sharmaId, needId: needIds[3], vendorId: vendorIds[3], seniorId: kamala, slotStart: daysAgo(7, 10), slotEnd: daysAgo(7, 11), status: "completed", priceShown: 500, visitNote: "Third session completed. Walking more comfortably.", completedAt: daysAgo(7, 11) },
    { familyId: sharmaId, needId: needIds[5], vendorId: vendorIds[0], seniorId: kamala, slotStart: daysAgo(-3, 10), slotEnd: daysAgo(-3, 11), status: "requested", priceShown: 450 },
  ]);

  // ---- Alerts ----
  const alertIdsList = await insertRows(db, alerts as never, [
    { familyId: raoId, seniorId: lakshmi, level: "urgent", kind: "red_flag", summary: "Amma said she fell in the bathroom and could not get up. Emergency script played; neighbour contacted.", status: "resolved", createdAt: daysAgo(8, 9, 52), acknowledgedAt: daysAgo(8, 9, 55), resolvedNote: "Meera reached Savitri, the neighbour, who helped Amma up. Dr. Rao saw her the same evening; no fracture. Priya spoke to Amma at 8 pm.", resolvedBy: "Meera Nair", resolvedAt: daysAgo(8, 19) },
    { familyId: raoId, seniorId: lakshmi, level: "high", kind: "missed_critical_dose", summary: "Amlodipine 5 mg was missed 4 days in a row. Please check in with Amma.", status: "resolved", createdAt: daysAgo(20, 21), acknowledgedAt: daysAgo(20, 21, 30), resolvedNote: "Amma had run out of tablets. Priya arranged a refill from the pharmacy; Meera confirmed she restarted on the 5th day.", resolvedBy: "Meera Nair", resolvedAt: daysAgo(19, 11) },
    { familyId: raoId, seniorId: lakshmi, level: "watch", kind: "low_mood_trend", summary: "Mood was low on 3 of 7 days, with poor sleep. Described gently in the weekly report.", status: "resolved", createdAt: daysAgo(37), resolvedNote: "Included in the weekly report. Amma said she missed her sister's visit; Priya called her every evening that week.", resolvedBy: "Meera Nair", resolvedAt: daysAgo(36) },
    { familyId: sharmaId, seniorId: kamala, level: "watch", kind: "missed_calls", summary: "Two check-in calls were missed while Kamala was travelling to Bengaluru. Calls were paused correctly and resumed on her return.", status: "resolved", createdAt: daysAgo(12), resolvedNote: "Kamala confirmed the travel by phone; no follow-up needed.", resolvedBy: "Farah Khan", resolvedAt: daysAgo(11) },
    { familyId: gowdaId, seniorId: shivanna, level: "watch", kind: "low_mood_trend", summary: "Mood was low on 4 of the last 7 days and sleep was poor on 3 nights. A gentle note for the weekly report.", status: "open", createdAt: daysAgo(3) },
  ]);
  const alertIds = alertIdsList;
  await db.insert(alertSteps).values([
    { alertId: alertIds[0], familyId: raoId, step: 1, recipientName: "Meera Nair", recipientRole: "Care coordinator", channel: "push, SMS", sentAt: daysAgo(8, 9, 52), acknowledgedAt: daysAgo(8, 9, 55) },
    { alertId: alertIds[0], familyId: raoId, step: 2, recipientName: "Priya Rao", recipientRole: "Family admin", channel: "push, WhatsApp", sentAt: daysAgo(8, 9, 52), acknowledgedAt: daysAgo(8, 9, 56) },
    { alertId: alertIds[0], familyId: raoId, step: 3, recipientName: "Arjun Rao", recipientRole: "Family member", channel: "push, SMS", sentAt: daysAgo(8, 9, 57), acknowledgedAt: daysAgo(8, 10, 1) },
    { alertId: alertIds[0], familyId: raoId, step: 4, recipientName: "Savitri Hegde", recipientRole: "Neighbour", channel: "call", sentAt: daysAgo(8, 9, 58), acknowledgedAt: daysAgo(8, 10, 2) },
    { alertId: alertIds[1], familyId: raoId, step: 1, recipientName: "Meera Nair", recipientRole: "Care coordinator", channel: "push, SMS", sentAt: daysAgo(20, 21), acknowledgedAt: daysAgo(20, 21, 30) },
    { alertId: alertIds[1], familyId: raoId, step: 2, recipientName: "Priya Rao", recipientRole: "Family admin", channel: "push, WhatsApp", sentAt: daysAgo(20, 21), acknowledgedAt: daysAgo(20, 22) },
    { alertId: alertIds[2], familyId: raoId, step: 1, recipientName: "Meera Nair", recipientRole: "Care coordinator", channel: "push, SMS", sentAt: daysAgo(37), acknowledgedAt: daysAgo(37) },
    { alertId: alertIds[3], familyId: sharmaId, step: 1, recipientName: "Farah Khan", recipientRole: "Care coordinator", channel: "push, SMS", sentAt: daysAgo(12), acknowledgedAt: daysAgo(12) },
    { alertId: alertIds[3], familyId: sharmaId, step: 2, recipientName: "Vikram Sharma", recipientRole: "Family admin", channel: "push, WhatsApp", sentAt: daysAgo(12), acknowledgedAt: daysAgo(12) },
    { alertId: alertIds[4], familyId: gowdaId, step: 1, recipientName: "Meera Nair", recipientRole: "Care coordinator", channel: "push, SMS", sentAt: daysAgo(3) },
    { alertId: alertIds[4], familyId: gowdaId, step: 2, recipientName: "Deepa Gowda", recipientRole: "Family admin", channel: "push, WhatsApp", sentAt: daysAgo(3), acknowledgedAt: daysAgo(3) },
  ]);

  await db.insert(messages).values([
    { familyId: raoId, seniorId: lakshmi, direction: "to_senior", body: "Amma, I'm sending the new photos of the children. I'll call on Sunday evening.", authorName: "Priya Rao", heardAt: daysAgo(2, 9, 32) },
    { familyId: gowdaId, seniorId: shivanna, direction: "to_senior", body: "Appa, I'll come on Saturday with the grandchildren.", authorName: "Deepa Gowda" },
  ]);

  await db.insert(notes).values([
    { familyId: raoId, seniorId: lakshmi, author: "Meera Nair", body: "Spoke to Amma after the fall. She is walking with the stick and is cheerful. Savitri checks in each morning.", createdAt: daysAgo(7) },
    { familyId: gowdaId, seniorId: shivanna, author: "Meera Nair", body: "Shivanna is quieter this week. He said he misses his wife. I will call him on Friday and ask Deepa to visit.", createdAt: daysAgo(2) },
  ]);

  await db.insert(tasks).values([
    { familyId: raoId, coordinatorId: meera, title: "Confirm Amma's refill of Amlodipine with the pharmacy", dueAt: daysAgo(-1, 12), doneAt: null },
    { familyId: gowdaId, coordinatorId: meera, title: "Call Shivanna on Friday and update Deepa", dueAt: daysAgo(-2, 17), doneAt: null },
    { familyId: raoId, coordinatorId: meera, title: "Check that the driver booking reminder call goes out", dueAt: daysAgo(-1, 18), doneAt: daysAgo(0, 8) },
  ]);

  await db.insert(callScripts).values(
    (["kn", "hi", "en"] as Language[]).map((language) => ({
      language,
      version: SCRIPT_VERSION,
      steps: SCRIPT.map((s) => ({ id: s.id, say: s.say[language], acknowledgement: s.acknowledgement[language] })),
      acknowledgements: APPROVED_ACKNOWLEDGEMENTS[language],
      status: "approved",
    })),
  );
  await db.insert(redFlagPhrases).values(
    (["en", "hi", "kn"] as Language[]).flatMap((language) => RED_FLAG_PHRASES[language].map((phrase) => ({ language, phrase, level: "urgent" }))),
  );
  await db.insert(integrations).values([
    { kind: "telephony", mode: "simulated" },
    { kind: "whatsapp", mode: "simulated" },
    { kind: "sms", mode: "simulated" },
  ]);

  // ---- Weekly reports for the last two Sundays ----
  for (const plan of plans) {
    for (const weeksAgo of [1, 2]) {
      const sunday = daysAgo(weeksAgo * 7);
      const start = new Date(sunday.getTime() - 6 * 24 * 3600 * 1000);
      const content = await buildWeeklyReport(plan.familyId, plan.id, start);
      await db.insert(weeklyReports).values({ familyId: plan.familyId, seniorId: plan.id, weekStart: content.weekStart, weekEnd: content.weekEnd, content });
    }
  }

  await db.execute(sql`SELECT RELEASE_LOCK("kaalaji_seed")`);
  console.info(`[seed] Kaalaji demo data ready (${callSeq} check-ins). Design & developed by mydesignnexus — https://www.mydesignnexus.in/`);
  return { seeded: true, message: "Demo data seeded." };
}

if (process.argv[1]?.endsWith("seed.ts")) {
  seedDemoData(process.argv.includes("--force"))
    .then((r) => {
      console.log(r.message);
      process.exit(0);
    })
    .catch((e) => {
      console.error(e);
      process.exit(1);
    });
}
