import Link from "next/link";

export default function CustomerNotFound() {
  return (
    <section className="panel detail-panel">
      <h1>ไม่พบข้อมูลลูกค้า</h1>
      <Link className="back-link" href="/customers">กลับไปรายชื่อลูกค้า</Link>
    </section>
  );
}
