import "server-only";
import { get } from "./db";
import type { User } from "./auth";
import type { Level } from "./constants";

/** Foydalanuvchining amaldagi darajasi: rezident bo'lsa – uning darajasi, xodim – L3 (cheklovsiz), aks holda – null. */
export function isStaff(user: User) {
  return user.role === "curator" || user.role === "incubator" || user.role === "admin";
}

/**
 * Xodim rezident bilan ishlay oladimi: admin – hammasi; inkubator rahbari – o'z inkubatori rezidentlari;
 * kurator – o'ziga biriktirilganlar.
 */
export function canManageResident(user: User, residentId: number): boolean {
  if (user.role === "admin") return true;
  const r = get<{ curator_id: number | null; incubator_id: number | null }>(
    "SELECT curator_id, incubator_id FROM residency WHERE user_id = ?",
    residentId,
  );
  if (!r) return false;
  if (user.role === "incubator") return user.incubator_id !== null && r.incubator_id === user.incubator_id;
  if (user.role === "curator") return r.curator_id === user.id;
  return false;
}

export type Incubator = { id: number; name: string; region: string; brand_color: string; tagline: string; plan_quota: number };

export function getIncubator(id: number | null | undefined) {
  return id ? get<Incubator>("SELECT * FROM incubators WHERE id = ?", id) : undefined;
}

/** Inkubatorning shu oydagi AI biznes-reja kvotasi. */
export function planQuotaUsage(incubatorId: number) {
  const inc = getIncubator(incubatorId);
  const used = get<{ n: number }>(
    "SELECT COUNT(*) AS n FROM plan_orders WHERE incubator_id = ? AND created_at >= date('now', 'start of month')",
    incubatorId,
  )!.n;
  return { used, quota: inc?.plan_quota ?? 0 };
}

export function effectiveLevel(user: User): Level | null {
  if (isStaff(user)) return "L3";
  const r = get<{ level: Level }>("SELECT level FROM residency WHERE user_id = ?", user.id);
  return r?.level ?? null;
}

/** TZ 7.3: hududiy AI so'rovlari oyiga – tinglovchi 1, L1–L2 10, L3 cheksiz. */
export function regionAdviceQuota(level: Level | null): number {
  if (!level) return 1;
  if (level === "L3") return Infinity;
  if (level === "L0") return 1;
  return 10;
}

/** TZ 9.3: marketplace – L1: 1 ta marketplace va 50 mahsulot; L2: barchasi va 500; L3: cheklovsiz. */
export function marketplaceLimits(level: Level | null): { marketplaces: number; products: number } | null {
  if (!level || level === "L0") return null;
  if (level === "L1") return { marketplaces: 1, products: 50 };
  if (level === "L2") return { marketplaces: 4, products: 500 };
  return { marketplaces: 4, products: Infinity };
}

/** TZ 13.3: kuzatiladigan raqobatchilar – L1: 3, L2: 10, L3: 30. */
export function competitorLimit(level: Level | null): number {
  if (!level || level === "L0") return 0;
  return level === "L1" ? 3 : level === "L2" ? 10 : 30;
}

export const PLAN_PRICE = 149_000;
