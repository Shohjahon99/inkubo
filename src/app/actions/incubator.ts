"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { get, run, tx } from "@/lib/db";
import { generateDocument } from "@/lib/ai";
import { canManageResident, getIncubator, planQuotaUsage } from "@/lib/access";
import { REGIONS } from "@/lib/constants";
import { getProfile } from "@/lib/data";
import { normalizePhone } from "@/lib/password";
import { PLAN_TEMPLATES } from "@/lib/modules-config";

export type IncState = { error?: string; ok?: string } | undefined;

async function requireIncubatorHead() {
  const user = await requireUser(["incubator"]);
  const inc = getIncubator(user.incubator_id);
  if (!inc) redirect("/kabinet");
  return { user, inc };
}

/** Brending: nom, shior, asosiy rang (oq yorliq). */
export async function updateBranding(_: IncState, form: FormData): Promise<IncState> {
  const { inc } = await requireIncubatorHead();
  const name = String(form.get("name") ?? "").trim().slice(0, 120);
  const tagline = String(form.get("tagline") ?? "").trim().slice(0, 200);
  const color = String(form.get("brand_color") ?? "");
  if (name.length < 3) return { error: "Inkubator nomini kiriting." };
  if (!/^#[0-9a-fA-F]{6}$/.test(color)) return { error: "Rangni #RRGGBB formatida tanlang." };
  run("UPDATE incubators SET name = ?, tagline = ?, brand_color = ? WHERE id = ?", name, tagline, color, inc.id);
  revalidatePath("/inkubator");
  return { ok: "Saqlandi." };
}

/** Ro'yxatdan o'tgan foydalanuvchini telefon raqami orqali inkubator kuratori qilish. */
export async function addCurator(_: IncState, form: FormData): Promise<IncState> {
  const { inc } = await requireIncubatorHead();
  const phone = normalizePhone(String(form.get("phone") ?? ""));
  const target = get<{ id: number; role: string; incubator_id: number | null; name: string }>(
    "SELECT id, role, incubator_id, name FROM users WHERE phone = ?",
    phone,
  );
  if (!target) return { error: "Bu raqam bilan foydalanuvchi topilmadi. Avval u platformada ro‘yxatdan o‘tishi kerak." };
  if (target.role === "resident" || target.role === "admin" || target.role === "incubator") {
    return { error: "Rezident, administrator yoki boshqa inkubator rahbarini kurator qilib bo‘lmaydi." };
  }
  if (target.role === "curator" && target.incubator_id && target.incubator_id !== inc.id) {
    return { error: "Bu kurator boshqa inkubatorga biriktirilgan." };
  }
  run("UPDATE users SET role = 'curator', incubator_id = ? WHERE id = ?", inc.id, target.id);
  revalidatePath("/inkubator");
  return { ok: `${target.name} kurator sifatida qo‘shildi.` };
}

export async function removeCurator(curatorId: number) {
  const { inc } = await requireIncubatorHead();
  const c = get<{ incubator_id: number | null; role: string }>("SELECT incubator_id, role FROM users WHERE id = ?", curatorId);
  if (!c || c.role !== "curator" || c.incubator_id !== inc.id) return;
  const busy = get<{ n: number }>("SELECT COUNT(*) AS n FROM residency WHERE curator_id = ?", curatorId)!.n;
  if (busy > 0) return; // avval rezidentlarni boshqa kuratorga o'tkazish kerak
  run("UPDATE users SET role = 'student', incubator_id = NULL WHERE id = ?", curatorId);
  revalidatePath("/inkubator");
}

/** Inkubator o'z rezidenti uchun biznes-reja tayyorlaydi (kvota hisobidan). */
export async function planForResident(_: IncState, form: FormData): Promise<IncState> {
  const { user, inc } = await requireIncubatorHead();
  const residentId = Number(form.get("resident_id"));
  if (!canManageResident(user, residentId)) return { error: "Rezidentni tanlang." };
  const tpl = PLAN_TEMPLATES.find((t) => t.id === String(form.get("template")));
  if (!tpl) return { error: "Shablonni tanlang." };
  const q = planQuotaUsage(inc.id);
  if (q.used >= q.quota) return { error: `Oylik kvota tugagan (${q.used}/${q.quota}).` };
  const resident = get<{ name: string; region: string }>("SELECT name, region FROM users WHERE id = ?", residentId)!;
  const profile = getProfile(residentId);
  if (Object.keys(profile).length < 3) return { error: "Rezident profili yetarli emas: kamida 3 ta kurs vazifasi bajarilgan bo‘lishi kerak." };

  const title = `Biznes-reja: ${resident.name} (${tpl.name})`;
  const doc = await generateDocument({ kind: "biznes_reja", title, ownerName: resident.name, region: resident.region, profile, extra: tpl.instruction });
  tx(() => {
    const res = run(
      "INSERT INTO documents (user_id, course_id, kind, title, content, source) VALUES (?, NULL, 'biznes_reja', ?, ?, ?)",
      residentId,
      title,
      doc.content,
      doc.source,
    );
    run(
      "INSERT INTO plan_orders (user_id, template, title, inputs, document_id, paid_by, incubator_id) VALUES (?, ?, ?, ?, ?, ?, ?)",
      residentId,
      tpl.id,
      resident.name,
      JSON.stringify(profile),
      Number(res.lastInsertRowid),
      `inkubator: ${inc.name}`,
      inc.id,
    );
  });
  revalidatePath("/inkubator");
  return { ok: `${resident.name} uchun biznes-reja tayyor — rezidentning “Hujjatlarim” bo‘limida.` };
}

/* ---------------------------------------------------------------- Super admin: inkubatorlar */

export async function createIncubator(_: IncState, form: FormData): Promise<IncState> {
  await requireUser(["admin"]);
  const name = String(form.get("name") ?? "").trim().slice(0, 120);
  const region = String(form.get("region") ?? "");
  const quota = Math.max(0, Math.min(1000, Math.round(Number(form.get("plan_quota")) || 20)));
  const phone = normalizePhone(String(form.get("head_phone") ?? ""));
  if (name.length < 3) return { error: "Inkubator nomini kiriting." };
  if (!(REGIONS as readonly string[]).includes(region)) return { error: "Hududni tanlang." };
  const head = get<{ id: number; role: string }>("SELECT id, role FROM users WHERE phone = ?", phone);
  if (!head) return { error: "Rahbar telefon raqami bilan ro‘yxatdan o‘tgan foydalanuvchi topilmadi." };
  if (head.role === "resident" || head.role === "admin") return { error: "Rezident yoki administratorni inkubator rahbari qilib bo‘lmaydi." };
  tx(() => {
    const res = run("INSERT INTO incubators (name, region, plan_quota) VALUES (?, ?, ?)", name, region, quota);
    run("UPDATE users SET role = 'incubator', incubator_id = ? WHERE id = ?", Number(res.lastInsertRowid), head.id);
  });
  revalidatePath("/admin");
  return { ok: `“${name}” yaratildi.` };
}

export async function setIncubatorQuota(incubatorId: number, form: FormData) {
  await requireUser(["admin"]);
  const quota = Math.max(0, Math.min(1000, Math.round(Number(form.get("plan_quota")) || 0)));
  run("UPDATE incubators SET plan_quota = ? WHERE id = ?", quota, incubatorId);
  revalidatePath("/admin");
}
