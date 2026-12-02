import "server-only";
import { all, get } from "./db";
import { PROFILE_FIELDS, type Level } from "./constants";
import { getProfile } from "./data";

export * from "./modules-config";

export type Readiness = { total: number; parts: { label: string; score: number; max: number; hint: string }[] };

/** TZ 11.1: investitsiyaga tayyorlik bali (0–100) – profil, ta'lim, hujjatlar, traction va daraja asosida. */
export function readinessScore(userId: number): Readiness {
  const profile = getProfile(userId);
  const filled = Object.keys(PROFILE_FIELDS).filter((k) => (profile[k] ?? "").length >= 40).length;
  const cert = get<{ n: number }>("SELECT COUNT(*) AS n FROM certificates WHERE user_id = ?", userId)!.n;
  const docs = get<{ n: number; r: number }>("SELECT COUNT(*) AS n, COALESCE(SUM(reviewed_by IS NOT NULL), 0) AS r FROM documents WHERE user_id = ?", userId)!;
  const checkins = all<{ revenue: number }>("SELECT revenue FROM checkins WHERE user_id = ? ORDER BY id", userId);
  const level = get<{ level: Level }>("SELECT level FROM residency WHERE user_id = ?", userId)?.level;

  const last = checkins.at(-1)?.revenue ?? 0;
  const first = checkins[0]?.revenue ?? 0;
  const parts = [
    { label: "Biznes profili", score: filled * 3, max: 24, hint: "Kurs vazifalarini batafsil to‘ldiring" },
    { label: "Ta’lim (sertifikat)", score: cert > 0 ? 10 : 0, max: 10, hint: "Asosiy kursni yakunlang" },
    { label: "Hujjatlar paketi", score: Math.min(docs.n, 6) * 2 + (docs.r > 0 ? 6 : 0), max: 18, hint: "Hujjatlarni yarating va kuratorga tekshirtiring" },
    {
      label: "Traction (check-in)",
      score: (checkins.length >= 4 ? 10 : checkins.length * 2) + (last > 0 ? 8 : 0) + (checkins.length >= 2 && last > first ? 10 : 0),
      max: 28,
      hint: "Har hafta check-in yuboring va daromad o‘sishini ko‘rsating",
    },
    { label: "Rezidentlik darajasi", score: level === "L3" ? 20 : level === "L2" ? 10 : level === "L1" ? 5 : 0, max: 20, hint: "Darajani oshiring" },
  ];
  return { total: parts.reduce((s, p) => s + p.score, 0), parts };
}
