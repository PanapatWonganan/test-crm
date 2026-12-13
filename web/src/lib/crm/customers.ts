import { notFound, redirect } from "next/navigation";
import type { CustomerStatus } from "@/lib/supabase/database";
import { isCrmId, readPage } from "./fields";
import { requireCrmSession } from "./session";

export const customerStatuses = {
  new: "ใหม่",
  following_up: "กำลังติดตาม",
  active: "ดูแลอยู่",
  inactive: "หยุดติดตาม",
} satisfies Record<CustomerStatus, string>;

const pageSize = 20;

type CustomerFilters = {
  q: string;
  status: CustomerStatus | "";
  sort: "name" | "orders";
};

export function readCustomerFilters(params: Record<string, string | string[] | undefined>) {
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const status = typeof params.status === "string" && Object.hasOwn(customerStatuses, params.status)
    ? params.status as CustomerStatus
    : "";
  const sort = params.sort === "orders" ? "orders" : "name";
  const page = readPage(params.page);

  return { filters: { q, status, sort } satisfies CustomerFilters, page };
}

export function customerListHref(filters: CustomerFilters, page: number) {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.status) params.set("status", filters.status);
  if (filters.sort === "orders") params.set("sort", filters.sort);
  if (page > 1) params.set("page", String(page));
  return params.size ? `/customers?${params}` : "/customers";
}

export async function listCustomers(filters: CustomerFilters, page: number) {
  const { supabase } = await requireCrmSession();
  let query = supabase
    .from("customer_order_summary")
    .select("customer_id, customer_code, name, status, order_count", { count: "exact" });

  if (filters.q) {
    const pattern = filters.q.replace(/[\\%_]/g, "\\$&");
    query = query.ilike("name", `%${pattern}%`);
  }
  if (filters.status) query = query.eq("status", filters.status);
  if (filters.sort === "orders") query = query.order("order_count", { ascending: false });

  const start = (page - 1) * pageSize;
  const { data, count, error } = await query
    .order("name")
    .order("customer_id")
    .range(start, start + pageSize - 1);

  // PostgREST can answer 416 for a stale page after rows are removed or reassigned.
  if (error?.code === "PGRST103" && page > 1) redirect(customerListHref(filters, 1));
  if (error) throw new Error(`Could not load customers (${error.code}).`);

  const total = count ?? data.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  if (page > pageCount) redirect(customerListHref(filters, pageCount));

  return { customers: data, total, pageCount, first: start + 1, last: start + data.length };
}

export async function getCustomer(customerId: string) {
  const { supabase } = await requireCrmSession();
  if (!isCrmId(customerId)) notFound();

  const { data, error } = await supabase
    .from("customer_order_summary")
    .select("customer_id, customer_code, name, status, created_at, order_count")
    .eq("customer_id", customerId)
    .maybeSingle();

  if (error) throw new Error(`Could not load the customer (${error.code}).`);
  if (!data) notFound();
  return data;
}
