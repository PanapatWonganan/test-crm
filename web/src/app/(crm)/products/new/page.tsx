import type { Metadata } from "next";
import Link from "next/link";
import { requireCrmAdmin } from "@/lib/crm/session";
import { ProductForm } from "../product-form";

export const metadata: Metadata = { title: "เพิ่มสินค้า" };

export default async function NewProductPage() {
  await requireCrmAdmin();
  return (
    <>
      <Link className="back-link" href="/products">← สินค้า</Link>
      <div className="page-heading detail-heading"><h1>เพิ่มสินค้า</h1></div>
      <ProductForm />
    </>
  );
}
