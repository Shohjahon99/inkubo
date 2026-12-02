import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { all, get } from "@/lib/db";
import { getCheckins, getMessages, getProfile, getResidency, getUserDocuments, residentHealth } from "@/lib/data";
import { LEVELS, LEVEL_ORDER, PROFILE_FIELDS, STAFF_ROLES, formatSum } from "@/lib/constants";
import { canManageResident } from "@/lib/access";
import { updateResidency } from "@/app/actions/residency";
import { Chat } from "@/components/Chat";
import { HealthBadge } from "@/components/Health";
import { SubmitButton } from "@/components/FormBits";

export default async function ResidentDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const staff = await requireUser(STAFF_ROLES);
  const residentId = Number(id);
  const residency = getResidency(residentId);
  if (!residency || !canManageResident(staff, residentId)) notFound();
  const resident = get<{ name: string; phone: string; region: string }>("SELECT name, phone, region FROM users WHERE id = ?", residentId)!;
  const checkins = getCheckins(residentId);
  const profile = getProfile(residentId);
  const docs = getUserDocuments(residentId);
  const curators =
    staff.role === "admin"
      ? all<{ id: number; name: string }>("SELECT id, name FROM users WHERE role IN ('curator','incubator','admin') ORDER BY name")
      : staff.role === "incubator"
        ? all<{ id: number; name: string }>("SELECT id, name FROM users WHERE role IN ('curator','incubator') AND incubator_id = ? ORDER BY name", staff.incubator_id ?? -1)
        : [];

  return (
    <div className="container-page space-y-6 py-10">
      <Link href="/kurator" className="text-sm text-muted hover:underline">← Kurator paneli</Link>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Rezident · {residency.level} {LEVELS[residency.level].name}</p>
          <h1 className="h1 mt-1">{resident.name}</h1>
          <p className="text-sm text-muted">{resident.region} · {residency.sector} · +{resident.phone}</p>
        </div>
        <HealthBadge health={residentHealth(checkins)} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <section className="card">
            <h2 className="h2">Check-in tarixi</h2>
            {checkins.length === 0 ? (
              <p className="mt-3 text-sm text-muted">Hali check-in yo‘q.</p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-left text-xs text-muted"><tr><th className="py-2">Sana</th><th>Daromad</th><th>Mijoz</th><th>Xarajat</th><th>Muammo</th></tr></thead>
                  <tbody>
                    {checkins.map((c) => (
                      <tr key={c.id} className="border-t border-line align-top">
                        <td className="py-2">{c.created_at.slice(0, 10)}</td>
                        <td>{formatSum(c.revenue)}</td>
                        <td>{c.customers}</td>
                        <td>{formatSum(c.expenses)}</td>
                        <td className="max-w-xs text-muted">{c.problem}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="card">
            <h2 className="h2">Biznes profili</h2>
            {Object.keys(profile).length === 0 ? (
              <p className="mt-3 text-sm text-muted">Profil kurs vazifalari orqali to‘ldiriladi.</p>
            ) : (
              <dl className="mt-3 space-y-3">
                {Object.entries(PROFILE_FIELDS).filter(([k]) => profile[k]).map(([k, label]) => (
                  <div key={k}>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</dt>
                    <dd className="whitespace-pre-wrap text-sm leading-relaxed">{profile[k]}</dd>
                  </div>
                ))}
              </dl>
            )}
          </section>

          {docs.length > 0 && (
            <section className="card">
              <h2 className="h2">Hujjatlar</h2>
              <ul className="mt-3 divide-y divide-line">
                {docs.map((d) => (
                  <li key={d.id} className="flex items-center justify-between py-2 text-sm">
                    <span>{d.title} {d.reviewed_by ? <span className="badge ml-2 bg-amber/20 text-amber-deep">tekshirilgan</span> : null}</span>
                    <Link href={`/hujjatlar/${d.id}`} className="font-semibold underline">Ochish</Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="space-y-6">
          <form action={updateResidency.bind(null, residentId)} className="card space-y-3">
            <p className="font-semibold">Daraja va kurator</p>
            <select name="level" defaultValue={residency.level} className="input" aria-label="Daraja">
              {LEVEL_ORDER.map((l) => <option key={l} value={l}>{l} · {LEVELS[l].name}</option>)}
            </select>
            {curators.length > 0 && (
              <select name="curator_id" defaultValue={residency.curator_id ?? ""} className="input" aria-label="Kurator">
                {curators.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            )}
            <SubmitButton className="btn btn-primary w-full">Saqlash</SubmitButton>
          </form>
          <section className="card">
            <h2 className="h2">Chat</h2>
            <div className="mt-3"><Chat residentId={residentId} meId={staff.id} messages={getMessages(residentId)} /></div>
          </section>
        </aside>
      </div>
    </div>
  );
}
