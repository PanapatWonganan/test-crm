import { crmBaht, crmNumber, orderStatuses } from "@/lib/crm/fields";
import type { Database, OrderStatus } from "@/lib/supabase/database";

type Item = Pick<Database["public"]["Tables"]["order_items"]["Row"],
  "id" | "product_sku" | "product_name" | "pack_size" | "quantity" | "unit_price" | "line_total">;

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`status status-${status}`}>{orderStatuses[status]}</span>;
}

export function OrderItems({ items }: { items: Item[] }) {
  if (!items.length) return <p className="empty-state">ออเดอร์นี้ยังไม่มีรายละเอียดสินค้า</p>;

  return (
    <div className="table-scroll">
      <table className="commerce-table">
        <thead><tr>
          <th scope="col">สินค้า</th>
          <th scope="col" className="number-cell">จำนวน</th>
          <th scope="col" className="number-cell">ราคาต่อหน่วย</th>
          <th scope="col" className="number-cell">รวมรายการ</th>
        </tr></thead>
        <tbody>{items.map((item) => (
          <tr key={item.id}>
            <th scope="row">
              {item.product_name}
              <span className="customer-code">{item.product_sku}{item.pack_size ? ` · ${item.pack_size}` : ""}</span>
            </th>
            <td className="number-cell">{crmNumber.format(item.quantity)}</td>
            <td className="number-cell">{crmBaht.format(item.unit_price)}</td>
            <td className="number-cell">{crmBaht.format(item.line_total)}</td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}
