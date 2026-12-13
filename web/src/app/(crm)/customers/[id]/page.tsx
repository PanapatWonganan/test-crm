import type { Metadata } from "next";
import Link from "next/link";
import { customerStatuses, getCustomer } from "@/lib/crm/customers";
import { crmDate, crmNumber, readPage, type SearchParams } from "@/lib/crm/fields";
import { listCustomerOrders } from "@/lib/crm/orders";
import { requireCrmSession } from "@/lib/crm/session";
import { OrderItems, OrderStatusBadge } from "../../orders/order-items";
import { Pagination } from "../../pagination";

export const metadata: Metadata = { title: "รายละเอียดลูกค้า" };

export default async function CustomerPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const { id } = await params;
  const customer = await getCustomer(id);
  const { profile } = await requireCrmSession();
  const page = readPage((await searchParams).page);
  const { orders, pageCount } = await listCustomerOrders(customer.customer_id, page);

  return (
    <>
      <Link className="back-link" href="/customers"><span aria-hidden="true">←</span> รายชื่อลูกค้า</Link>
      <div className="page-heading detail-heading">
        <h1>{customer.name}</h1>
        <span className={`status status-${customer.status}`}>{customerStatuses[customer.status]}</span>
      </div>
      <div className="detail-grid">
        <section className="panel detail-panel" aria-labelledby="customer-info">
          <h2 id="customer-info">ข้อมูลลูกค้า</h2>
          <dl className="customer-facts">
            <dt>รหัสลูกค้า</dt>
            <dd>{customer.customer_code || "—"}</dd>
            <dt>วันที่เพิ่มในระบบ</dt>
            <dd><time dateTime={customer.created_at}>{crmDate.format(new Date(customer.created_at))}</time></dd>
          </dl>
        </section>
        <section className="panel detail-panel order-panel" aria-labelledby="order-count">
          <h2 id="order-count">ออเดอร์สะสม</h2>
          <p className="order-total">{crmNumber.format(customer.order_count)} <span>ออเดอร์</span></p>
          <p className="muted">รวมออเดอร์ที่ยืนยันแล้วและจัดส่งเรียบร้อยในระบบ</p>
        </section>
      </div>
      <section className="order-history" id="order-history" aria-labelledby="order-history-title">
        <div className="page-heading-actions">
          <h2 id="order-history-title">ประวัติการสั่งซื้อ</h2>
          {profile.role === "admin" && (
            <Link className="button button-primary" href={`/orders/new?customer=${customer.customer_id}`}>สร้างออเดอร์</Link>
          )}
        </div>
        {!orders.length && <p className="panel empty-state">ลูกค้ารายนี้ยังไม่มีออเดอร์</p>}
        {orders.map((order) => (
          <article className="panel history-panel" key={order.id}>
            <div className="history-header">
              <div>
                <h3><Link className="customer-link" href={`/orders/${order.id}`} prefetch={false}>{order.order_number}</Link></h3>
                <time className="muted" dateTime={order.ordered_at}>{crmDate.format(new Date(order.ordered_at))}</time>
              </div>
              <OrderStatusBadge status={order.status} />
            </div>
            <OrderItems items={order.order_items} />
          </article>
        ))}
        <Pagination page={page} pageCount={pageCount} path={`/customers/${customer.customer_id}`} anchor="#order-history" />
      </section>
    </>
  );
}
