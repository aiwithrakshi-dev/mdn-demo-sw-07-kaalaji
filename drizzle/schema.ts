/*!
 * Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

import {
  boolean,
  index,
  int,
  json,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";

const created = () => timestamp("createdAt").defaultNow().notNull();

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  email: varchar("email", { length: 320 }).notNull().unique(),
  name: varchar("name", { length: 160 }).notNull(),
  passwordHash: varchar("passwordHash", { length: 255 }).notNull(),
  platformRole: mysqlEnum("platformRole", ["family", "coordinator", "coordinator_lead", "vendor", "admin"])
    .default("family")
    .notNull(),
  timeZone: varchar("timeZone", { length: 64 }).default("Asia/Kolkata").notNull(),
  language: varchar("language", { length: 8 }).default("en").notNull(),
  failedLogins: int("failedLogins").default(0).notNull(),
  lockedUntil: timestamp("lockedUntil"),
  createdAt: created(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const sessions = mysqlTable("sessions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  tokenHash: varchar("tokenHash", { length: 128 }).notNull().unique(),
  expiresAt: timestamp("expiresAt").notNull(),
  createdAt: created(),
});

export const families = mysqlTable("families", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 160 }).notNull(),
  plan: varchar("plan", { length: 64 }).default("Care Together").notNull(),
  coordinatorId: int("coordinatorId"),
  createdAt: created(),
});

export const memberships = mysqlTable(
  "memberships",
  {
    id: int("id").autoincrement().primaryKey(),
    familyId: int("familyId").notNull(),
    userId: int("userId").notNull(),
    role: mysqlEnum("role", ["admin", "member"]).default("member").notNull(),
    relationship: varchar("relationship", { length: 64 }).default("Child").notNull(),
    createdAt: created(),
  },
  (t) => [index("memberships_family_idx").on(t.familyId), index("memberships_user_idx").on(t.userId)],
);

export const seniors = mysqlTable(
  "seniors",
  {
    id: int("id").autoincrement().primaryKey(),
    familyId: int("familyId").notNull(),
    slug: varchar("slug", { length: 80 }).notNull().unique(),
    preferredName: varchar("preferredName", { length: 120 }).notNull(),
    fullName: varchar("fullName", { length: 160 }).notNull(),
    age: int("age").default(70).notNull(),
    language: varchar("language", { length: 8 }).default("kn").notNull(),
    phone: varchar("phone", { length: 40 }).default("").notNull(),
    area: varchar("area", { length: 120 }).default("").notNull(),
    address: text("address"),
    callWindow: json("callWindow").$type<{ start: string; end: string; time: string }>(),
    callsPausedUntil: timestamp("callsPausedUntil"),
    emergencyContacts: json("emergencyContacts").$type<{ name: string; relation: string; phone: string }[]>(),
    doctorContacts: json("doctorContacts").$type<{ name: string; specialty: string; phone: string }[]>(),
    healthNotes: text("healthNotes"),
    status: varchar("status", { length: 24 }).default("active").notNull(),
    createdAt: created(),
  },
  (t) => [index("seniors_family_idx").on(t.familyId)],
);

export type ConsentScopes = {
  calls: boolean;
  recordings: boolean;
  mood: boolean;
  medicines: boolean;
  healthNotes: boolean;
  messages: boolean;
};

export const seniorConsents = mysqlTable(
  "senior_consents",
  {
    id: int("id").autoincrement().primaryKey(),
    seniorId: int("seniorId").notNull(),
    familyId: int("familyId").notNull(),
    scopes: json("scopes").$type<ConsentScopes>().notNull(),
    givenBy: varchar("givenBy", { length: 64 }).default("senior").notNull(),
    evidence: text("evidence"),
    givenAt: timestamp("givenAt").defaultNow().notNull(),
    withdrawnAt: timestamp("withdrawnAt"),
  },
  (t) => [index("consents_senior_idx").on(t.seniorId)],
);

export const medicines = mysqlTable(
  "medicines",
  {
    id: int("id").autoincrement().primaryKey(),
    familyId: int("familyId").notNull(),
    seniorId: int("seniorId").notNull(),
    name: varchar("name", { length: 160 }).notNull(),
    strength: varchar("strength", { length: 80 }).default("").notNull(),
    instructions: varchar("instructions", { length: 255 }).default("").notNull(),
    times: json("times").$type<string[]>().notNull(),
    startDate: varchar("startDate", { length: 10 }).notNull(),
    endDate: varchar("endDate", { length: 10 }),
    prescriber: varchar("prescriber", { length: 160 }).default("").notNull(),
    critical: boolean("critical").default(false).notNull(),
    stockCount: int("stockCount").default(30).notNull(),
    refillThreshold: int("refillThreshold").default(7).notNull(),
    createdAt: created(),
  },
  (t) => [index("medicines_senior_idx").on(t.seniorId)],
);

export const doseEvents = mysqlTable(
  "dose_events",
  {
    id: int("id").autoincrement().primaryKey(),
    familyId: int("familyId").notNull(),
    seniorId: int("seniorId").notNull(),
    medicineId: int("medicineId").notNull(),
    scheduledAt: timestamp("scheduledAt").notNull(),
    status: mysqlEnum("status", ["taken", "missed", "unsure"]).notNull(),
    source: varchar("source", { length: 32 }).default("call").notNull(),
    createdAt: created(),
  },
  (t) => [index("doses_senior_idx").on(t.seniorId), index("doses_medicine_idx").on(t.medicineId)],
);

export const calls = mysqlTable(
  "calls",
  {
    id: int("id").autoincrement().primaryKey(),
    familyId: int("familyId").notNull(),
    seniorId: int("seniorId").notNull(),
    kind: varchar("kind", { length: 32 }).default("check_in").notNull(),
    scheduledAt: timestamp("scheduledAt").notNull(),
    attempts: int("attempts").default(1).notNull(),
    status: mysqlEnum("status", ["ringing", "in_progress", "answered", "missed", "declined", "failed", "paused"])
      .default("ringing")
      .notNull(),
    startedAt: timestamp("startedAt"),
    endedAt: timestamp("endedAt"),
    transcript: json("transcript").$type<{ role: "kaalaji" | "senior"; text: string; step: string; at: string }[]>(),
    language: varchar("language", { length: 8 }).default("en").notNull(),
    engine: varchar("engine", { length: 32 }).default("simulator").notNull(),
    createdAt: created(),
  },
  (t) => [index("calls_senior_idx").on(t.seniorId), index("calls_family_idx").on(t.familyId)],
);

export const checkins = mysqlTable(
  "checkins",
  {
    id: int("id").autoincrement().primaryKey(),
    familyId: int("familyId").notNull(),
    seniorId: int("seniorId").notNull(),
    callId: int("callId").notNull(),
    day: varchar("day", { length: 10 }).notNull(),
    mood: mysqlEnum("mood", ["good", "okay", "low", "unknown"]).default("unknown").notNull(),
    moodReasonWords: text("moodReasonWords"),
    sleep: varchar("sleep", { length: 16 }).default("unknown").notNull(),
    food: varchar("food", { length: 16 }).default("unknown").notNull(),
    problems: json("problems").$type<string[]>(),
    needs: json("needs").$type<{ kind: string; details: string }[]>(),
    messageForFamily: text("messageForFamily"),
    redFlags: json("redFlags").$type<string[]>(),
    extraction: json("extraction").$type<{ method: string; confidence: number }>(),
    createdAt: created(),
  },
  (t) => [index("checkins_senior_day_idx").on(t.seniorId, t.day)],
);

export const messages = mysqlTable(
  "messages",
  {
    id: int("id").autoincrement().primaryKey(),
    familyId: int("familyId").notNull(),
    seniorId: int("seniorId").notNull(),
    direction: mysqlEnum("direction", ["from_senior", "to_senior"]).notNull(),
    body: text("body").notNull(),
    authorName: varchar("authorName", { length: 120 }).default("").notNull(),
    heardAt: timestamp("heardAt"),
    createdAt: created(),
  },
  (t) => [index("messages_senior_idx").on(t.seniorId)],
);

export const alerts = mysqlTable(
  "alerts",
  {
    id: int("id").autoincrement().primaryKey(),
    familyId: int("familyId").notNull(),
    seniorId: int("seniorId").notNull(),
    level: mysqlEnum("level", ["urgent", "high", "watch"]).notNull(),
    kind: varchar("kind", { length: 48 }).notNull(),
    sourceRef: varchar("sourceRef", { length: 64 }),
    summary: text("summary").notNull(),
    status: mysqlEnum("status", ["open", "acknowledged", "resolved"]).default("open").notNull(),
    acknowledgedAt: timestamp("acknowledgedAt"),
    resolvedNote: text("resolvedNote"),
    resolvedBy: varchar("resolvedBy", { length: 120 }),
    resolvedAt: timestamp("resolvedAt"),
    createdAt: created(),
  },
  (t) => [index("alerts_family_idx").on(t.familyId), index("alerts_status_idx").on(t.status)],
);

export const alertSteps = mysqlTable(
  "alert_steps",
  {
    id: int("id").autoincrement().primaryKey(),
    alertId: int("alertId").notNull(),
    familyId: int("familyId").notNull(),
    step: int("step").notNull(),
    recipientName: varchar("recipientName", { length: 160 }).notNull(),
    recipientRole: varchar("recipientRole", { length: 64 }).notNull(),
    channel: varchar("channel", { length: 32 }).default("push").notNull(),
    sentAt: timestamp("sentAt"),
    acknowledgedAt: timestamp("acknowledgedAt"),
  },
  (t) => [index("steps_alert_idx").on(t.alertId)],
);

export const needs = mysqlTable(
  "needs",
  {
    id: int("id").autoincrement().primaryKey(),
    familyId: int("familyId").notNull(),
    seniorId: int("seniorId").notNull(),
    kind: varchar("kind", { length: 32 }).notNull(),
    details: text("details"),
    requestedBy: varchar("requestedBy", { length: 120 }).default("Senior").notNull(),
    status: mysqlEnum("status", ["open", "booked", "done", "cancelled"]).default("open").notNull(),
    createdAt: created(),
  },
  (t) => [index("needs_family_idx").on(t.familyId)],
);

export const vendors = mysqlTable("vendors", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 160 }).notNull(),
  kind: varchar("kind", { length: 32 }).notNull(),
  areas: json("areas").$type<string[]>(),
  verified: boolean("verified").default(false).notNull(),
  verificationDocs: varchar("verificationDocs", { length: 255 }).default("").notNull(),
  priceList: json("priceList").$type<{ item: string; price: number }[]>(),
  contact: varchar("contact", { length: 80 }).default("").notNull(),
  ratingInternal: int("ratingInternal").default(4).notNull(),
  createdAt: created(),
});

export const vendorUsers = mysqlTable(
  "vendor_users",
  {
    id: int("id").autoincrement().primaryKey(),
    vendorId: int("vendorId").notNull(),
    userId: int("userId").notNull(),
  },
  (t) => [index("vendor_users_user_idx").on(t.userId)],
);

export const bookings = mysqlTable(
  "bookings",
  {
    id: int("id").autoincrement().primaryKey(),
    familyId: int("familyId").notNull(),
    needId: int("needId"),
    vendorId: int("vendorId").notNull(),
    seniorId: int("seniorId").notNull(),
    slotStart: timestamp("slotStart").notNull(),
    slotEnd: timestamp("slotEnd").notNull(),
    status: mysqlEnum("status", ["requested", "accepted", "declined", "completed", "cancelled"])
      .default("requested")
      .notNull(),
    priceShown: int("priceShown").default(0).notNull(),
    visitNote: text("visitNote"),
    completedAt: timestamp("completedAt"),
    createdAt: created(),
  },
  (t) => [index("bookings_family_idx").on(t.familyId), index("bookings_vendor_idx").on(t.vendorId)],
);

export const weeklyReports = mysqlTable(
  "weekly_reports",
  {
    id: int("id").autoincrement().primaryKey(),
    familyId: int("familyId").notNull(),
    seniorId: int("seniorId").notNull(),
    weekStart: varchar("weekStart", { length: 10 }).notNull(),
    weekEnd: varchar("weekEnd", { length: 10 }).notNull(),
    content: json("content").$type<Record<string, unknown>>(),
    createdAt: created(),
  },
  (t) => [index("reports_family_idx").on(t.familyId)],
);

export const notes = mysqlTable(
  "notes",
  {
    id: int("id").autoincrement().primaryKey(),
    familyId: int("familyId").notNull(),
    seniorId: int("seniorId").notNull(),
    author: varchar("author", { length: 120 }).notNull(),
    body: text("body").notNull(),
    createdAt: created(),
  },
  (t) => [index("notes_senior_idx").on(t.seniorId)],
);

export const tasks = mysqlTable(
  "tasks",
  {
    id: int("id").autoincrement().primaryKey(),
    familyId: int("familyId").notNull(),
    coordinatorId: int("coordinatorId").notNull(),
    title: varchar("title", { length: 200 }).notNull(),
    dueAt: timestamp("dueAt").notNull(),
    doneAt: timestamp("doneAt"),
    createdAt: created(),
  },
  (t) => [index("tasks_coordinator_idx").on(t.coordinatorId)],
);

export const callScripts = mysqlTable("call_scripts", {
  id: int("id").autoincrement().primaryKey(),
  language: varchar("language", { length: 8 }).notNull(),
  version: int("version").default(1).notNull(),
  steps: json("steps"),
  acknowledgements: json("acknowledgements").$type<string[]>(),
  status: varchar("status", { length: 24 }).default("approved").notNull(),
  createdAt: created(),
});

export const redFlagPhrases = mysqlTable("red_flag_phrases", {
  id: int("id").autoincrement().primaryKey(),
  language: varchar("language", { length: 8 }).notNull(),
  phrase: varchar("phrase", { length: 160 }).notNull(),
  level: varchar("level", { length: 16 }).default("urgent").notNull(),
});

export const integrations = mysqlTable("integrations", {
  id: int("id").autoincrement().primaryKey(),
  kind: varchar("kind", { length: 32 }).notNull(),
  mode: varchar("mode", { length: 16 }).default("simulated").notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export const notifications = mysqlTable(
  "notifications",
  {
    id: int("id").autoincrement().primaryKey(),
    familyId: int("familyId"),
    userId: int("userId"),
    title: varchar("title", { length: 200 }).notNull(),
    body: text("body").notNull(),
    readAt: timestamp("readAt"),
    createdAt: created(),
  },
  (t) => [index("notifications_user_idx").on(t.userId)],
);

export const auditLog = mysqlTable("audit_log", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId"),
  familyId: int("familyId"),
  action: varchar("action", { length: 80 }).notNull(),
  entity: varchar("entity", { length: 64 }).notNull(),
  entityId: varchar("entityId", { length: 64 }),
  meta: text("meta"),
  createdAt: created(),
});

export const invites = mysqlTable("invites", {
  id: int("id").autoincrement().primaryKey(),
  familyId: int("familyId").notNull(),
  email: varchar("email", { length: 320 }).notNull(),
  role: mysqlEnum("role", ["admin", "member"]).default("member").notNull(),
  token: varchar("token", { length: 64 }).notNull().unique(),
  expiresAt: timestamp("expiresAt").notNull(),
  acceptedAt: timestamp("acceptedAt"),
  createdAt: created(),
});

export const passwordResets = mysqlTable("password_resets", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  token: varchar("token", { length: 64 }).notNull().unique(),
  expiresAt: timestamp("expiresAt").notNull(),
  usedAt: timestamp("usedAt"),
  createdAt: created(),
});

export type User = typeof users.$inferSelect;
export type Senior = typeof seniors.$inferSelect;
export type Medicine = typeof medicines.$inferSelect;
export type Call = typeof calls.$inferSelect;
export type Checkin = typeof checkins.$inferSelect;
export type Alert = typeof alerts.$inferSelect;
export type AlertStep = typeof alertSteps.$inferSelect;
export type Need = typeof needs.$inferSelect;
export type Vendor = typeof vendors.$inferSelect;
export type Booking = typeof bookings.$inferSelect;
export type WeeklyReport = typeof weeklyReports.$inferSelect;
