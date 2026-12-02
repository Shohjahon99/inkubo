import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { getCheckins, residentHealth } from "@/lib/data";
import { LEVELS, STAFF_ROLES, type Level } from "@/lib/constants";
import { getIncubator } from "@/lib/access";
import { HealthBadge } from "@/components/Health";

export const metadata: Metadata = { title: "Kurator paneli" };

const KIND: Record<string, string> = { idea: "G‘oya", business: "Biznes", startup: "Startap" };

export default async function CuratorPage() {
  const user = await requireUser(STAFF_ROLES);
  const inc = getIncubator(user.incubator_id);
  // Admin hammasini ko'radi; inkubator xodimlari – o'z hududi arizalarini.
  const regionScope = user.role !== "admin" && inc ? inc.region : null;
  const pending = all<{ id: number; name: string; region: string; kind: string; ai_score: number; ai_level: Level; test_score: number; created_at: string }>(
    `SELECT a.id, u.name, u.region, a.kind, a.ai_score, a.ai_level, a.test_score, a.created_at
     FROM applications a JOIN users u ON u.id = a.user_id WHERE a.status = 'pending' ${regionScope ? "AND u.region = ?" : ""} ORDER BY a.id`,
    ...(regionScope ? [regionScope] : []),
  );
  const scope =
    user.role === "admin"
      ? { sql: "", args: [] as number[] }
      : user.role === "incubator"
        ? { sql: "WHERE r.incubator_id = ?", args: [user.incubator_id ?? -1] }
        : { sql: "WHERE r.curator_id = ?", args: [user.id] };
  const residents = all<{ user_id: number; name: string; region: string; level: Level; sector: string; curator_name: string | null }>(
    `SELECT r.user_id, u.name, u.region, r.level, r.sector, c.name AS curator_name
     FROM residency r JOIN users u ON u.id = r.user_id LEFT JOIN users c ON c.id = r.curator_id
     ${scope.sql} ORDER BY u.name`,
    ...scope.args,
  ).map((r) => ({ ...r, health: residentHealth(getCheckins(r.user_id)) }));
  const attention = residents.filter((r) => r.health.color !== "green").length;

  return (
    <div className="container-page space-y-8 py-10">
      <div>
        <p className="eyebrow">Kurator paneli</p>
        <h1 className="h1 mt-2">Assalomu alaykum, {user.name}</h1>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Ko‘rib chiqilmagan arizalar" value={pending.length} />
        <Stat label={user.role === "admin" ? "Barcha rezidentlar" : user.role === "incubator" ? "Inkubator rezidentlari" : "Mening rezidentlarim"} value={residents.length} />
        <Stat label="E’tibor talab qiladi" value={attention} accent={attention > 0} />
      </div>

      <section>
        <h2 className="h2">Rezidentlikka arizalar</h2>
        {pending.length === 0 ? (
          <p className="card mt-4 text-sm text-muted">Yangi ariza yo‘q.</p>
        ) : (
          <div className="card mt-4 overflow-x-auto !p-0">
            <table className="w-full text-sm">
              <thead className="bg-cream-2 text-left text-xs text-muted">
                <tr><th className="p-3">Arizachi</th><th>Turi</th><th>Test</th><th>AI ball</th><th>Taklif daraja</th><th></th></tr>
              </thead>
              <tbody>
                {pending.map((a) => (
                  <tr key={a.id} className="border-t border-line">
                    <td className="p-3"><p className="font-semibold">{a.name}</p><p className="text-xs text-muted">{a.region} · {a.created_at.slice(0, 10)}</p></td>
                    <td>{KIND[a.kind]}</td>
                    <td>{a.test_score}</td>
                    <td className="font-semibold">{a.ai_score}</td>
                    <td>{a.ai_level} · {LEVELS[a.ai_level].name}</td>
                    <td className="pr-3 text-right"><Link href={`/kurator/ariza/${a.id}`} className="btn btn-primary !py-1.5">Ko‘rish</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section>
        <h2 className="h2">Rezidentlar</h2>
        {residents.length === 0 ? (
          <p className="card mt-4 text-sm text-muted">Hozircha rezident yo‘q.</p>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {residents.map((r) => (
              <Link key={r.user_id} href={`/kurator/rezident/${r.user_id}`} className="card block hover:border-navy-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="badge bg-navy text-cream">{r.level}</span>
                  <HealthBadge health={r.health} />
                </div>
                <p className="mt-3 font-semibold">{r.name}</p>
                <p className="text-xs text-muted">{r.region} · {r.sector || "soha yo‘q"}{user.role !== "curator" ? ` · kurator: ${r.curator_name ?? "—"}` : ""}</p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: number; accent?: boolean }) {
  return (
    <div className={`card ${accent ? "border-amber bg-amber/10" : ""}`}>
      <p className="font-display text-3xl font-semibold">{value}</p>
      <p className="text-sm text-muted">{label}</p>
    </div>
  );
}
