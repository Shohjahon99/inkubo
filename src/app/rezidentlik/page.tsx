import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { get } from "@/lib/db";
import { QUIZ_PUBLIC } from "@/lib/quiz";
import { LEVELS, LEVEL_ORDER, type Level } from "@/lib/constants";
import { ApplicationForm } from "@/components/ApplicationForm";

export const metadata: Metadata = { title: "Rezidentlikka ariza" };

const STATUS: Record<string, { label: string; cls: string }> = {
  pending: { label: "Ko‘rib chiqilmoqda", cls: "bg-amber/20 text-amber-deep" },
  approved: { label: "Qabul qilindi", cls: "bg-teal/10 text-teal" },
  rejected: { label: "Rad etildi", cls: "bg-danger/10 text-danger" },
};

export default async function ResidencyPage() {
  const user = await getCurrentUser();
  if (user?.role === "resident") redirect("/rezident");

  const app = user
    ? get<{ status: string; ai_level: Level; ai_score: number; test_score: number; decision_note: string; created_at: string }>(
        "SELECT status, ai_level, ai_score, test_score, decision_note, created_at FROM applications WHERE user_id = ? ORDER BY id DESC LIMIT 1",
        user.id,
      )
    : undefined;

  return (
    <div className="container-page max-w-4xl py-10">
      <p className="eyebrow">Modul 2 · Rezidentlik</p>
      <h1 className="h1 mt-2">Rezidentlikka ariza</h1>
      <p className="mt-3 text-muted">
        Bizda o‘qiganlar ham, tajribali tadbirkor va startaplar ham qabul qilinadi. Diagnostikadan so‘ng darajangiz aniqlanadi va shaxsiy kurator biriktiriladi.
      </p>

      <div className="mt-6 grid gap-3 sm:grid-cols-4">
        {LEVEL_ORDER.map((l) => (
          <div key={l} className="rounded-xl border border-line bg-paper p-3 text-sm">
            <p className="font-display font-semibold">{l} · {LEVELS[l].name}</p>
            <p className="text-xs text-muted">{LEVELS[l].criteria}</p>
          </div>
        ))}
      </div>

      <div className="mt-8">
        {!user ? (
          <div className="card">
            <p>Ariza topshirish uchun avval hisob yarating.</p>
            <div className="mt-4 flex gap-2">
              <Link href="/royxat" className="btn btn-primary">Ro‘yxatdan o‘tish</Link>
              <Link href="/kirish" className="btn btn-ghost">Kirish</Link>
            </div>
          </div>
        ) : user.role !== "student" ? (
          <div className="card text-muted">Xodim hisobi rezidentlikka ariza topshira olmaydi.</div>
        ) : app && app.status !== "rejected" ? (
          <div className="card space-y-3">
            <div className="flex items-center gap-3">
              <span className={`badge ${STATUS[app.status].cls}`}>{STATUS[app.status].label}</span>
              <span className="text-sm text-muted">{app.created_at.slice(0, 10)}</span>
            </div>
            <p>
              Test natijasi: <b>{app.test_score}/100</b> · Dastlabki taklif etilgan daraja: <b>{app.ai_level} — {LEVELS[app.ai_level].name}</b>
            </p>
            <p className="text-sm text-muted">Komissiya qaror qabul qilgach, sizga kurator biriktiriladi va rezident kabineti ochiladi.</p>
          </div>
        ) : (
          <>
            {app?.status === "rejected" && (
              <div className="card mb-6 border-danger/40">
                <p className="font-semibold text-danger">Oldingi arizangiz rad etilgan.</p>
                {app.decision_note && <p className="mt-1 text-sm">Izoh: {app.decision_note}</p>}
                <p className="mt-1 text-sm text-muted">Tavsiyalarni hisobga olib, qayta topshirishingiz mumkin.</p>
              </div>
            )}
            <ApplicationForm quiz={QUIZ_PUBLIC} />
          </>
        )}
      </div>
    </div>
  );
}
