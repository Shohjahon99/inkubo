import { getCurrentUser } from "@/lib/auth";
import { getIncubator } from "@/lib/access";
import { incubatorResidents } from "@/lib/incubator";

/** Inkubator rezidentlari bo'yicha CSV hisobot (Excel'da ochiladi). */
export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "incubator") return new Response("Ruxsat yo‘q", { status: 403 });
  const inc = getIncubator(user.incubator_id);
  if (!inc) return new Response("Inkubator topilmadi", { status: 404 });

  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const header = ["Rezident", "Telefon", "Daraja", "Soha", "Kurator", "Holat", "Tayyorlik bali", "Check-inlar", "Oxirgi haftalik daromad (so‘m)", "Rezidentlik boshlangan"];
  const rows = incubatorResidents(inc.id).map((r) =>
    [r.name, `+${r.phone}`, r.level, r.sector, r.curator_name ?? "", r.health.label, r.readiness, r.checkins, r.lastRevenue, r.started_at.slice(0, 10)].map(esc).join(";"),
  );
  // BOM – Excel o'zbekcha harflarni to'g'ri ko'rsatishi uchun.
  const csv = "﻿" + [header.map(esc).join(";"), ...rows].join("\r\n");
  const date = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="inkubo-hisobot-${date}.csv"`,
    },
  });
}
