import Link from "next/link";

export default function CrmNotFound() {
  return (
    <section className="panel detail-panel">
      <h1>ไม่พบรายการ</h1>
      <Link className="back-link" href="/customers">กลับไปรายชื่อลูกค้า</Link>
    </section>
  );
}
