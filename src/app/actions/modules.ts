"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser, type User } from "@/lib/auth";
import { all, get, run } from "@/lib/db";
import { competitorReport, generateDocument, productDescription, regionAdvice } from "@/lib/ai";
import {
  canManageResident,
  competitorLimit,
  effectiveLevel,
  getIncubator,
  marketplaceLimits,
  PLAN_PRICE,
  planQuotaUsage,
  regionAdviceQuota,
} from "@/lib/access";
import { PROFILE_FIELDS, REGIONS, STAFF_ROLES } from "@/lib/constants";
import { getProfile } from "@/lib/data";
import { MARKETPLACES, PLAN_TEMPLATES, readinessScore } from "@/lib/modules";

export type ModState = { error?: string; ok?: string } | undefined;

/* ---------------------------------------------------------------- Modul 3: Hudud */

export async function askRegionAdvice(_: ModState, form: FormData): Promise<ModState> {
  const user = await requireUser();
  const region = String(form.get("region") ?? "");
  if (!(REGIONS as readonly string[]).includes(region)) return { error: "Hududni tanlang." };
  const question = String(form.get("question") ?? "").trim().slice(0, 500);
  const quota = regionAdviceQuota(effectiveLevel(user));
  const used = get<{ n: number }>(
    "SELECT COUNT(*) AS n FROM region_advice WHERE user_id = ? AND created_at >= datetime('now', '-30 days')",
    user.id,
  )!.n;
  if (used >= quota) return { error: `Oylik limit tugadi (${quota} ta). Rezidentlik darajasi oshganda limit kengayadi.` };
  const stats = get<{ population_mln: number; key_sectors: string; opportunities: string; zones: string }>(
    "SELECT population_mln, key_sectors, opportunities, zones FROM region_stats WHERE region = ?",
    region,
  );
  if (!stats) return { error: "Bu hudud bo‘yicha ma’lumot hali yo‘q." };
  const advice = await regionAdvice({ region, stats, question, profile: getProfile(user.id) });
  run("INSERT INTO region_advice (user_id, region, question, content, source) VALUES (?, ?, ?, ?, ?)", user.id, region, question, advice.content, advice.source);
  revalidatePath("/hudud");
  return { ok: "Tavsiya tayyor." };
}

/* ---------------------------------------------------------------- Modul 4: AI biznes-reja */

export async function orderBusinessPlan(_: ModState, form: FormData): Promise<ModState> {
  const user = await requireUser();
  const template = String(form.get("template") ?? "");
  const tpl = PLAN_TEMPLATES.find((t) => t.id === template);
  if (!tpl) return { error: "Shablonni tanlang." };
  const title = String(form.get("title") ?? "").trim().slice(0, 120);
  if (title.length < 3) return { error: "Loyiha nomini kiriting." };

  const inputs: Record<string, string> = {};
  for (const key of Object.keys(PROFILE_FIELDS)) inputs[key] = String(form.get(key) ?? "").trim().slice(0, 3000);
  if (Object.values(inputs).filter((v) => v.length >= 20).length < 4) {
    return { error: "Kamida 4 ta maydonni batafsil to‘ldiring (har biri kamida 1–2 gap)." };
  }

  // Rezidentlar va xodimlar – inkubator kvotasi hisobidan; boshqalar – pullik (MVP’da demo to'lov).
  const level = effectiveLevel(user);
  let paidBy = "inkubator kvotasi";
  const incubatorId =
    user.role === "resident"
      ? (get<{ incubator_id: number | null }>("SELECT incubator_id FROM residency WHERE user_id = ?", user.id)?.incubator_id ?? null)
      : user.incubator_id;
  if (!level) {
    if (form.get("confirm_payment") !== "on") return { error: `Biznes-reja narxi ${PLAN_PRICE.toLocaleString("ru-RU")} so‘m. To‘lovni tasdiqlang.` };
    paidBy = `demo to‘lov ${PLAN_PRICE}`;
  } else if (incubatorId) {
    const q = planQuotaUsage(incubatorId);
    if (q.used >= q.quota) return { error: `Inkubatoringizning oylik biznes-reja kvotasi tugagan (${q.used}/${q.quota}). Kuratoringizga murojaat qiling.` };
  }

  const doc = await generateDocument({
    kind: "biznes_reja",
    title: `Biznes-reja: ${title}`,
    ownerName: user.name,
    region: user.region,
    profile: inputs,
    extra: tpl.instruction,
  });
  const res = run(
    "INSERT INTO documents (user_id, course_id, kind, title, content, source) VALUES (?, NULL, 'biznes_reja', ?, ?, ?)",
    user.id,
    `Biznes-reja: ${title} (${tpl.name})`,
    doc.content,
    doc.source,
  );
  const docId = Number(res.lastInsertRowid);
  run(
    "INSERT INTO plan_orders (user_id, template, title, inputs, document_id, paid_by, incubator_id) VALUES (?, ?, ?, ?, ?, ?, ?)",
    user.id,
    tpl.id,
    title,
    JSON.stringify(inputs),
    docId,
    paidBy,
    level ? incubatorId : null,
  );
  redirect(`/hujjatlar/${docId}`);
}

