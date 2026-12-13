import type { Metadata } from "next";
import Link from "next/link";
import { getProduct } from "@/lib/crm/products";
import { ProductForm } from "../product-form";

export const metadata: Metadata = { title: "แก้ไขสินค้า" };

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const product = await getProduct((await params).id);
  return (
    <>
      <Link className="back-link" href="/products">← สินค้า</Link>
      <div className="page-heading detail-heading"><h1>แก้ไขสินค้า</h1></div>
      <ProductForm product={product} />
    </>
  );
}
