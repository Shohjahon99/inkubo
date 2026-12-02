import "server-only";
import { all, get } from "./db";
import { getCheckins, residentHealth, type Health } from "./data";
import { readinessScore } from "./modules";
import type { Level } from "./constants";

export type IncResident = {
  user_id: number;
  name: string;
  phone: string;
  level: Level;
  sector: string;
  curator_id: number | null;
  curator_name: string | null;
  started_at: string;
  health: Health;
  readiness: number;
  lastRevenue: number;
  checkins: number;
};

export function incubatorResidents(incubatorId: number): IncResident[] {
  return all<Omit<IncResident, "health" | "readiness" | "lastRevenue" | "checkins">>(
    `SELECT r.user_id, u.name, u.phone, r.level, r.sector, r.curator_id, c.name AS curator_name, r.started_at
     FROM residency r JOIN users u ON u.id = r.user_id LEFT JOIN users c ON c.id = r.curator_id
     WHERE r.incubator_id = ? ORDER BY u.name`,
    incubatorId,
  ).map((r) => {
    const ch = getCheckins(r.user_id);
    return { ...r, health: residentHealth(ch), readiness: readinessScore(r.user_id).total, lastRevenue: ch[0]?.revenue ?? 0, checkins: ch.length };
  });
}

export function incubatorCurators(incubatorId: number) {
  return all<{ id: number; name: string; phone: string; role: string; residents: number }>(
    `SELECT u.id, u.name, u.phone, u.role, (SELECT COUNT(*) FROM residency r WHERE r.curator_id = u.id) AS residents
     FROM users u WHERE u.incubator_id = ? AND u.role IN ('curator','incubator') ORDER BY u.role DESC, u.name`,
    incubatorId,
  );
}

export function incubatorStats(incubatorId: number, region: string) {
  const n = (sql: string, ...args: (string | number)[]) => get<{ n: number }>(sql, ...args)!.n;
  return {
    pendingApps: n("SELECT COUNT(*) AS n FROM applications a JOIN users u ON u.id = a.user_id WHERE a.status = 'pending' AND u.region = ?", region),
    newLeads7d: n("SELECT COUNT(*) AS n FROM leads WHERE region = ? AND registered_at >= datetime('now', '-7 days')", region),
    leadsInWork: n("SELECT COUNT(*) AS n FROM leads WHERE region = ? AND status IN ('contacted','interested')", region),
    leadsConverted: n("SELECT COUNT(*) AS n FROM leads WHERE region = ? AND status = 'resident'", region),
    fundingOpen: n(
      "SELECT COUNT(*) AS n FROM funding_requests f JOIN residency r ON r.user_id = f.user_id WHERE r.incubator_id = ? AND f.status NOT IN ('funded','declined')",
      incubatorId,
    ),
    revenue30d: get<{ s: number | null }>(
      "SELECT SUM(c.revenue) AS s FROM checkins c JOIN residency r ON r.user_id = c.user_id WHERE r.incubator_id = ? AND c.created_at >= datetime('now', '-30 days')",
      incubatorId,
    )!.s ?? 0,
    certificates: n(
      "SELECT COUNT(*) AS n FROM certificates c JOIN users u ON u.id = c.user_id WHERE u.region = ?",
      region,
    ),
  };
}
