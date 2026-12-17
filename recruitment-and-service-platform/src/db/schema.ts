import { boolean, index, integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

const ts = (name: string) => timestamp(name, { withTimezone: true });

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("member"), // "member" | "admin"
  premiumUntil: ts("premium_until"),
  createdAt: ts("created_at").notNull().defaultNow(),
});

export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(), // sha256 of the cookie/token
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: ts("expires_at").notNull(),
    // Device/connection tracking for the admin anti-sharing monitoring.
    userAgent: text("user_agent"),
    ip: text("ip"),
    lastSeenAt: ts("last_seen_at").notNull().defaultNow(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

export const offers = pgTable(
  "offers",
  {
    id: serial("id").primaryKey(),
    title: text("title").notNull(),
    platform: text("platform").notNull(),
    agencyName: text("agency_name").notNull().default(""),
    pay: text("pay").notNull().default(""),
    summary: text("summary").notNull(), // visible to every member
    description: text("description").notNull().default(""), // Premium only
    contactUrl: text("contact_url"), // Premium only
    isFree: boolean("is_free").notNull().default(false),
    isOpen: boolean("is_open").notNull().default(true),
    publishedAt: ts("published_at").notNull().defaultNow(),
  },
  (t) => [index("offers_published_idx").on(t.publishedAt)],
);

export const agencies = pgTable("agencies", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  platforms: text("platforms").notNull().default(""),
  description: text("description").notNull().default(""),
  contactUrl: text("contact_url"),
  status: text("status").notNull().default("trusted"), // "trusted" | "scam"
  createdAt: ts("created_at").notNull().defaultNow(),
});

export const earnLinks = pgTable("earn_links", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  url: text("url").notNull(),
  category: text("category").notNull().default(""),
  description: text("description").notNull().default(""),
  isFree: boolean("is_free").notNull().default(false),
  createdAt: ts("created_at").notNull().defaultNow(),
});

export const formations = pgTable("formations", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  summary: text("summary").notNull(),
  content: text("content").notNull().default(""),
  linkUrl: text("link_url"),
  isFree: boolean("is_free").notNull().default(false),
  createdAt: ts("created_at").notNull().defaultNow(),
});

export const cvRequests = pgTable("cv_requests", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  fullName: text("full_name").notNull(),
  contact: text("contact").notNull(),
  targetJob: text("target_job").notNull(),
  details: text("details").notNull(),
  status: text("status").notNull().default("new"), // new | in_progress | delivered | cancelled
  adminNote: text("admin_note").notNull().default(""),
  createdAt: ts("created_at").notNull().defaultNow(),
});

export const payments = pgTable(
  "payments",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    method: text("method").notNull(),
    days: integer("days").notNull(),
    amount: integer("amount").notNull(),
    reference: text("reference").notNull(),
    senderPhone: text("sender_phone").notNull(),
    status: text("status").notNull().default("pending"), // pending | approved | rejected
    createdAt: ts("created_at").notNull().defaultNow(),
    reviewedAt: ts("reviewed_at"),
  },
  (t) => [index("payments_user_idx").on(t.userId), index("payments_status_idx").on(t.status)],
);

export const reports = pgTable("reports", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  subject: text("subject").notNull(),
  platform: text("platform").notNull().default(""),
  details: text("details").notNull(),
  proofUrl: text("proof_url"),
  status: text("status").notNull().default("new"), // new | handled
  createdAt: ts("created_at").notNull().defaultNow(),
});

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull().default(""),
});

