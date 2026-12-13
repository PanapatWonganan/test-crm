import type { Metadata } from "next";
import Link from "next/link";
import { crmDate, readPage, type SearchParams } from "@/lib/crm/fields";
import { listOrders } from "@/lib/crm/orders";
import { requireCrmSession } from "@/lib/crm/session";
import { Pagination } from "../pagination";
import { OrderStatusBadge } from "./order-items";

export const metadata: Metadata = { title: "ออเดอร์" };

export default async function OrdersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { profile } = await requireCrmSession();
  const page = readPage((await searchParams).page);
  const { orders, pageCount } = await listOrders(page);

  return (
    <>
      <div className="page-heading page-heading-actions">
        <h1>ออเดอร์</h1>
        {profile.role === "admin" && <Link className="button button-primary" href="/orders/new">สร้างออเดอร์</Link>}
      </div>
      <section className="panel" aria-label="รายการออเดอร์">
        {orders.length > 0 ? (
          <div className="table-scroll">
            <table className="commerce-table">
              <thead><tr>
                <th scope="col">เลขออเดอร์</th>
                <th scope="col">ลูกค้า</th>
                <th scope="col">วันที่สั่ง</th>
                <th scope="col">สถานะ</th>
              </tr></thead>
              <tbody>{orders.map((order) => (
                <tr key={order.id}>
                  <th scope="row">
                    <Link className="customer-link" href={`/orders/${order.id}`} prefetch={false}>{order.order_number}</Link>
                    <span className="customer-code">{order.source === "crm" ? "CRM" : order.source}</span>
                  </th>
                  <td><Link href={`/customers/${order.customer_id}`} prefetch={false}>{order.customers?.name ?? "เปิดข้อมูลลูกค้า"}</Link></td>
                  <td><time dateTime={order.ordered_at}>{crmDate.format(new Date(order.ordered_at))}</time></td>
                  <td><OrderStatusBadge status={order.status} /></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <p className="empty-state">ยังไม่มีออเดอร์ในรายการ</p>}
        <Pagination page={page} pageCount={pageCount} path="/orders" />
      </section>
    </>
  );
}
