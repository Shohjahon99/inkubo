import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { competitorLimit, effectiveLevel } from "@/lib/access";
import { addCompetitor, deleteCompetitor, makeCompetitorReport } from "@/app/actions/modules";
import { ActionForm } from "@/components/ActionForm";
import { SubmitButton } from "@/components/FormBits";
import { Markdown } from "@/components/Markdown";

export const metadata: Metadata = { title: "Raqobat tahlili" };

export default async function CompetitorsPage() {
  const user = await requireUser();
  const limit = competitorLimit(effectiveLevel(user));

  if (limit === 0) {
    return (
      <div className="container-page max-w-3xl py-16">
        <p className="eyebrow">Modul 9 · AI raqobat tahlili</p>
        <h1 className="h1 mt-2">Raqobatchilarni kuzatib boring</h1>
        <div className="card mt-6">
          <p>Bu modul L1 va undan yuqori rezidentlar uchun ochiladi (L1 – 3 ta, L2 – 10 ta, L3 – 30 ta raqobatchi).</p>
          <Link href="/rezidentlik" className="btn btn-primary mt-4">Rezidentlikka ariza</Link>
        </div>
      </div>
    );
  }

  const competitors = all<{ id: number; name: string; channel: string; price_note: string; strengths: string; weaknesses: string }>(
    "SELECT * FROM competitors WHERE user_id = ? ORDER BY id",
    user.id,
  );
  const reports = all<{ id: number; period: string; content: string; source: string; created_at: string }>(
    "SELECT * FROM competitor_reports WHERE user_id = ? ORDER BY id DESC LIMIT 6",
    user.id,
  );

  return (
    <div className="container-page space-y-8 py-10">
      <div>
        <p className="eyebrow">Modul 9 · AI raqobat tahlili</p>
        <h1 className="h1 mt-2">Raqobatchilar va hisobotlar</h1>
        <p className="mt-2 max-w-3xl text-muted">
          Raqobatchilarni qo‘shing — AI kunlik, oylik yoki yillik hisobot tayyorlaydi. Marketplace va ijtimoiy tarmoqlarni avtomatik kuzatish keyingi bosqichda ulanadi
          (faqat ochiq ma’lumotlar va rasmiy API’lar orqali).
        </p>
      </div>

      <section className="grid gap-6 lg:grid-cols-[380px_1fr]">
        <div className="card h-fit">
          <p className="font-semibold">Raqobatchi qo‘shish ({competitors.length}/{limit})</p>
          <ActionForm action={addCompetitor} submit="Qo‘shish" className="mt-3 space-y-3">
            <input name="name" className="input" placeholder="Nomi" required />
            <input name="channel" className="input" placeholder="Kanal: Uzum, Instagram, do‘kon…" />
            <input name="price_note" className="input" placeholder="Narx (masalan: 45 000 so‘m)" />
            <textarea name="strengths" rows={2} className="input" placeholder="Kuchli tomonlari" />
            <textarea name="weaknesses" rows={2} className="input" placeholder="Zaif tomonlari" />
          </ActionForm>
        </div>
        <div className="space-y-3">
          {competitors.length === 0 && <p className="card text-muted">Hali raqobatchi qo‘shilmagan.</p>}
          {competitors.map((c) => (
            <div key={c.id} className="card flex items-start justify-between gap-3">
              <div className="text-sm">
                <p className="font-display text-base font-semibold">{c.name}</p>
                <p className="text-muted">{c.channel || "—"} · {c.price_note || "narx yo‘q"}</p>
                {c.strengths && <p className="mt-1"><b>+</b> {c.strengths}</p>}
                {c.weaknesses && <p><b>−</b> {c.weaknesses}</p>}
              </div>
              <form action={deleteCompetitor.bind(null, c.id)}><SubmitButton className="btn btn-ghost !px-2.5 !py-1 text-danger">O‘chirish</SubmitButton></form>
            </div>
          ))}
          {competitors.length > 0 && (
            <form action={makeCompetitorReport} className="card flex flex-wrap items-center gap-3">
              <select name="period" defaultValue="Oylik" className="input !w-40" aria-label="Davr">
                <option>Kunlik</option>
                <option>Oylik</option>
                <option>Yillik</option>
              </select>
              <SubmitButton pending="AI tahlil qilmoqda…">Hisobot tayyorlash</SubmitButton>
            </form>
          )}
        </div>
      </section>

      {reports.length > 0 && (
        <section className="space-y-4">
          <h2 className="h2">Hisobotlar</h2>
          {reports.map((r) => (
            <article key={r.id} className="card">
              <div className="flex gap-2 text-xs">
                <span className="badge bg-navy text-cream">{r.period}</span>
                <span className={`badge ${r.source === "ai" ? "bg-teal/10 text-teal" : "bg-cream-2 text-muted"}`}>{r.source === "ai" ? "AI" : "demo"}</span>
                <span className="text-muted">{r.created_at.slice(0, 16)}</span>
              </div>
              <div className="mt-2"><Markdown text={r.content} /></div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
