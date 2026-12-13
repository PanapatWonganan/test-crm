import type { Metadata } from "next";
import Link from "next/link";
import { listOrderCustomers } from "@/lib/crm/orders";
import { type SearchParams } from "@/lib/crm/fields";
import { listProductOptions } from "@/lib/crm/products";
import { requireCrmAdmin } from "@/lib/crm/session";
import { createOrder } from "../actions";
import { OrderForm } from "../order-form";

export const metadata: Metadata = { title: "สร้างออเดอร์" };

export default async function NewOrderPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireCrmAdmin();
  const [customers, products, params] = await Promise.all([listOrderCustomers(), listProductOptions(true), searchParams]);
  const selectedCustomer = customers.find(({ id }) => id === params.customer)?.id;

  return (
    <>
      <Link className="back-link" href="/orders">← ออเดอร์</Link>
      <div className="page-heading detail-heading"><h1>สร้างออเดอร์</h1></div>
      {!customers.length ? (
        <section className="panel detail-panel"><p>ต้องมีข้อมูลลูกค้าก่อนสร้างออเดอร์</p><Link href="/customers">เปิดรายชื่อลูกค้า</Link></section>
      ) : !products.length ? (
        <section className="panel detail-panel"><p>ต้องมีสินค้าเปิดขายก่อนสร้างออเดอร์</p><Link href="/products">เปิดรายการสินค้า</Link></section>
      ) : (
        <OrderForm products={products} header={{ customers, selectedCustomer }} save={createOrder} />
      )}
    </>
  );
}