/* ---------------------------------------------------------------- Modul 5: Marketplace */

export async function addProduct(_: ModState, form: FormData): Promise<ModState> {
  const user = await requireUser();
  const limits = marketplaceLimits(effectiveLevel(user));
  if (!limits) return { error: "Marketplace moduli L1 va undan yuqori rezidentlar uchun ochiq." };
  const count = get<{ n: number }>("SELECT COUNT(*) AS n FROM products WHERE user_id = ?", user.id)!.n;
  if (count >= limits.products) return { error: `Darajangiz uchun mahsulot limiti: ${limits.products}.` };
  const s = (k: string) => String(form.get(k) ?? "").trim();
  const n = (k: string) => Math.max(0, Math.round(Number(s(k).replace(/\s/g, "")) || 0));
  if (s("name").length < 3) return { error: "Mahsulot nomini kiriting." };
  if (n("price") <= 0) return { error: "Narxni kiriting." };
  run(
    "INSERT INTO products (user_id, name, description, category, price, cost, stock, barcode) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    user.id,
    s("name").slice(0, 200),
    s("description").slice(0, 5000),
    s("category").slice(0, 100),
    n("price"),
    n("cost"),
    n("stock"),
    s("barcode").slice(0, 40),
  );
  revalidatePath("/savdo");
  return { ok: "Mahsulot qo‘shildi." };
}

export async function publishProduct(productId: number, form: FormData) {
  const user = await requireUser();
  const product = get<{ user_id: number; price: number }>("SELECT user_id, price FROM products WHERE id = ?", productId);
  if (!product || product.user_id !== user.id) redirect("/savdo");
  const limits = marketplaceLimits(effectiveLevel(user));
  if (!limits) redirect("/savdo");
  const chosen = MARKETPLACES.filter((m) => form.get(`mp_${m.id}`) === "on");
  const used = all<{ marketplace: string }>(
    "SELECT DISTINCT pl.marketplace FROM product_listings pl JOIN products p ON p.id = pl.product_id WHERE p.user_id = ?",
    user.id,
  ).map((r) => r.marketplace);
  const allowed = new Set(used);
  for (const m of chosen) {
    if (!allowed.has(m.id) && allowed.size >= limits.marketplaces) continue;
    allowed.add(m.id);
    const commission = Math.min(60, Math.max(0, Number(form.get(`fee_${m.id}`)) || m.defaultFee));
    // Marja saqlanishi uchun komissiyani narxga qo'shamiz: price / (1 - komissiya).
    const price = Math.round(product.price / (1 - commission / 100) / 100) * 100;
    run(
      `INSERT INTO product_listings (product_id, marketplace, commission, price, status, synced_at) VALUES (?, ?, ?, ?, 'demo_active', datetime('now'))
       ON CONFLICT(product_id, marketplace) DO UPDATE SET commission = excluded.commission, price = excluded.price, status = 'demo_active', synced_at = datetime('now')`,
      productId,
      m.id,
      commission,
      price,
    );
  }
  revalidatePath("/savdo");
}

export async function unpublishProduct(productId: number, marketplace: string) {
  const user = await requireUser();
  const product = get<{ user_id: number }>("SELECT user_id FROM products WHERE id = ?", productId);
  if (!product || product.user_id !== user.id) redirect("/savdo");
  run("DELETE FROM product_listings WHERE product_id = ? AND marketplace = ?", productId, marketplace);
  revalidatePath("/savdo");
}

export async function deleteProduct(productId: number) {
  const user = await requireUser();
  run("DELETE FROM products WHERE id = ? AND user_id = ?", productId, user.id);
  revalidatePath("/savdo");
}

