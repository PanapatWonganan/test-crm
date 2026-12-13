"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const sections = [
  { href: "/customers", label: "ลูกค้า" },
  { href: "/products", label: "สินค้า" },
  { href: "/orders", label: "ออเดอร์" },
];

export function CrmNav() {
  const pathname = usePathname();
  return (
    <nav className="crm-nav" aria-label="เมนูหลัก">
      {sections.map(({ href, label }) => (
        <Link key={href} href={href} aria-current={pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
