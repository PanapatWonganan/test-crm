import type { OrderStatus } from "@/lib/supabase/database";

export const crmNumber = new Intl.NumberFormat("th-TH");
export const crmBaht = new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" });
export const crmDate = new Intl.DateTimeFormat("th-TH", { dateStyle: "medium", timeZone: "Asia/Bangkok" });

export type SearchParams = Record<string, string | string[] | undefined>;
export type FormState = { message: string };

export const orderStatuses = {
  draft: "ฉบับร่าง",
  confirmed: "ยืนยันแล้ว",
  fulfilled: "จัดส่งแล้ว",
  cancelled: "ยกเลิก",
} satisfies Record<OrderStatus, string>;

export function isCrmId(value: string) {
  return /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(value);
}

export function readField(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export function parsePrice(value: string) {
  return /^\d{1,8}(?:\.\d{1,2})?$/.test(value) ? Number(value) : null;
}

export function readPage(value: SearchParams[string]) {
  const page = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : 1;
  return Number.isSafeInteger(page) ? Math.min(100_000, Math.max(1, page)) : 1;
}
