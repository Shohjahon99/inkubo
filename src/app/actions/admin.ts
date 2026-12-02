"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { get, run } from "@/lib/db";
import { LEVEL_ORDER, OPPORTUNITY_KINDS, REGIONS } from "@/lib/constants";

export async function setUserRole(userId: number, form: FormData) {
  const admin = await requireUser(["admin"]);
  const role = String(form.get("role"));
  if (userId === admin.id) return; // o'z rolini tushirib qo'ymaslik uchun
  if (!["student", "curator", "admin"].includes(role)) return;
  const current = get<{ role: string }>("SELECT role FROM users WHERE id = ?", userId);
  if (!current || current.role === "resident") return; // rezident maqomi kurator paneli orqali boshqariladi
  run("UPDATE users SET role = ? WHERE id = ?", role, userId);
  revalidatePath("/admin");
}

export async function addOpportunity(form: FormData) {
  await requireUser(["admin"]);
  const s = (k: string) => String(form.get(k) ?? "").trim();
  const kind = s("kind");
  const region = s("region") || "all";
  const minLevel = s("min_level") || "L0";
  const deadline = s("deadline");
  const url = s("url");
  if (!(kind in OPPORTUNITY_KINDS) || !s("title") || !/^\d{4}-\d{2}-\d{2}$/.test(deadline)) return;
  if (region !== "all" && !(REGIONS as readonly string[]).includes(region)) return;
  if (!LEVEL_ORDER.includes(minLevel as never)) return;
  if (url && !/^https:\/\//.test(url)) return;
  run(
    "INSERT INTO opportunities (kind, title, organization, amount, deadline, region, sectors, min_level, description, url) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    kind,
    s("title"),
    s("organization"),
    s("amount"),
    deadline,
    region,
    s("sectors"),
    minLevel,
    s("description"),
    url,
  );
  revalidatePath("/admin");
  revalidatePath("/imkoniyatlar");
}

export async function deleteOpportunity(id: number) {
  await requireUser(["admin"]);
  run("DELETE FROM opportunities WHERE id = ?", id);
  revalidatePath("/admin");
  revalidatePath("/imkoniyatlar");
}

export async function setLessonVideo(lessonId: number, form: FormData) {
  await requireUser(["admin"]);
  const url = String(form.get("video_url") ?? "").trim();
  // Faqat ishonchli embed manbalari (YouTube nocookie, Vimeo) yoki bo'sh qiymat.
  if (url && !/^https:\/\/(www\.youtube-nocookie\.com\/embed\/|www\.youtube\.com\/embed\/|player\.vimeo\.com\/video\/)/.test(url)) return;
  run("UPDATE lessons SET video_url = ? WHERE id = ?", url, lessonId);
  revalidatePath("/admin");
}
