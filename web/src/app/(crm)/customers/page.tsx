import type { Metadata } from "next";
import Link from "next/link";
import { customerListHref, customerStatuses, listCustomers, readCustomerFilters } from "@/lib/crm/customers";

export const metadata: Metadata = { title: "รายชื่อลูกค้า" };
const numberFormat = new Intl.NumberFormat("th-TH");

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function CustomersPage({ searchParams }: Props) {
  const { filters, page } = readCustomerFilters(await searchParams);
  const { customers, total, pageCount, first, last } = await listCustomers(filters, page);

  return (
    <>
      <div className="page-heading"><h1>รายชื่อลูกค้า</h1></div>
      <section className="panel" aria-label="รายชื่อลูกค้าและตัวกรอง">
        <form className="filter-form" action="/customers">
          <label className="field search-field">
            ค้นหาลูกค้า
            <input name="q" type="search" defaultValue={filters.q} placeholder="ค้นหาตามชื่อลูกค้า" maxLength={100} />
          </label>
          <label className="field">
            สถานะ
            <select name="status" defaultValue={filters.status}>
              <option value="">ทุกสถานะ</option>
              {Object.entries(customerStatuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label className="field">
            เรียงตาม
            <select name="sort" defaultValue={filters.sort}>
              <option value="name">ชื่อลูกค้า</option>
              <option value="orders">ออเดอร์มากที่สุด</option>
            </select>
          </label>
          <button className="button button-primary" type="submit">แสดงผล</button>
        </form>

        {customers.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th scope="col">ชื่อลูกค้า</th>
                  <th scope="col">สถานะ</th>
                  <th scope="col" className="number-cell">ออเดอร์สะสม</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((customer) => (
                  <tr key={customer.customer_id}>
                    <th scope="row">
                      <Link className="customer-link" href={`/customers/${customer.customer_id}`} prefetch={false}>
                        {customer.name}
                      </Link>
                      {customer.customer_code && <span className="customer-code">{customer.customer_code}</span>}
                    </th>
                    <td><span className={`status status-${customer.status}`}>{customerStatuses[customer.status]}</span></td>
                    <td className="number-cell">{numberFormat.format(customer.order_count)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <p>{filters.q || filters.status ? "ไม่พบลูกค้าที่ตรงกับตัวกรอง" : "ยังไม่มีลูกค้าในรายการ"}</p>
            {(filters.q || filters.status) && <Link href="/customers">ล้างตัวกรอง</Link>}
          </div>
        )}

        {total > 0 && (
          <div className="table-footer">
            <p>แสดง {numberFormat.format(first)}–{numberFormat.format(last)} จาก {numberFormat.format(total)} ราย</p>
            {pageCount > 1 && (
              <nav className="pagination" aria-label="หน้ารายชื่อลูกค้า">
                {page > 1 && <Link className="button" href={customerListHref(filters, page - 1)}>ก่อนหน้า</Link>}
                {page < pageCount && <Link className="button" href={customerListHref(filters, page + 1)}>ถัดไป</Link>}
              </nav>
            )}
          </div>
        )}
      </section>
    </>
  );
}