export async function aiProductDescription(productId: number) {
  const user = await requireUser();
  const p = get<{ user_id: number; name: string; category: string; description: string }>("SELECT user_id, name, category, description FROM products WHERE id = ?", productId);
  if (!p || p.user_id !== user.id) redirect("/savdo");
  const d = await productDescription({ name: p.name, category: p.category, notes: p.description });
  run("UPDATE products SET description = ? WHERE id = ?", d.content, productId);
  revalidatePath("/savdo");
}

/* ---------------------------------------------------------------- Modul 6: Lidlar */

/**
 * Lid bilan ishlash huquqi: admin – hammasi; inkubator xodimlari – faqat o'z hududi lidlari
 * va hali hech kim olmagan yoki o'z inkubatori xodimi olgan lidlar (TZ 10.3 ekskluzivlik).
 */
function canWorkLead(staff: User, lead: { region: string; assigned_to: number | null }) {
  if (staff.role === "admin") return true;
  const inc = getIncubator(staff.incubator_id);
  if (inc && inc.region !== lead.region) return false;
  if (!lead.assigned_to || lead.assigned_to === staff.id) return true;
  const owner = get<{ incubator_id: number | null }>("SELECT incubator_id FROM users WHERE id = ?", lead.assigned_to);
  return Boolean(staff.incubator_id && owner?.incubator_id === staff.incubator_id);
}

export async function updateLead(leadId: number, form: FormData) {
  const staff = await requireUser(STAFF_ROLES);
  const status = String(form.get("status") ?? "");
  if (!["new", "contacted", "interested", "resident", "declined"].includes(status)) return;
  const lead = get<{ assigned_to: number | null; region: string }>("SELECT assigned_to, region FROM leads WHERE id = ?", leadId);
  if (!lead || !canWorkLead(staff, lead)) return;
  const note = String(form.get("note") ?? "").trim().slice(0, 1000);
  run("UPDATE leads SET status = ?, note = ?, assigned_to = COALESCE(assigned_to, ?), updated_at = datetime('now') WHERE id = ?", status, note, staff.id, leadId);
  revalidatePath("/lidlar");
}

export async function markLeadContacted(leadId: number) {
  const staff = await requireUser(STAFF_ROLES);
  const lead = get<{ assigned_to: number | null; contacted_count: number; region: string }>("SELECT assigned_to, contacted_count, region FROM leads WHERE id = ?", leadId);
  if (!lead || !canWorkLead(staff, lead)) return;
  // Spamga qarshi: 30 kunda ko'pi bilan 2 ta xabar.
  if (lead.contacted_count >= 2) return;
  run(
    "UPDATE leads SET contacted_count = contacted_count + 1, status = CASE WHEN status = 'new' THEN 'contacted' ELSE status END, assigned_to = COALESCE(assigned_to, ?), updated_at = datetime('now') WHERE id = ?",
    staff.id,
    leadId,
  );
  revalidatePath("/lidlar");
}

