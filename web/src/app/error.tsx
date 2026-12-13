"use client";

export default function AppError({ reset }: { reset: () => void }) {
  return (
    <main className="workspace">
      <section className="panel detail-panel" role="alert">
        <h1>โหลดข้อมูลไม่สำเร็จ</h1>
        <p>กรุณาลองใหม่อีกครั้ง</p>
        <button className="button button-primary" type="button" onClick={reset}>ลองใหม่</button>
      </section>
    </main>
  );
}
