"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { run } from "@/lib/db";
import { enroll, getCourse, hasPaid } from "@/lib/data";

const PROVIDERS = ["click", "payme", "uzum"] as const;

/**
 * MVP: demo to'lov. Haqiqiy Click / Payme / Uzum integratsiyasi uchun merchant shartnomasi
 * va callback endpointlari kerak (README → "To‘lov tizimlari").
 */
export async function payForCourse(slug: string, form: FormData) {
  const user = await requireUser();
  const course = getCourse(slug);
  if (!course || course.price === 0) redirect(`/kurslar/${slug}`);
  if (hasPaid(user.id, course.id)) redirect(`/kurslar/${slug}`);
  const provider = String(form.get("provider"));
  if (!(PROVIDERS as readonly string[]).includes(provider)) redirect(`/tolov/${slug}`);
  if (process.env.INKUBO_PAYMENT_MODE === "live") {
    // Haqiqiy provayder ulanmaguncha live rejimda to'lov qabul qilinmaydi.
    redirect(`/tolov/${slug}?xato=live`);
  }
  run("INSERT INTO payments (user_id, course_id, amount, provider, status) VALUES (?, ?, ?, ?, 'paid')", user.id, course.id, course.price, `${provider}:demo`);
  enroll(user.id, course.id);
  redirect(`/kurslar/${slug}/1`);
}
