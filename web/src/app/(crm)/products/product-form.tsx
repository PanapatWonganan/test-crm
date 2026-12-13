"use client";

import { useActionState } from "react";
import { saveProduct } from "./actions";
import type { Database } from "@/lib/supabase/database";

type Product = Omit<Database["public"]["Tables"]["products"]["Row"], "created_at">;

export function ProductForm({ product }: { product?: Product }) {
  const [state, action, pending] = useActionState(saveProduct.bind(null, product?.id ?? null), { message: "" });

  return (
    <form action={action} className="panel detail-panel edit-form" aria-busy={pending}>
      <div className="form-grid">
        <label className="field">SKU<input name="sku" defaultValue={product?.sku} maxLength={64} required /></label>
        <label className="field">ชื่อสินค้า<input name="name" defaultValue={product?.name} maxLength={200} required /></label>
        <label className="field">
          ขนาดบรรจุ
          <input name="pack_size" defaultValue={product?.pack_size ?? ""} maxLength={100} placeholder="เช่น 60 แคปซูล / ขวด" />
        </label>
        <label className="field">
          ราคาปัจจุบันต่อหน่วย (บาท)
          <input name="unit_price" type="number" min="0" max="99999999.99" step="0.01" defaultValue={product?.unit_price} required />
        </label>
      </div>
      <label className="checkbox"><input name="is_active" type="checkbox" defaultChecked={product?.is_active ?? true} /> เปิดขาย</label>
      {state.message && <p className="notice notice-error" role="alert">{state.message}</p>}
      <button className="button button-primary" type="submit" disabled={pending}>{pending ? "กำลังบันทึก…" : "บันทึกสินค้า"}</button>
    </form>
  );
}
