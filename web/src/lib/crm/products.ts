import { notFound, redirect } from "next/navigation";
import { isCrmId } from "./fields";
import { requireCrmAdmin, requireCrmSession } from "./session";

const pageSize = 20;
const productOptionsBatch = 500;
const productFields = "id, sku, name, pack_size, unit_price, is_active";

export async function listProducts(page: number) {
  const { supabase } = await requireCrmSession();
  const start = (page - 1) * pageSize;
  const { data, count, error } = await supabase.from("products")
    .select(productFields, { count: "exact" })
    .order("name")
    .order("id")
    .range(start, start + pageSize - 1);

  if (error?.code === "PGRST103" && page > 1) redirect("/products");
  if (error) throw new Error(`Could not load products (${error.code}).`);

  const pageCount = Math.max(1, Math.ceil((count ?? data.length) / pageSize));
  if (page > pageCount) redirect("/products");
  return { products: data, pageCount };
}

export async function getProduct(id: string) {
  const { supabase } = await requireCrmAdmin();
  if (!isCrmId(id)) notFound();
  const { data, error } = await supabase.from("products").select(productFields).eq("id", id).maybeSingle();
  if (error) throw new Error(`Could not load the product (${error.code}).`);
  if (!data) notFound();
  return data;
}

export async function listProductOptions(activeOnly: boolean) {
  const { supabase } = await requireCrmAdmin();
  const products: Awaited<ReturnType<typeof getProduct>>[] = [];

  for (let start = 0; ; start += productOptionsBatch) {
    let query = supabase.from("products").select(productFields).order("name").order("id");
    if (activeOnly) query = query.eq("is_active", true);
    const { data, error } = await query.range(start, start + productOptionsBatch - 1);
    if (error) throw new Error(`Could not load product options (${error.code}).`);
    products.push(...data);
    if (data.length < productOptionsBatch) return products;
  }
}
