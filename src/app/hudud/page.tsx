import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { all, get } from "@/lib/db";
import { REGIONS } from "@/lib/constants";
import { effectiveLevel, regionAdviceQuota } from "@/lib/access";
import { askRegionAdvice } from "@/app/actions/modules";
import { ActionForm } from "@/components/ActionForm";
import { Markdown } from "@/components/Markdown";

export const metadata: Metadata = { title: "Hududiy tahlil" };

type Stat = { region: string; population_mln: number; key_sectors: string; opportunities: string; zones: string; source: string };

export default async function RegionPage({ searchParams }: { searchParams: Promise<{ h?: string }> }) {
  const user = await requireUser();
  const { h } = await searchParams;
  const region = (REGIONS as readonly string[]).includes(h ?? "") ? h! : user.region || REGIONS[0];
  const stats = all<Stat>("SELECT * FROM region_stats ORDER BY population_mln DESC");
  const current = stats.find((s) => s.region === region);
  const level = effectiveLevel(user);
  const quota = regionAdviceQuota(level);
  const used = get<{ n: number }>("SELECT COUNT(*) AS n FROM region_advice WHERE user_id = ? AND created_at >= datetime('now', '-30 days')", user.id)!.n;
  const history = all<{ id: number; region: string; question: string; content: string; source: string; created_at: string }>(
    "SELECT * FROM region_advice WHERE user_id = ? ORDER BY id DESC LIMIT 5",
    user.id,
  );
  const investRegion = process.env.INVESTREGION_URL ?? "https://investregion.vercel.app";

  return (
    <div className="container-page space-y-8 py-10">
      <div>
        <p className="eyebrow">Modul 3 · InvestRegion integratsiyasi</p>
        <h1 className="h1 mt-2">Hududiy tahlil va AI soha tavsiyasi</h1>
        <p className="mt-2 max-w-3xl text-muted">
          Hudud pasporti va AI tavsiyasi: qaysi tumanda qaysi soha ko‘proq foyda keltirishi mumkin.
          Hozirgi ko‘rsatkichlar <b>namuna (taxminiy)</b>; InvestRegion API ulanganda real ma’lumot bilan almashtiriladi.
        </p>
      </div>

      <form className="flex flex-wrap items-end gap-3" action="/hudud">
        <div>
          <label className="label" htmlFor="h">Hudud</label>
          <select id="h" name="h" defaultValue={region} className="input min-w-64">
            {REGIONS.map((r) => <option key={r}>{r}</option>)}
          </select>
        </div>
        <button className="btn btn-ghost">Ko‘rsatish</button>
        <a href={investRegion} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">InvestRegion’da ochish ↗</a>
      </form>

      {current && (
        <div className="grid gap-4 md:grid-cols-3">
          <div className="card bg-navy text-cream">
            <p className="eyebrow !text-amber">Hudud pasporti</p>
            <p className="mt-2 font-display text-2xl font-semibold">{current.region}</p>
            <p className="mt-3 font-display text-4xl font-semibold text-amber">~{current.population_mln} mln</p>
            <p className="text-sm text-[#BCC6D8]">aholi (taxminiy)</p>
          </div>
          <div className="card">
            <p className="eyebrow">Asosiy sohalar</p>
            <p className="mt-2 text-sm leading-relaxed">{current.key_sectors}</p>
            <p className="eyebrow mt-4">Imtiyozli zonalar</p>
            <p className="mt-1 text-sm">{current.zones || "—"}</p>
          </div>
          <div className="card">
            <p className="eyebrow">Ko‘rinayotgan imkoniyatlar</p>
            <p className="mt-2 text-sm leading-relaxed">{current.opportunities}</p>
            <span className="badge mt-4 bg-cream-2 text-muted">Manba: {current.source === "namuna" ? "namuna ma’lumot" : current.source}</span>
          </div>
        </div>
      )}

      <section className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="card">
          <h2 className="h2">AI soha tavsiyasi</h2>
          <p className="mt-1 text-sm text-muted">
            Oylik limit: {quota === Infinity ? "cheksiz" : `${used}/${quota}`} · {level ? `daraja ${level}` : "tinglovchi"}
          </p>
          <ActionForm action={askRegionAdvice} submit="Tavsiya olish" pending="AI tahlil qilmoqda…" className="mt-4 space-y-3">
            <input type="hidden" name="region" value={region} />
            <label className="label" htmlFor="question">Savolingiz (ixtiyoriy)</label>
            <textarea id="question" name="question" rows={3} className="input" placeholder={`Masalan: ${region}da 100 mln so‘m bilan qanday biznes boshlash mumkin?`} />
          </ActionForm>
        </div>
        <div className="card">
          <p className="font-semibold">Hududlar solishtiruvi</p>
          <ul className="mt-3 space-y-1 text-sm">
            {stats.map((s) => (
              <li key={s.region} className="flex justify-between gap-2">
                <a href={`/hudud?h=${encodeURIComponent(s.region)}`} className={s.region === region ? "font-semibold underline" : "hover:underline"}>{s.region}</a>
                <span className="text-muted">~{s.population_mln} mln</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {history.length > 0 && (
        <section className="space-y-4">
          <h2 className="h2">Oxirgi tavsiyalar</h2>
          {history.map((a) => (
            <article key={a.id} className="card">
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="badge bg-navy text-cream">{a.region}</span>
                <span className={`badge ${a.source === "ai" ? "bg-teal/10 text-teal" : "bg-cream-2 text-muted"}`}>{a.source === "ai" ? "AI" : "demo"}</span>
                <span className="text-muted">{a.created_at.slice(0, 16)}</span>
              </div>
              {a.question && <p className="mt-2 text-sm italic text-muted">“{a.question}”</p>}
              <div className="mt-2"><Markdown text={a.content} /></div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
