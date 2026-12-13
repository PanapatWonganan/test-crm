"use server";

import { notFound, redirect } from "next/navigation";
import { isCrmId, orderStatuses, parsePrice, readField, type FormState } from "@/lib/crm/fields";
import { requireCrmAdmin } from "@/lib/crm/session";
import type { OrderItemInput, OrderStatus } from "@/lib/supabase/database";

function readItems(form: FormData, priceRequired: boolean) {
  const products = form.getAll("product_id");
  const quantities = form.getAll("quantity");
  const prices = form.getAll("unit_price");
  if (products.length < 1 || products.length > 25 || quantities.length !== products.length || prices.length !== products.length) return null;

  const items: OrderItemInput[] = [];
  for (const [index, productId] of products.entries()) {
    const quantityValue = quantities[index];
    const priceValue = prices[index];
    if (typeof productId !== "string" || !isCrmId(productId) ||
        typeof quantityValue !== "string" || !/^[1-9]\d{0,3}$/.test(quantityValue) ||
        typeof priceValue !== "string") return null;

    const price = parsePrice(priceValue);
    if (price === null && (priceRequired || priceValue !== "")) return null;
    items.push({ product_id: productId, quantity: Number(quantityValue), unit_price: price });
  }
  return items;
}

export async function createOrder(_previous: FormState, form: FormData) {
  const { supabase } = await requireCrmAdmin();
  const customerId = readField(form, "customer_id");
  const orderNumber = readField(form, "order_number");
  const status = readField(form, "status");
  const date = readField(form, "ordered_date");

  if (!isCrmId(customerId) || !orderNumber || orderNumber.length > 100 || !Object.hasOwn(orderStatuses, status)) {
    return { message: "กรุณาระบุลูกค้า เลขออเดอร์ และสถานะ" };
  }
  if (date) {
    const value = new Date(`${date}T00:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(value.valueOf()) || value.toISOString().slice(0, 10) !== date) {
      return { message: "กรุณาตรวจสอบวันที่สั่ง" };
    }
  }

  const items = readItems(form, false);
  if (!items) return { message: "กรุณาตรวจสอบสินค้า จำนวน และราคาต่อหน่วยของแต่ละรายการ" };

  const { data, error } = await supabase.rpc("create_crm_order", {
    p_customer_id: customerId,
    p_order_number: orderNumber,
    p_status: status as OrderStatus,
    p_ordered_at: date ? `${date}T00:00:00+07:00` : null,
    p_items: items,
  });

  if (error?.code === "23505") return { message: "เลขออเดอร์นี้มีอยู่แล้ว" };
  if (error?.code === "22023") return { message: "มีสินค้าบางรายการที่ไม่เปิดขายแล้ว กรุณาเลือกสินค้าใหม่" };
  if (error || !data) return { message: "บันทึกออเดอร์ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" };
  redirect(`/orders/${data}`);
}

export async function addOrderItems(orderId: string, _previous: FormState, form: FormData) {
  const { supabase } = await requireCrmAdmin();
  if (!isCrmId(orderId)) notFound();
  const items = readItems(form, true);
  if (!items) return { message: "กรุณากรอกจำนวนและราคาขายจริงให้ครบทุกรายการ" };

  const { error } = await supabase.rpc("add_crm_order_items", { p_order_id: orderId, p_items: items });

  if (error?.code === "P0002") notFound();
  if (error?.code === "23505") return { message: "ออเดอร์นี้มีรายการสินค้าแล้ว กรุณาโหลดหน้าใหม่" };
  if (error) return { message: "บันทึกรายการสินค้าไม่สำเร็จ กรุณาตรวจสอบข้อมูลแล้วลองใหม่" };
  redirect(`/orders/${orderId}`);
}
