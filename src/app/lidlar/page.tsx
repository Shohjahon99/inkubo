import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { all, get } from "@/lib/db";
import { REGIONS, STAFF_ROLES } from "@/lib/constants";
import { getIncubator } from "@/lib/access";
import { LEAD_STATUSES, suggestServices } from "@/lib/modules-config";
import { importLeads, markLeadContacted, updateLead } from "@/app/actions/modules";
import { ActionForm } from "@/components/ActionForm";
import { SubmitButton } from "@/components/FormBits";

export const metadata: Metadata = { title: "YTT/MChJ lidlari" };

type Lead = {
  id: number; stir: string; name: string; legal_form: string; activity: string; region: string; registered_at: string;
  status: string; note: string; source: string; contacted_count: number; assigned_name: string | null;
};

export default async function LeadsPage({ searchParams }: { searchParams: Promise<{ h?: string; s?: string }> }) {
  const staff = await requireUser(STAFF_ROLES);
  const { h, s } = await searchParams;
  // Hamkor inkubator xodimlari faqat o'z hududi lidlarini ko'radi (hudud ekskluzivligi).
  const lockedRegion = staff.role !== "admin" ? getIncubator(staff.incubator_id)?.region ?? null : null;
  const region = lockedRegion ?? ((REGIONS as readonly string[]).includes(h ?? "") ? h! : staff.role === "admin" ? "" : staff.region);
  const status = s && s in LEAD_STATUSES ? s : "";

  const where: string[] = [];
  const params: string[] = [];
  if (region) { where.push("l.region = ?"); params.push(region); }
  if (status) { where.push("l.status = ?"); params.push(status); }
  const leads = all<Lead>(
    `SELECT l.*, u.name AS assigned_name FROM leads l LEFT JOIN users u ON u.id = l.assigned_to
     ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY l.registered_at DESC LIMIT 200`,
    ...params,
  );
  const regionFilter = region ? "AND region = ?" : "";
  const regionArgs = region ? [region] : [];
  const today = get<{ n: number }>(`SELECT COUNT(*) AS n FROM leads WHERE registered_at >= datetime('now', '-1 day') ${regionFilter}`, ...regionArgs)!.n;
  const week = get<{ n: number }>(`SELECT COUNT(*) AS n FROM leads WHERE registered_at >= datetime('now', '-7 days') ${regionFilter}`, ...regionArgs)!.n;

  return (
    <div className="container-page space-y-8 py-10">
      <div>
        <p className="eyebrow">Modul 6 · Birdarcha real-time lidlari</p>
        <h1 className="h1 mt-2">Yangi ochilgan YTT va MChJ’lar</h1>
        <p className="mt-2 max-w-3xl text-muted">
          Biznes endi ochilgan payt — inkubator xizmati eng kerak bo‘lgan payt. Ro‘yxat hududingiz bo‘yicha saralangan.
          <b> Hozir namuna ma’lumot</b>: birdarcha / vazirlik API’si rasmiy shartnomadan keyin ulanadi; ungacha ochiq reyestrdan CSV import qilish mumkin.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card"><p className="font-display text-3xl font-semibold">{today}</p><p className="text-sm text-muted">so‘nggi 24 soatda</p></div>
        <div className="card"><p className="font-display text-3xl font-semibold">{week}</p><p className="text-sm text-muted">so‘nggi 7 kunda</p></div>
        <div className="card"><p className="font-display text-3xl font-semibold">{leads.filter((l) => l.status === "resident").length}</p><p className="text-sm text-muted">rezidentga aylangan</p></div>
      </div>

      <form action="/lidlar" className="flex flex-wrap items-end gap-3">
        <div>
          <label className="label" htmlFor="h">Hudud</label>
          <select id="h" name="h" defaultValue={region} className="input min-w-56" disabled={Boolean(lockedRegion)}>
            <option value="">Barcha hududlar</option>
            {REGIONS.map((r) => <option key={r}>{r}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="s">Holat</label>
          <select id="s" name="s" defaultValue={status} className="input min-w-44">
            <option value="">Barchasi</option>
            {Object.entries(LEAD_STATUSES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </div>
        <button className="btn btn-ghost">Filtrlash</button>
      </form>

      <div className="space-y-3">
        {leads.length === 0 && <p className="card text-muted">Bu filtr bo‘yicha lid yo‘q.</p>}
        {leads.map((l) => {
          const st = LEAD_STATUSES[l.status];
          const offer = `Assalomu alaykum! ${l.name.replace(" (namuna)", "")} ochilgani bilan tabriklaymiz. Inkubo biznes inkubatori birinchi 30 kun uchun bepul yordam taklif qiladi: ${suggestServices(l.activity).slice(0, 3).join(", ")}. Batafsil: inkubo.uz`;
          return (
            <article key={l.id} className="card grid gap-4 lg:grid-cols-[1fr_360px]">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`badge ${st.cls}`}>{st.label}</span>
                  <span className="badge bg-cream-2 text-muted">{l.legal_form}</span>
                  <span className="text-xs text-muted">{l.registered_at.slice(0, 16)} · {l.region}</span>
                </div>
                <h2 className="mt-2 font-display text-lg font-semibold">{l.name}</h2>
                <p className="text-sm text-muted">STIR {l.stir} · {l.activity}{l.assigned_name ? ` · mas’ul: ${l.assigned_name}` : ""}</p>
                <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted">Taklif qilish mumkin</p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {suggestServices(l.activity).map((x) => <span key={x} className="badge bg-amber/15 text-amber-deep">{x}</span>)}
                </div>
                <details className="mt-3 text-sm">
                  <summary className="cursor-pointer font-semibold">Taklif xabari shabloni (SMS / Telegram)</summary>
                  <p className="mt-2 rounded-xl bg-cream p-3">{offer}</p>
                </details>
              </div>
              <div className="space-y-2">
                <form action={updateLead.bind(null, l.id)} className="space-y-2">
                  <select name="status" defaultValue={l.status} className="input" aria-label="Holat">
                    {Object.entries(LEAD_STATUSES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                  </select>
                  <textarea name="note" defaultValue={l.note} rows={2} className="input" placeholder="Izoh" aria-label="Izoh" />
                  <SubmitButton className="btn btn-primary w-full">Saqlash</SubmitButton>
                </form>
                <form action={markLeadContacted.bind(null, l.id)}>
                  <SubmitButton className="btn btn-ghost w-full">
                    {l.contacted_count >= 2 ? "Xabar limiti tugagan (2/2)" : `Taklif yuborildi deb belgilash (${l.contacted_count}/2)`}
                  </SubmitButton>
                </form>
              </div>
            </article>
          );
        })}
      </div>

      {staff.role === "admin" && (
        <section className="card">
          <h2 className="h2">CSV import (ochiq reyestrdan)</h2>
          <p className="mt-1 text-sm text-muted">Har qator: <code>STIR;Nomi;YTT|MChJ;Faoliyat;Hudud;YYYY-MM-DD</code></p>
          <ActionForm action={importLeads} submit="Import qilish" className="mt-3 space-y-3">
            <textarea name="csv" rows={5} className="input font-mono text-xs" placeholder={"301234567;Misol Savdo;MChJ;Chakana savdo;Surxondaryo;2026-12-01"} />
          </ActionForm>
        </section>
      )}
    </div>
  );
}
