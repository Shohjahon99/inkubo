import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { get } from "@/lib/db";
import { getCheckins, getMessages, getResidency, residentHealth } from "@/lib/data";
import { LEVELS, LEVEL_ORDER, formatSum } from "@/lib/constants";
import { CheckinForm } from "@/components/ResidentWidgets";
import { Chat } from "@/components/Chat";
import { HealthBadge } from "@/components/Health";

export const metadata: Metadata = { title: "Rezident kabineti" };

export default async function ResidentPage() {
  const user = await requireUser(["resident"]);
  const residency = getResidency(user.id);
  if (!residency) redirect("/rezidentlik");
  const curator = residency.curator_id ? get<{ name: string }>("SELECT name FROM users WHERE id = ?", residency.curator_id) : undefined;
  const incubator = get<{ name: string; tagline: string; brand_color: string; region: string }>(
    "SELECT i.name, i.tagline, i.brand_color, i.region FROM incubators i JOIN residency r ON r.incubator_id = i.id WHERE r.user_id = ?",
    user.id,
  );
  const checkins = getCheckins(user.id);
  const health = residentHealth(checkins);
  const messages = getMessages(user.id);
  const lvl = LEVELS[residency.level];
  const next = LEVEL_ORDER[LEVEL_ORDER.indexOf(residency.level) + 1];

  return (
    <div className="container-page space-y-6 py-10">
      {incubator && (
        <div className="card flex items-center gap-4 !py-4" style={{ borderLeft: `6px solid ${incubator.brand_color}` }}>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">Sizning inkubatoringiz · {incubator.region}</p>
            <p className="font-display text-lg font-semibold">{incubator.name}</p>
            {incubator.tagline && <p className="text-sm text-muted">{incubator.tagline}</p>}
          </div>
        </div>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Rezident kabineti</p>
          <h1 className="h1 mt-2">{user.name}</h1>
        </div>
        <HealthBadge health={health} />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="card bg-navy text-cream">
          <p className="eyebrow !text-amber">Daraja</p>
          <p className="mt-2 font-display text-4xl font-semibold">{residency.level}</p>
          <p className="text-[#BCC6D8]">{lvl.name} · {residency.sector || "soha ko‘rsatilmagan"}</p>
          <p className="mt-4 text-sm text-[#BCC6D8]">{lvl.perks}</p>
        </div>
        <div className="card">
          <p className="eyebrow">Kurator</p>
          <p className="mt-2 font-display text-xl font-semibold">{curator?.name ?? "Biriktirilmoqda"}</p>
          <p className="mt-1 text-sm text-muted">Savolga javob muddati: 24 soat{residency.level === "L3" ? " (L3 uchun 4 soat)" : ""}.</p>
        </div>
        <div className="card">
          <p className="eyebrow">Keyingi daraja</p>
          {next ? (
            <>
              <p className="mt-2 font-display text-xl font-semibold">{next} · {LEVELS[next].name}</p>
              <p className="mt-1 text-sm text-muted">Mezon: {LEVELS[next].criteria}. KPI bajarilganda kurator darajani oshiradi.</p>
            </>
          ) : (
            <p className="mt-2 text-sm text-muted">Siz eng yuqori darajadasiz. Investorlarga taqdimot moduli keyingi bosqichda ochiladi.</p>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card">
          <h2 className="h2">Haftalik check-in</h2>
          <p className="mb-4 mt-1 text-sm text-muted">2 daqiqa: kurator o‘sishingizni shu raqamlar orqali kuzatadi.</p>
          <CheckinForm />
          {checkins.length > 0 && (
            <div className="mt-6 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs text-muted">
                  <tr><th className="py-2">Sana</th><th>Daromad</th><th>Mijoz</th><th>Xarajat</th></tr>
                </thead>
                <tbody>
                  {checkins.map((c) => (
                    <tr key={c.id} className="border-t border-line">
                      <td className="py-2">{c.created_at.slice(0, 10)}</td>
                      <td>{formatSum(c.revenue)}</td>
                      <td>{c.customers}</td>
                      <td>{formatSum(c.expenses)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card">
          <h2 className="h2">Kurator bilan chat</h2>
          <div className="mt-4">
            <Chat residentId={user.id} meId={user.id} messages={messages} />
          </div>
        </section>
      </div>

      <div className="card flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm">Sizga mos grant, imtiyoz va tanlovlar ro‘yxati yangilanib turadi.</p>
        <Link href="/imkoniyatlar" className="btn btn-accent">Imkoniyatlar radari</Link>
      </div>
    </div>
  );
}
