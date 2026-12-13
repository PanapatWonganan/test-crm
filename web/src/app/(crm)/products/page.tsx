import type { Metadata } from "next";
import Link from "next/link";
import { crmBaht, readPage, type SearchParams } from "@/lib/crm/fields";
import { listProducts } from "@/lib/crm/products";
import { requireCrmSession } from "@/lib/crm/session";
import { Pagination } from "../pagination";

export const metadata: Metadata = { title: "สินค้า" };

export default async function ProductsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { profile } = await requireCrmSession();
  const page = readPage((await searchParams).page);
  const { products, pageCount } = await listProducts(page);
  const isAdmin = profile.role === "admin";

  return (
    <>
      <div className="page-heading page-heading-actions">
        <h1>สินค้า</h1>
        {isAdmin && <Link className="button button-primary" href="/products/new">เพิ่มสินค้า</Link>}
      </div>
      <section className="panel" aria-label="รายการสินค้า">
        {products.length > 0 ? (
          <div className="table-scroll">
            <table className="commerce-table">
              <thead><tr>
                <th scope="col">ชื่อสินค้า</th>
                <th scope="col">ขนาดบรรจุ</th>
                <th scope="col">สถานะ</th>
                <th scope="col" className="number-cell">ราคาต่อหน่วย</th>
              </tr></thead>
              <tbody>{products.map((product) => (
                <tr key={product.id}>
                  <th scope="row">
                    {isAdmin ? <Link className="customer-link" href={`/products/${product.id}`} prefetch={false}>{product.name}</Link> : product.name}
                    <span className="customer-code">{product.sku}</span>
                  </th>
                  <td>{product.pack_size ?? "—"}</td>
                  <td><span className={`status ${product.is_active ? "status-active" : ""}`}>{product.is_active ? "เปิดขาย" : "หยุดขาย"}</span></td>
                  <td className="number-cell">{crmBaht.format(product.unit_price)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <p className="empty-state">ยังไม่มีสินค้าในระบบ</p>}
        <Pagination page={page} pageCount={pageCount} path="/products" />
      </section>
    </>
  );
}
