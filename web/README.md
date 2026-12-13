# CRM หน่วยงาน

แอป Next.js สำหรับดูข้อมูลลูกค้า สินค้า และออเดอร์ตามสิทธิ์ที่กำหนดใน Supabase

## ตั้งค่า

1. ใช้ [CRM migration](../supabase/migrations/20261214000000_create_crm_v1.sql) แล้วใช้ [migration สำหรับสินค้าและรายการออเดอร์](../supabase/migrations/20261214010000_add_products_and_order_items.sql) กับโปรเจกต์ Supabase สำหรับทดสอบ สำหรับฐานข้อมูลที่รัน CRM migration แล้ว ให้ใช้ไฟล์ใหม่ต่อจากเดิม
2. สร้างผู้ใช้แบบอีเมลและรหัสผ่านใน **Authentication → Users** ให้ยืนยันอีเมลแล้ว จากนั้นนำ UUID ของผู้ใช้มาแทนค่า `AUTH_USER_UUID` ในตัวอย่างและรันใน SQL Editor ใช้ `admin` สำหรับผู้ดูแล หรือ `staff` สำหรับเจ้าหน้าที่

   ```sql
   insert into public.profiles (id, display_name, role)
   values ('AUTH_USER_UUID', 'ผู้ดูแล CRM', 'admin');
   ```

3. จากโฟลเดอร์ `web` ให้คัดลอก `.env.example` เป็น `.env.local` และใส่ `NEXT_PUBLIC_SUPABASE_URL` กับ `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` จากหน้า **Connect** ใน Supabase โปรเจกต์เดียวกัน แอปใช้ Publishable Key กับ session ของผู้ใช้และให้ RLS กำหนดสิทธิ์เข้าถึงข้อมูล

   ```sh
   cp .env.example .env.local
   npm ci
   npm run dev
   ```

4. เปิด [หน้าเข้าสู่ระบบ](http://localhost:3000/login) ถ้าบัญชีเจ้าหน้าที่ยังไม่มีลูกค้า ให้เพิ่มแถวใน `public.customers` ด้วย `owner_id` ที่ตรงกับ UUID บัญชีนั้น จากนั้นเพิ่มแถวใน `public.orders` ให้ `customer_id` ตรงกับลูกค้า

## ตรวจสอบ

- `/login` รองรับบัญชีอีเมลและรหัสผ่านที่เปิดใช้งานใน `profiles`
- `/customers` ค้นหาตามชื่อ กรองตามสถานะ เรียงตามยอดออเดอร์ และแบ่งหน้า
- `/customers/[id]` แสดงยอดสะสมและประวัติออเดอร์ พร้อมชื่อสินค้า จำนวน ราคาต่อหน่วย และยอดต่อรายการ
- `/products` แสดงแคตตาล็อก ผู้ดูแลเพิ่มหรือแก้ไขสินค้าและราคาปัจจุบันได้
- `/orders` แสดงออเดอร์ตามสิทธิ์ของลูกค้า ผู้ดูแลสร้างออเดอร์พร้อมรายการได้ในธุรกรรมเดียว
- `/orders/[id]` แสดงรายละเอียดออเดอร์ ผู้ดูแลเติมรายการให้ออเดอร์เดิมที่ยังว่างได้โดยใช้ราคาขายจริง
- ราคาแคตตาล็อกและราคาในออเดอร์ใช้เงินบาท โดยเก็บราคา ชื่อ และ SKU ณ ตอนบันทึกรายการสินค้าไว้กับออเดอร์
- ยอดเป็น `0` เมื่อไม่มีรายการที่เข้าเกณฑ์ในฐานข้อมูล ระบบนับสถานะ `confirmed` และ `fulfilled`

```sh
npm run lint
npm run typecheck
npm run build
```