export async function importLeads(_: ModState, form: FormData): Promise<ModState> {
  await requireUser(["admin"]);
  const lines = String(form.get("csv") ?? "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  let added = 0;
  for (const line of lines) {
    const [stir, name, legal, activity, region, date] = line.split(";").map((x) => x?.trim() ?? "");
    if (!/^\d{9}$/.test(stir) || !name || !(REGIONS as readonly string[]).includes(region)) continue;
    const res = run(
      "INSERT OR IGNORE INTO leads (stir, name, legal_form, activity, region, registered_at, source) VALUES (?, ?, ?, ?, ?, ?, 'import')",
      stir,
      name.slice(0, 200),
      legal === "MChJ" ? "MChJ" : "YTT",
      activity.slice(0, 200),
      region,
      /^\d{4}-\d{2}-\d{2}/.test(date) ? date : new Date().toISOString().slice(0, 19).replace("T", " "),
    );
    added += Number(res.changes);
  }
  revalidatePath("/lidlar");
  return { ok: `${added} ta lid qo‘shildi (${lines.length - added} ta qator o‘tkazib yuborildi).` };
}

/* ---------------------------------------------------------------- Modul 7: Moliyalash */

export async function requestFunding(_: ModState, form: FormData): Promise<ModState> {
  const user = await requireUser(["resident"]);
  const partnerId = Number(form.get("partner_id"));
  const partner = get<{ id: number; min_score: number; name: string }>("SELECT id, min_score, name FROM partners WHERE id = ?", partnerId);
  if (!partner) return { error: "Hamkorni tanlang." };
  const score = readinessScore(user.id).total;
  if (score < partner.min_score) return { error: `Tayyorlik balingiz ${score}. ${partner.name} uchun kamida ${partner.min_score} kerak.` };
  const amount = Math.round(Number(String(form.get("amount") ?? "").replace(/\s/g, "")) || 0);
  const purpose = String(form.get("purpose") ?? "").trim().slice(0, 1000);
  if (amount <= 0 || purpose.length < 20) return { error: "Summa va mablag‘ maqsadini batafsil yozing." };
  if (get("SELECT 1 FROM funding_requests WHERE user_id = ? AND partner_id = ?", user.id, partnerId)) return { error: "Bu hamkorga ariza allaqachon yuborilgan." };
  run("INSERT INTO funding_requests (user_id, partner_id, amount, purpose, readiness) VALUES (?, ?, ?, ?, ?)", user.id, partnerId, amount, purpose, score);
  revalidatePath("/moliyalash");
  return { ok: `Ariza ${partner.name} uchun kurator orqali tayyorlanmoqda.` };
}

export async function setFundingStatus(id: number, form: FormData) {
  const staff = await requireUser(STAFF_ROLES);
  const status = String(form.get("status"));
  if (!["sent", "meeting", "due_diligence", "funded", "declined"].includes(status)) return;
  const req = get<{ user_id: number }>("SELECT user_id FROM funding_requests WHERE id = ?", id);
  if (!req || !canManageResident(staff, req.user_id)) return;
  run("UPDATE funding_requests SET status = ? WHERE id = ?", status, id);
  revalidatePath("/moliyalash");
}

export async function addPartner(form: FormData) {
  await requireUser(["admin"]);
  const s = (k: string) => String(form.get(k) ?? "").trim();
  if (!["fond", "bank"].includes(s("kind")) || !s("name")) return;
  run("INSERT INTO partners (kind, name, focus, ticket, min_score) VALUES (?, ?, ?, ?, ?)", s("kind"), s("name"), s("focus"), s("ticket"), Math.min(100, Math.max(0, Number(s("min_score")) || 70)));
  revalidatePath("/moliyalash");
}

/* ---------------------------------------------------------------- Modul 9: Raqobat */

export async function addCompetitor(_: ModState, form: FormData): Promise<ModState> {
  const user = await requireUser();
  const limit = competitorLimit(effectiveLevel(user));
  if (limit === 0) return { error: "Raqobat tahlili L1 va undan yuqori rezidentlar uchun ochiq." };
  const count = get<{ n: number }>("SELECT COUNT(*) AS n FROM competitors WHERE user_id = ?", user.id)!.n;
  if (count >= limit) return { error: `Darajangiz uchun limit: ${limit} ta raqobatchi.` };
  const s = (k: string) => String(form.get(k) ?? "").trim().slice(0, 500);
  if (s("name").length < 2) return { error: "Raqobatchi nomini kiriting." };
  run("INSERT INTO competitors (user_id, name, channel, price_note, strengths, weaknesses) VALUES (?, ?, ?, ?, ?, ?)", user.id, s("name"), s("channel"), s("price_note"), s("strengths"), s("weaknesses"));
  revalidatePath("/raqobat");
  return { ok: "Qo‘shildi." };
}

export async function deleteCompetitor(id: number) {
  const user = await requireUser();
  run("DELETE FROM competitors WHERE id = ? AND user_id = ?", id, user.id);
  revalidatePath("/raqobat");
}

export async function makeCompetitorReport(form: FormData) {
  const user = await requireUser();
  const period = ["Kunlik", "Oylik", "Yillik"].includes(String(form.get("period"))) ? String(form.get("period")) : "Oylik";
  const competitors = all<{ name: string; channel: string; price_note: string; strengths: string; weaknesses: string }>(
    "SELECT name, channel, price_note, strengths, weaknesses FROM competitors WHERE user_id = ?",
    user.id,
  );
  if (competitors.length === 0) return;
  const report = await competitorReport({ period, competitors, profile: getProfile(user.id) });
  run("INSERT INTO competitor_reports (user_id, period, content, source) VALUES (?, ?, ?, ?)", user.id, period, report.content, report.source);
  revalidatePath("/raqobat");
}
