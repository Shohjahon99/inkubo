import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { all, get } from "@/lib/db";
import { LEVELS, LEVEL_ORDER, STAFF_ROLES, type Level } from "@/lib/constants";
import { decideApplication } from "@/app/actions/residency";
import { SubmitButton } from "@/components/FormBits";
import { getIncubator } from "@/lib/access";

export default async function ApplicationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(STAFF_ROLES);
  const app = get<{ id: number; name: string; phone: string; region: string; kind: string; answers: string; test_score: number; ai_score: number; ai_level: Level; ai_summary: string; status: string }>(
    `SELECT a.*, u.name, u.phone, u.region FROM applications a JOIN users u ON u.id = a.user_id WHERE a.id = ?`,
    Number(id),
  );
  if (!app) notFound();
  const inc = getIncubator(user.incubator_id);
  if (user.role !== "admin" && inc && inc.region !== app.region) notFound();
  const answers = JSON.parse(app.answers) as Record<string, string>;
  const curators = all<{ id: number; name: string }>(
    user.role === "admin"
      ? "SELECT id, name FROM users WHERE role IN ('curator','incubator','admin') ORDER BY name"
      : "SELECT id, name FROM users WHERE role IN ('curator','incubator') AND (incubator_id = ? OR id = ?) ORDER BY name",
    ...(user.role === "admin" ? [] : [user.incubator_id ?? -1, user.id]),
  );

  return (
    <div className="container-page grid gap-6 py-10 lg:grid-cols-[1fr_360px]">
      <div className="space-y-6">
        <Link href="/kurator" className="text-sm text-muted hover:underline">← Kurator paneli</Link>
        <div>
          <p className="eyebrow">Ariza #{app.id}</p>
          <h1 className="h1 mt-1">{app.name}</h1>
          <p className="text-sm text-muted">{app.region} · +{app.phone}</p>
        </div>
        <div className="card space-y-4">
          {Object.entries(answers).filter(([, v]) => v).map(([k, v]) => (
            <div key={k}>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">{k}</p>
              <p className="whitespace-pre-wrap text-sm leading-relaxed">{v}</p>
            </div>
          ))}
        </div>
      </div>

      <aside className="space-y-4">
        <div className="card">
          <p className="eyebrow">AI dastlabki baholash</p>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-cream-2 p-2"><p className="font-display text-2xl font-semibold">{app.ai_score}</p><p className="text-xs text-muted">ball</p></div>
            <div className="rounded-xl bg-cream-2 p-2"><p className="font-display text-2xl font-semibold">{app.test_score}</p><p className="text-xs text-muted">test</p></div>
            <div className="rounded-xl bg-cream-2 p-2"><p className="font-display text-2xl font-semibold">{app.ai_level}</p><p className="text-xs text-muted">daraja</p></div>
          </div>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{app.ai_summary}</p>
        </div>

        {app.status === "pending" ? (
          <form action={decideApplication.bind(null, app.id)} className="card space-y-3">
            <p className="font-semibold">Komissiya qarori</p>
            <div>
              <label className="label" htmlFor="level">Daraja</label>
              <select id="level" name="level" defaultValue={app.ai_level} className="input">
                {LEVEL_ORDER.map((l) => <option key={l} value={l}>{l} · {LEVELS[l].name}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="curator_id">Kurator</label>
              <select id="curator_id" name="curator_id" defaultValue={user.id} className="input">
                {curators.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="note">Izoh (arizachiga ko‘rinadi)</label>
              <textarea id="note" name="note" rows={3} className="input" />
            </div>
            <input type="hidden" name="decision" value="approve" />
            <SubmitButton className="btn btn-primary w-full">Qabul qilish</SubmitButton>
          </form>
        ) : (
          <p className="card text-sm">Qaror qabul qilingan: <b>{app.status === "approved" ? "qabul qilindi" : "rad etildi"}</b></p>
        )}
        {app.status === "pending" && (
          <form action={decideApplication.bind(null, app.id)} className="card space-y-3">
            <input type="hidden" name="decision" value="reject" />
            <label className="label" htmlFor="reject-note">Rad etish sababi va tavsiya</label>
            <textarea id="reject-note" name="note" rows={2} className="input" required />
            <SubmitButton className="btn btn-ghost w-full text-danger">Rad etish</SubmitButton>
          </form>
        )}
      </aside>
    </div>
  );
}
