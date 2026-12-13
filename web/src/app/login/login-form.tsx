"use client";

import { useActionState } from "react";
import { signIn } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(signIn, { message: "" });

  return (
    <form action={action} className="login-form" aria-busy={pending}>
      <label className="field">
        อีเมลหน่วยงาน
        <input type="email" name="email" autoComplete="username" maxLength={254} required />
      </label>
      <label className="field">
        รหัสผ่าน
        <input type="password" name="password" autoComplete="current-password" maxLength={1024} required />
      </label>
      {state.message && <p className="notice notice-error" role="alert">{state.message}</p>}
      <button className="button button-primary" type="submit" disabled={pending}>
        {pending ? "กำลังเข้าสู่ระบบ…" : "เข้าสู่ระบบ"}
      </button>
    </form>
  );
}
