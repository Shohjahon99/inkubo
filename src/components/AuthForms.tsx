"use client";

import { useActionState } from "react";
import Link from "next/link";
import { login, register } from "@/app/actions/auth";
import { REGIONS } from "@/lib/constants";
import { FormMessage, SubmitButton } from "./FormBits";

export function LoginForm() {
  const [state, action] = useActionState(login, undefined);
  return (
    <form action={action} className="space-y-4">
      <div>
        <label className="label" htmlFor="phone">Telefon raqami</label>
        <input id="phone" name="phone" className="input" placeholder="+998 90 123 45 67" inputMode="tel" autoComplete="tel" required />
      </div>
      <div>
        <label className="label" htmlFor="password">Parol</label>
        <input id="password" name="password" type="password" className="input" autoComplete="current-password" required />
      </div>
      <FormMessage state={state} />
      <SubmitButton className="btn btn-primary w-full" pending="Kirilmoqda…">Kirish</SubmitButton>
      <p className="text-center text-sm text-muted">
        Hisobingiz yo‘qmi? <Link href="/royxat" className="font-semibold text-ink underline">Ro‘yxatdan o‘ting</Link>
      </p>
    </form>
  );
}

export function RegisterForm() {
  const [state, action] = useActionState(register, undefined);
  return (
    <form action={action} className="space-y-4">
      <div>
        <label className="label" htmlFor="name">Ism va familiya</label>
        <input id="name" name="name" className="input" autoComplete="name" required />
      </div>
      <div>
        <label className="label" htmlFor="phone">Telefon raqami</label>
        <input id="phone" name="phone" className="input" placeholder="+998 90 123 45 67" inputMode="tel" autoComplete="tel" required />
      </div>
      <div>
        <label className="label" htmlFor="region">Hudud</label>
        <select id="region" name="region" className="input" required defaultValue="">
          <option value="" disabled>Tanlang</option>
          {REGIONS.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="password">Parol (kamida 8 belgi)</label>
        <input id="password" name="password" type="password" className="input" autoComplete="new-password" minLength={8} required />
      </div>
      <FormMessage state={state} />
      <SubmitButton className="btn btn-primary w-full" pending="Yaratilmoqda…">Hisob yaratish</SubmitButton>
      <p className="text-center text-xs text-muted">
        SMS orqali tasdiqlash va OneID keyingi bosqichda ulanadi.
      </p>
    </form>
  );
}
