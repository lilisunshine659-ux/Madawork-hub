import { cache } from "react";
import { db } from "@/db";
import { settings } from "@/db/schema";

export const SETTING_KEYS = [
  "price_30",
  "price_90",
  "mvola",
  "orange",
  "airtel",
  "payee_name",
  "cv_price",
  "support_url",
] as const;

export type SettingKey = (typeof SETTING_KEYS)[number];

export const PAYMENT_METHODS = [
  { id: "mvola", label: "MVola" },
  { id: "orange", label: "Orange Money" },
  { id: "airtel", label: "Airtel Money" },
] as const;

export const getSettings = cache(async () => {
  const rows = await db.select().from(settings);
  const raw = Object.fromEntries(SETTING_KEYS.map((k) => [k, ""])) as Record<SettingKey, string>;
  for (const row of rows) {
    if ((SETTING_KEYS as readonly string[]).includes(row.key)) raw[row.key as SettingKey] = row.value;
  }
  const price = (v: string) => {
    const n = Number.parseInt(v, 10);
    return Number.isFinite(n) && n > 0 ? n : 0;
  };
  const plans = [
    { days: 30, price: price(raw.price_30) },
    { days: 90, price: price(raw.price_90) },
  ].filter((p) => p.price > 0);
  const methods = PAYMENT_METHODS.map((m) => ({ ...m, number: raw[m.id] })).filter((m) => m.number);
  return { raw, plans, methods, payOpen: plans.length > 0 && methods.length > 0 };
});
