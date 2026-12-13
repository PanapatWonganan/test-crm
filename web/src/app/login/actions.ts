"use server";

import { redirect } from "next/navigation";
import { createSupabaseClient } from "@/lib/supabase/server";

export async function signIn(_previous: { message: string }, form: FormData) {
  const email = form.get("email");
  const password = form.get("password");

  if (typeof email !== "string" || !email.trim() || email.length > 254 ||
      typeof password !== "string" || !password || password.length > 1024) {
    return { message: "กรุณากรอกอีเมลและรหัสผ่านให้ครบ" };
  }

  const supabase = await createSupabaseClient();
  if (!supabase) return { message: "ยังไม่ได้ตั้งค่าการเชื่อมต่อ Supabase" };

  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error?.status === 429) return { message: "ลองเข้าสู่ระบบหลายครั้งเกินไป กรุณารอสักครู่แล้วลองใหม่" };
  if (error?.name === "AuthRetryableFetchError" || (error?.status && error.status >= 500)) {
    return { message: "เชื่อมต่อระบบเข้าสู่ระบบไม่ได้ กรุณาลองใหม่อีกครั้ง" };
  }
  if (error) return { message: "เข้าสู่ระบบไม่สำเร็จ กรุณาตรวจสอบอีเมลและรหัสผ่าน" };

  redirect("/customers");
}

export async function signOut() {
  const supabase = await createSupabaseClient();
  if (supabase) {
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error && error.name !== "AuthSessionMissingError") {
      throw new Error("Could not sign out of Supabase.");
    }
  }

  redirect("/login");
}
