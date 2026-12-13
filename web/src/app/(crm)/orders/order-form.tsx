"use client";

import { useActionState, useRef, useState } from "react";
import { crmBaht, orderStatuses, type FormState } from "@/lib/crm/fields";
import type { OrderStatus } from "@/lib/supabase/database";

type ProductOption = { id: string; sku: string; name: string; unit_price: number; is_active: boolean };
type CustomerOption = { id: string; name: string; customer_code: string | null };
type HeaderOptions = { customers: CustomerOption[]; selectedCustomer?: string };
type Line = { key: number; product: string; quantity: string; price: string };

export function OrderForm({ products, header, save }: {
  products: ProductOption[];
  header?: HeaderOptions;
  save: (previous: FormState, form: FormData) => Promise<FormState>;
}) {
  const [state, action, pending] = useActionState(save, { message: "" });
  const [order, setOrder] = useState({
    customer: header?.selectedCustomer ?? "", number: "", date: "", status: "confirmed" as OrderStatus,
  });
  const [lines, setLines] = useState<Line[]>([{ key: 0, product: "", quantity: "1", price: "" }]);
  const nextKey = useRef(1);

  function updateLine(key: number, field: "product" | "quantity" | "price", value: string) {
    setLines((current) => current.map((line) => line.key === key ? { ...line, [field]: value } : line));
  }

  function addLine() {
    const key = nextKey.current++;
    setLines((current) => [...current, { key, product: "", quantity: "1", price: "" }]);
  }

  return (
    <form className="panel detail-panel edit-form order-form" action={action} aria-busy={pending}>
      {header && (
        <div className="form-grid">
          <label className="field">ลูกค้า
            <select name="customer_id" value={order.customer} onChange={(event) => setOrder({ ...order, customer: event.target.value })} required>
              <option value="">เลือกลูกค้า</option>
              {header.customers.map((customer) => (
                <option key={customer.id} value={customer.id}>{customer.name}{customer.customer_code ? ` · ${customer.customer_code}` : ""}</option>
              ))}
            </select>
          </label>
          <label className="field">เลขออเดอร์
            <input name="order_number" value={order.number} onChange={(event) => setOrder({ ...order, number: event.target.value })} maxLength={100} required />
          </label>
          <label className="field">วันที่สั่ง
            <input name="ordered_date" type="date" value={order.date} onChange={(event) => setOrder({ ...order, date: event.target.value })} />
          </label>
          <label className="field">สถานะ
            <select name="status" value={order.status} onChange={(event) => setOrder({ ...order, status: event.target.value as OrderStatus })}>
              {Object.entries(orderStatuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        </div>
      )}

      <div className="order-form-lines">
        <h2>รายการสินค้า</h2>
        <p className="muted">
          {header ? "เว้นราคาต่อหน่วยว่างไว้เพื่อใช้ราคาปัจจุบันของสินค้า" : "กรอกราคาขายจริงจากออเดอร์เดิม"}
        </p>
        {lines.map((line, index) => (
          <fieldset key={line.key} className="order-form-row" disabled={pending}>
            <legend>รายการที่ {index + 1}</legend>
            <label className="field">สินค้า
              <select name="product_id" value={line.product} onChange={(event) => updateLine(line.key, "product", event.target.value)} required>
                <option value="">เลือกสินค้า</option>
                {products.map((product) => <option key={product.id} value={product.id}>
                  {product.sku} · {product.name}{header ? ` · ${crmBaht.format(product.unit_price)}` : product.is_active ? "" : " · หยุดขาย"}
                </option>)}
              </select>
            </label>
            <label className="field">จำนวน
              <input name="quantity" type="number" min="1" max="9999" step="1" value={line.quantity}
                onChange={(event) => updateLine(line.key, "quantity", event.target.value)} required />
            </label>
            <label className="field">ราคาต่อหน่วย (บาท)
              <input name="unit_price" type="number" min="0" max="99999999.99" step="0.01" value={line.price}
                onChange={(event) => updateLine(line.key, "price", event.target.value)} required={!header} />
            </label>
            <button className="button" type="button" disabled={lines.length === 1 || pending}
              onClick={() => setLines((current) => current.filter((item) => item.key !== line.key))}
              aria-label={`นำรายการที่ ${index + 1} ออก`}>นำออก</button>
          </fieldset>
        ))}
        <button className="button add-line" type="button" disabled={lines.length >= 25 || pending} onClick={addLine}>เพิ่มรายการสินค้า</button>
      </div>

      {state.message && <p className="notice notice-error" role="alert">{state.message}</p>}
      <button className="button button-primary" type="submit" disabled={pending}>
        {pending ? "กำลังบันทึก…" : header ? "บันทึกออเดอร์" : "บันทึกรายการสินค้า"}
      </button>
    </form>
  );
}
