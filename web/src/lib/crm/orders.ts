import { notFound, redirect } from "next/navigation";
import { isCrmId } from "./fields";
import { requireCrmAdmin, requireCrmSession } from "./session";

const orderFields = "id, customer_id, order_number, ordered_at, source, status";
const itemFields = "id, product_sku, product_name, pack_size, quantity, unit_price, line_total";

export async function listOrders(page: number) {
  const { supabase } = await requireCrmSession();
  const pageSize = 20;
  const start = (page - 1) * pageSize;
  const { data, count, error } = await supabase.from("orders")
    .select(`${orderFields}, customers(name)`, { count: "exact" })
    .order("ordered_at", { ascending: false })
    .order("id", { ascending: false })
    .range(start, start + pageSize - 1);

  if (error?.code === "PGRST103" && page > 1) redirect("/orders");
  if (error) throw new Error(`Could not load orders (${error.code}).`);

  const pageCount = Math.max(1, Math.ceil((count ?? data.length) / pageSize));
  if (page > pageCount) redirect("/orders");
  return { orders: data, pageCount };
}

export async function listCustomerOrders(customerId: string, page: number) {
  const { supabase } = await requireCrmSession();
  const pageSize = 8;
  const start = (page - 1) * pageSize;
  const { data, count, error } = await supabase.from("orders")
    .select(`${orderFields}, order_items(${itemFields})`, { count: "exact" })
    .eq("customer_id", customerId)
    .order("ordered_at", { ascending: false })
    .order("id", { ascending: false })
    .order("created_at", { referencedTable: "order_items" })
    .order("id", { referencedTable: "order_items" })
    .range(start, start + pageSize - 1);

  const firstPage = `/customers/${customerId}#order-history`;
  if (error?.code === "PGRST103" && page > 1) redirect(firstPage);
  if (error) throw new Error(`Could not load the customer's orders (${error.code}).`);

  const pageCount = Math.max(1, Math.ceil((count ?? data.length) / pageSize));
  if (page > pageCount) redirect(firstPage);
  return { orders: data, pageCount };
}

export async function getOrder(orderId: string) {
  const { supabase } = await requireCrmSession();
  if (!isCrmId(orderId)) notFound();

  const { data, error } = await supabase.from("orders")
    .select(`${orderFields}, customers(name), order_items(${itemFields})`)
    .eq("id", orderId)
    .order("created_at", { referencedTable: "order_items" })
    .order("id", { referencedTable: "order_items" })
    .maybeSingle();

  if (error) throw new Error(`Could not load the order (${error.code}).`);
  if (!data) notFound();
  return data;
}

export async function listOrderCustomers() {
  const { supabase } = await requireCrmAdmin();
  const customers: { id: string; name: string; customer_code: string | null }[] = [];
  const batchSize = 500;

  for (let start = 0; ; start += batchSize) {
    const { data, error } = await supabase.from("customers")
      .select("id, name, customer_code")
      .order("name")
      .order("id")
      .range(start, start + batchSize - 1);

    if (error) throw new Error(`Could not load customer options (${error.code}).`);
    customers.push(...data);
    if (data.length < batchSize) return customers;
  }
}
