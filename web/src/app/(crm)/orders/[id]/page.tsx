import type { Metadata } from "next";
import Link from "next/link";
import { crmDate } from "@/lib/crm/fields";
import { getOrder } from "@/lib/crm/orders";
import { listProductOptions } from "@/lib/crm/products";
import { requireCrmSession } from "@/lib/crm/session";
import { addOrderItems } from "../actions";
import { OrderForm } from "../order-form";
import { OrderItems, OrderStatusBadge } from "../order-items";

export const metadata: Metadata = { title: "รายละเอียดออเดอร์" };

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { profile } = await requireCrmSession();
  const order = await getOrder((await params).id);
  const canFillHistory = profile.role === "admin" && order.order_items.length === 0;
  const products = canFillHistory ? await listProductOptions(false) : [];

  return (
    <>
      <Link className="back-link" href="/orders">← ออเดอร์</Link>
      <div className="page-heading detail-heading">
        <h1>ออเดอร์ {order.order_number}</h1>
        <OrderStatusBadge status={order.status} />
      </div>
      <section className="panel history-panel" aria-labelledby="order-details">
        <div className="history-header">
          <div>
            <h2 id="order-details">รายละเอียดออเดอร์</h2>
            <p className="record-meta">
              <Link href={`/customers/${order.customer_id}`}>{order.customers?.name ?? "เปิดข้อมูลลูกค้า"}</Link>
              <span>สั่งเมื่อ <time dateTime={order.ordered_at}>{crmDate.format(new Date(order.ordered_at))}</time></span>
            </p>
          </div>
        </div>
        <OrderItems items={order.order_items} />
      </section>
      {canFillHistory && (
        <section className="order-history" aria-labelledby="backfill-title">
          <h2 id="backfill-title">บันทึกรายการจากออเดอร์เดิม</h2>
          {products.length ? <OrderForm products={products} save={addOrderItems.bind(null, order.id)} />
            : <p className="panel detail-panel">เพิ่มสินค้าใน <Link href="/products">หน้าสินค้า</Link> ก่อนบันทึกรายการ</p>}
        </section>
      )}
    </>
  );
}
