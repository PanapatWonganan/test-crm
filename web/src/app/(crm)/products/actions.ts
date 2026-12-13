"use server";

import { notFound, redirect } from "next/navigation";
import { isCrmId, parsePrice, readField, type FormState } from "@/lib/crm/fields";
import { requireCrmAdmin } from "@/lib/crm/session";

export async function saveProduct(productId: string | null, _previous: FormState, form: FormData) {
  const { supabase } = await requireCrmAdmin();
  if (productId && !isCrmId(productId)) notFound();

  const sku = readField(form, "sku");
  const name = readField(form, "name");
  const packSize = readField(form, "pack_size");
  const unitPrice = parsePrice(readField(form, "unit_price"));

  if (!sku || sku.length > 64 || !name || name.length > 200 || packSize.length > 100 || unitPrice === null) {
    return { message: "กรุณากรอก SKU ชื่อสินค้า และราคาที่มีทศนิยมไม่เกิน 2 ตำแหน่ง" };
  }

  const product = { sku, name, pack_size: packSize || null, unit_price: unitPrice, is_active: form.get("is_active") === "on" };
  const result = productId
    ? await supabase.from("products").update(product).eq("id", productId).select("id").maybeSingle()
    : await supabase.from("products").insert(product).select("id").single();

  if (result.error?.code === "23505") return { message: "SKU นี้มีอยู่แล้ว กรุณาใช้รหัสอื่น" };
  if (result.error) return { message: "บันทึกสินค้าไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" };
  if (!result.data) notFound();
  redirect("/products");
}
