"use server";

import { redirect } from "next/navigation";
import { get, run } from "@/lib/db";
import { createSession, destroySession } from "@/lib/auth";
import { hashPassword, normalizePhone, verifyPassword } from "@/lib/password";
import { REGIONS } from "@/lib/constants";

export type FormState = { error?: string; ok?: string } | undefined;

export async function register(_: FormState, form: FormData): Promise<FormState> {
  const name = String(form.get("name") ?? "").trim();
  const phone = normalizePhone(String(form.get("phone") ?? ""));
  const region = String(form.get("region") ?? "");
  const password = String(form.get("password") ?? "");

  if (name.length < 3) return { error: "Ism va familiyani to‘liq kiriting." };
  if (!/^998\d{9}$/.test(phone)) return { error: "Telefon raqamini +998 XX XXX XX XX formatida kiriting." };
  if (!(REGIONS as readonly string[]).includes(region)) return { error: "Hududni tanlang." };
  if (password.length < 8) return { error: "Parol kamida 8 belgidan iborat bo‘lsin." };
  if (get("SELECT 1 FROM users WHERE phone = ?", phone)) return { error: "Bu raqam bilan hisob mavjud. Kirish sahifasidan foydalaning." };

  const result = run(
    "INSERT INTO users (phone, name, password_hash, role, region) VALUES (?, ?, ?, 'student', ?)",
    phone,
    name,
    hashPassword(password),
    region,
  );
  await createSession(Number(result.lastInsertRowid));
  redirect("/kabinet");
}

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const phone = normalizePhone(String(form.get("phone") ?? ""));
  const password = String(form.get("password") ?? "");
  const user = get<{ id: number; password_hash: string }>("SELECT id, password_hash FROM users WHERE phone = ?", phone);
  if (!user || !verifyPassword(password, user.password_hash)) {
    return { error: "Telefon raqami yoki parol noto‘g‘ri." };
  }
  await createSession(user.id);
  const next = String(form.get("next") ?? "");
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/kabinet");
}

export async function logout() {
  await destroySession();
  redirect("/");
}
