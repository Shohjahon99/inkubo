import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { PROFILE_FIELDS, TEOAI_URL, formatSum } from "@/lib/constants";
import { getProfile } from "@/lib/data";
import { effectiveLevel, PLAN_PRICE } from "@/lib/access";
import { PLAN_TEMPLATES } from "@/lib/modules-config";
import { orderBusinessPlan } from "@/app/actions/modules";
import { ActionForm } from "@/components/ActionForm";

export const metadata: Metadata = { title: "AI biznes-reja" };

const HINTS: Record<string, string> = {
  idea: "Kimga, qanday muammoni, qanday yechim bilan hal qilasiz?",
  customer_problem: "Mijoz kim, qayerda, uning asosiy muammosi",
  value_proposition: "Nega mijoz aynan sizni tanlaydi?",
  competitors: "3 ta raqobatchi: narx, kuchli va zaif tomon",
  revenue_model: "Narx, tannarx, bitta sotuvdan foyda",
  marketing_channels: "Mijozlarni qaysi kanallar orqali topasiz",
  financials: "Boshlang‘ich kapital, oylik xarajat, savdo prognozi",
  team_legal: "Jamoa, YTT yoki MChJ, 90 kunlik maqsadlar",
};

export default async function BusinessPlanPage() {
  const user = await requireUser();
  const profile = getProfile(user.id);
  const level = effectiveLevel(user);
  const orders = all<{ id: number; title: string; template: string; document_id: number; paid_by: string; created_at: string }>(
    "SELECT * FROM plan_orders WHERE user_id = ? ORDER BY id DESC",
    user.id,
  );

  return (
    <div className="container-page grid gap-8 py-10 lg:grid-cols-[1fr_320px]">
      <div>
        <p className="eyebrow">Modul 4 · Alohida mahsulot</p>
        <h1 className="h1 mt-2">AI biznes-reja</h1>
        <p className="mt-2 max-w-2xl text-muted">
          Asosiy ma’lumotlarni kiriting — AI bank, grant yoki investor talabiga mos to‘liq biznes-reja tayyorlaydi.
          Kurs vazifalaringizdan olingan javoblar oldindan to‘ldirilgan.
        </p>

        <a href={TEOAI_URL} target="_blank" rel="noopener noreferrer" className="card mt-6 flex flex-col gap-3 border-navy bg-navy text-cream hover:bg-navy-2 sm:flex-row sm:items-center sm:justify-between">
          <span>
            <span className="eyebrow !text-amber">Hamkor platforma</span>
            <span className="mt-1 block font-display text-xl font-semibold">TEO AI — biznes-reja va TEO 5 daqiqada</span>
            <span className="mt-1 block text-sm text-[#BCC6D8]">To‘liq biznes-reja va texnik-iqtisodiy asoslashni teoai.uz’da tayyorlang.</span>
          </span>
          <span className="btn btn-accent shrink-0">teoai.uz’ni ochish ↗</span>
        </a>

        <ActionForm action={orderBusinessPlan} submit="Biznes-reja yaratish" pending="AI biznes-reja yozmoqda… (1–2 daqiqa)" className="mt-8 space-y-6" buttonClass="btn btn-primary px-6 py-3">
          <div className="card space-y-4">
            <div>
              <label className="label" htmlFor="title">Loyiha nomi</label>
              <input id="title" name="title" className="input" required placeholder="Masalan: Tong Yetkazish" />
            </div>
            <fieldset>
              <legend className="label">Kim uchun</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {PLAN_TEMPLATES.map((t, i) => (
                  <label key={t.id} className="flex cursor-pointer gap-3 rounded-xl border border-line bg-white p-3 has-[:checked]:border-navy has-[:checked]:bg-cream-2">
                    <input type="radio" name="template" value={t.id} defaultChecked={i === 0} className="mt-1 accent-[#0F1E3A]" />
                    <span className="text-sm"><b className="block">{t.name}</b><span className="text-muted">{t.instruction.slice(0, 70)}…</span></span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>

          <div className="card space-y-4">
            {Object.entries(PROFILE_FIELDS).map(([key, label]) => (
              <div key={key}>
                <label className="label" htmlFor={key}>{label}</label>
                <textarea id={key} name={key} rows={3} defaultValue={profile[key] ?? ""} className="input" placeholder={HINTS[key]} />
              </div>
            ))}
          </div>

          {!level && (
            <label className="card flex items-start gap-3 bg-amber/10">
              <input type="checkbox" name="confirm_payment" className="mt-1 accent-[#0F1E3A]" />
              <span className="text-sm">
                Narx: <b>{formatSum(PLAN_PRICE)}</b>. To‘lovni tasdiqlayman. <span className="text-muted">(MVP: demo to‘lov, pul yechilmaydi.)</span>
              </span>
            </label>
          )}
        </ActionForm>
      </div>

      <aside className="space-y-4">
        <div className="card">
          <p className="eyebrow">Narx</p>
          {level ? (
            <p className="mt-2 text-sm">Siz rezident yoki xodimsiz — biznes-reja <b>inkubator kvotasi</b> hisobidan bepul.</p>
          ) : (
            <p className="mt-2 text-sm">Bir martalik: <b>{formatSum(PLAN_PRICE)}</b>. Rezidentlar uchun bepul.</p>
          )}
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted">
            <li>10 bo‘limli to‘liq reja</li>
            <li>Moliyaviy jadvallar va zararsizlik nuqtasi</li>
            <li>Tahrirlash va DOCX</li>
          </ul>
        </div>
        {orders.length > 0 && (
          <div className="card">
            <p className="font-semibold">Mening rejalarim</p>
            <ul className="mt-2 divide-y divide-line text-sm">
              {orders.map((o) => (
                <li key={o.id} className="py-2">
                  <Link href={`/hujjatlar/${o.document_id}`} className="font-semibold underline">{o.title}</Link>
                  <p className="text-xs text-muted">{PLAN_TEMPLATES.find((t) => t.id === o.template)?.name} · {o.created_at.slice(0, 10)}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </aside>
    </div>
  );
}
