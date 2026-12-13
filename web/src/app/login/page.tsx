import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCrmSession } from "@/lib/crm/session";
import { signOut } from "./actions";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "เข้าสู่ระบบ" };

export default async function LoginPage() {
  const session = await getCrmSession();
  if (session.state === "active") redirect("/customers");

  return (
    <main className="login-layout">
      <section className="login-card" aria-labelledby="login-title">
        <div className="brand"><span className="brand-mark" aria-hidden="true">C</span> CRM หน่วยงาน</div>
        <h1 id="login-title">เข้าสู่ระบบ</h1>
        {session.state === "setup" && (
          <p className="notice" role="status">ตั้งค่า URL และ Publishable Key ของ Supabase เพื่อเปิดใช้งานการเข้าสู่ระบบ</p>
        )}
        {session.state === "unavailable" && (
          <div className="login-message">
            <p className="notice notice-error" role="alert">โหลดข้อมูลบัญชีไม่สำเร็จ กรุณาลองใหม่อีกครั้ง</p>
            <form action="/login"><button className="button" type="submit">ลองใหม่</button></form>
            <form action={signOut}><button className="button" type="submit">ออกจากระบบ</button></form>
          </div>
        )}
        {session.state === "denied" && (
          <div className="login-message">
            <p className="notice notice-error" role="alert">บัญชีนี้ยังไม่มีสิทธิ์เข้า CRM กรุณาติดต่อผู้ดูแลระบบ</p>
            <form action={signOut}><button className="button" type="submit">สลับบัญชี</button></form>
          </div>
        )}
        {session.state === "signed-out" && <LoginForm />}
      </section>
    </main>
  );
}
