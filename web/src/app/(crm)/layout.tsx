import Link from "next/link";
import type { ReactNode } from "react";
import { requireCrmSession } from "@/lib/crm/session";
import { signOut } from "../login/actions";
import { CrmNav } from "./nav";

export default async function CrmLayout({ children }: { children: ReactNode }) {
  const { profile } = await requireCrmSession();

  return (
    <>
      <header className="site-header">
        <div className="header-inner">
          <Link className="brand" href="/customers">
            <span className="brand-mark" aria-hidden="true">C</span> CRM หน่วยงาน
          </Link>
          <CrmNav />
          <div className="header-user">
            <div className="profile">
              <strong>{profile.display_name}</strong>
              <span>{profile.role === "admin" ? "ผู้ดูแลระบบ" : "เจ้าหน้าที่"}</span>
            </div>
            <form action={signOut}>
              <button className="button" type="submit">ออกจากระบบ</button>
            </form>
          </div>
        </div>
      </header>
      <main className="workspace">{children}</main>
    </>
  );
}
