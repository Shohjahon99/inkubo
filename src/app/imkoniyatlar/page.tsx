import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { getOpenOpportunities, getResidency, matchOpportunity } from "@/lib/data";
import { OPPORTUNITY_KINDS, type Level } from "@/lib/constants";

export const metadata: Metadata = { title: "Imkoniyatlar radari" };

export default async function OpportunitiesPage() {
  const user = await requireUser();
  const residency = getResidency(user.id);
  const ctx = { region: user.region, level: (residency?.level ?? "L0") as Level, sector: residency?.sector ?? "" };
  const items = getOpenOpportunities()
    .map((o) => ({ o, m: matchOpportunity(o, ctx) }))
    .sort((a, b) => b.m.percent - a.m.percent || a.m.daysLeft - b.m.daysLeft);

  return (
    <div className="container-page py-10">
      <p className="eyebrow">Modul 10 · Imkoniyatlar radari</p>
      <h1 className="h1 mt-2">Grant, imtiyoz va tanlovlar</h1>
      <p className="mt-2 max-w-2xl text-muted">
        Ro‘yxat sizning hududingiz ({user.region || "ko‘rsatilmagan"}), darajangiz ({ctx.level}) va sohangizga ({ctx.sector || "ko‘rsatilmagan"}) moslab saralangan.
      </p>
      <div className="mt-8 space-y-4">
        {items.length === 0 && <p className="card text-muted">Hozircha ochiq imkoniyat yo‘q.</p>}
        {items.map(({ o, m }) => (
          <article key={o.id} className="card grid gap-4 md:grid-cols-[1fr_180px]">
            <div>
              <div className="flex flex-wrap gap-2">
                <span className="badge bg-navy text-cream">{OPPORTUNITY_KINDS[o.kind] ?? o.kind}</span>
                <span className={`badge ${m.daysLeft <= 7 ? "bg-danger/10 text-danger" : "bg-cream-2 text-muted"}`}>
                  {m.daysLeft} kun qoldi · {o.deadline}
                </span>
              </div>
              <h2 className="mt-3 font-display text-lg font-semibold">{o.title}</h2>
              <p className="text-sm text-muted">{o.organization} · {o.amount}</p>
              <p className="mt-2 text-sm leading-relaxed">{o.description}</p>
              {o.url && <a href={o.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm font-semibold underline">Rasmiy manba →</a>}
            </div>
            <div className="rounded-xl bg-cream-2 p-4 text-center">
              <p className={`font-display text-4xl font-semibold ${m.percent >= 90 ? "text-teal" : m.percent >= 60 ? "text-amber-deep" : "text-muted"}`}>{m.percent}%</p>
              <p className="text-xs text-muted">moslik</p>
              {m.missing.length > 0 && <p className="mt-2 text-xs text-muted">Yetishmaydi: {m.missing.join("; ")}</p>}
            </div>
          </article>
        ))}
      </div>
      <p className="mt-6 text-xs text-muted">SMS va Telegram orqali eslatmalar (14, 7 va 2 kun oldin) keyingi bosqichda ulanadi.</p>
    </div>
  );
}
