import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getIncubator, planQuotaUsage } from "@/lib/access";
import { incubatorCurators, incubatorResidents, incubatorStats } from "@/lib/incubator";
import { LEVELS, LEVEL_ORDER, formatSum } from "@/lib/constants";
import { PLAN_TEMPLATES } from "@/lib/modules-config";
import { addCurator, planForResident, removeCurator, updateBranding } from "@/app/actions/incubator";
import { ActionForm } from "@/components/ActionForm";
import { SubmitButton } from "@/components/FormBits";
import { HealthBadge } from "@/components/Health";

export const metadata: Metadata = { title: "Inkubator kabineti" };

export default async function IncubatorPage() {
  const user = await requireUser(["incubator"]);
  const inc = getIncubator(user.incubator_id);
  if (!inc) redirect("/kabinet");

  const residents = incubatorResidents(inc.id);
  const curators = incubatorCurators(inc.id);
  const stats = incubatorStats(inc.id, inc.region);
  const quota = planQuotaUsage(inc.id);
  const attention = residents.filter((r) => r.health.color !== "green");
  const byLevel = LEVEL_ORDER.map((l) => ({ l, n: residents.filter((r) => r.level === l).length }));
  const avgReadiness = residents.length ? Math.round(residents.reduce((s, r) => s + r.readiness, 0) / residents.length) : 0;

  return (
    <div className="container-page space-y-8 py-10">
      <section className="card overflow-hidden !p-0">
        <div className="h-2" style={{ background: inc.brand_color }} />
        <div className="flex flex-wrap items-end justify-between gap-4 p-6">
          <div>
            <p className="eyebrow">Hamkor inkubator kabineti · {inc.region}</p>
            <h1 className="h1 mt-2">{inc.name}</h1>
            {inc.tagline && <p className="mt-1 text-muted">{inc.tagline}</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            <a href="/api/inkubator/hisobot" className="btn btn-ghost">Hisobot (CSV)</a>
            <Link href="/kurator" className="btn btn-primary">Arizalar va rezidentlar</Link>
          </div>
        </div>
      </section>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Tile label="Rezidentlar" value={residents.length} sub={`o‘rtacha tayyorlik bali ${avgReadiness}`} />
        <Tile label="E’tibor talab qiladi" value={attention.length} warn={attention.length > 0} sub="check-in yo‘q yoki daromad tushgan" />
        <Tile label="Kutilayotgan arizalar" value={stats.pendingApps} href="/kurator" sub={`${inc.region} bo‘yicha`} />
        <Tile label="Yangi YTT/MChJ (7 kun)" value={stats.newLeads7d} href="/lidlar" sub={`ishda: ${stats.leadsInWork} · rezident bo‘ldi: ${stats.leadsConverted}`} />
        <Tile label="AI biznes-reja kvotasi" value={`${quota.used}/${quota.quota}`} sub="shu oy" warn={quota.used >= quota.quota} />
        <Tile label="Rezidentlar daromadi (30 kun)" value={formatSum(stats.revenue30d)} sub="check-in ma’lumotlari bo‘yicha" />
        <Tile label="Moliyalash jarayonida" value={stats.fundingOpen} href="/moliyalash" sub="fond va bank arizalari" />
        <Tile label="Hududdagi sertifikatlar" value={stats.certificates} sub="kursni tugatganlar" />
      </div>

      <section className="card">
        <h2 className="h2">Darajalar bo‘yicha taqsimot</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-4">
          {byLevel.map(({ l, n }) => (
            <div key={l} className="rounded-xl bg-cream p-4">
              <p className="font-display text-3xl font-semibold">{n}</p>
              <p className="text-sm text-muted">{l} · {LEVELS[l].name}</p>
              <p className="mt-1 text-xs text-muted">Kurator nisbati {LEVELS[l].ratio}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="h2">Rezidentlar</h2>
        {residents.length === 0 ? (
          <p className="card mt-4 text-sm text-muted">Hali rezident yo‘q. Arizalarni kurator panelida qabul qiling.</p>
        ) : (
          <div className="card mt-4 overflow-x-auto !p-0">
            <table className="w-full text-sm">
              <thead className="bg-cream-2 text-left text-xs text-muted">
                <tr><th className="p-3">Rezident</th><th>Daraja</th><th>Kurator</th><th>Holat</th><th>Tayyorlik</th><th>Oxirgi daromad</th></tr>
              </thead>
              <tbody>
                {residents.map((r) => (
                  <tr key={r.user_id} className="border-t border-line">
                    <td className="p-3"><Link href={`/kurator/rezident/${r.user_id}`} className="font-semibold underline">{r.name}</Link><p className="text-xs text-muted">{r.sector || "—"}</p></td>
                    <td>{r.level}</td>
                    <td>{r.curator_name ?? "—"}</td>
                    <td><HealthBadge health={r.health} /></td>
                    <td>{r.readiness}/100</td>
                    <td>{r.checkins ? formatSum(r.lastRevenue) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="card">
          <h2 className="h2">Kuratorlar</h2>
          <ul className="mt-4 divide-y divide-line">
            {curators.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span>
                  <b>{c.name}</b> {c.role === "incubator" && <span className="badge ml-1 bg-cream-2 text-muted">rahbar</span>}
                  <span className="block text-xs text-muted">+{c.phone} · {c.residents} ta rezident</span>
                </span>
                {c.role === "curator" && (
                  c.residents === 0 ? (
                    <form action={removeCurator.bind(null, c.id)}><SubmitButton className="btn btn-ghost !py-1 text-xs text-danger">Chiqarish</SubmitButton></form>
                  ) : (
                    <span className="text-xs text-muted">avval rezidentlarni o‘tkazing</span>
                  )
                )}
              </li>
            ))}
          </ul>
          <ActionForm action={addCurator} submit="Kurator qo‘shish" className="mt-4 flex flex-wrap items-start gap-2">
            <input name="phone" className="input !w-56" placeholder="+998 90 123 45 67" inputMode="tel" required aria-label="Kurator telefoni" />
          </ActionForm>
          <p className="mt-2 text-xs text-muted">Kurator avval platformada ro‘yxatdan o‘tgan bo‘lishi kerak.</p>
        </div>

        <div className="card">
          <h2 className="h2">Rezident uchun AI biznes-reja</h2>
          <p className="mt-1 text-sm text-muted">Rezidentning Biznes profili asosida tayyorlanadi va uning hujjatlariga qo‘shiladi. Kvota: {quota.used}/{quota.quota}.</p>
          {residents.length === 0 ? (
            <p className="mt-4 text-sm text-muted">Rezident yo‘q.</p>
          ) : (
            <ActionForm action={planForResident} submit="Biznes-reja tayyorlash" pending="AI yozmoqda…" className="mt-4 space-y-3">
              <select name="resident_id" className="input" aria-label="Rezident">
                {residents.map((r) => <option key={r.user_id} value={r.user_id}>{r.name} ({r.level})</option>)}
              </select>
              <select name="template" className="input" aria-label="Shablon">
                {PLAN_TEMPLATES.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </ActionForm>
          )}
        </div>
      </section>

      <section className="card">
        <h2 className="h2">Brending (oq yorliq)</h2>
        <p className="mt-1 text-sm text-muted">Nom va rang rezidentlaringiz kabinetida ko‘rinadi.</p>
        <ActionForm action={updateBranding} submit="Saqlash" className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_160px_auto] sm:items-end">
          <div><label className="label" htmlFor="name">Nomi</label><input id="name" name="name" defaultValue={inc.name} className="input" required /></div>
          <div><label className="label" htmlFor="tagline">Shior</label><input id="tagline" name="tagline" defaultValue={inc.tagline} className="input" /></div>
          <div><label className="label" htmlFor="brand_color">Rang</label><input id="brand_color" name="brand_color" type="color" defaultValue={inc.brand_color} className="input h-11 !p-1" /></div>
        </ActionForm>
      </section>
    </div>
  );
}

function Tile({ label, value, sub, href, warn }: { label: string; value: number | string; sub?: string; href?: string; warn?: boolean }) {
  const body = (
    <div className={`card h-full !p-4 ${warn ? "border-amber bg-amber/10" : ""} ${href ? "hover:border-navy-3" : ""}`}>
      <p className="font-display text-2xl font-semibold">{value}</p>
      <p className="text-sm font-semibold">{label}</p>
      {sub && <p className="mt-0.5 text-xs text-muted">{sub}</p>}
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}
