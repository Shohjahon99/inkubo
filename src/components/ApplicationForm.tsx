"use client";

import { useActionState } from "react";
import { submitApplication } from "@/app/actions/residency";
import { SECTORS } from "@/lib/constants";
import { FormMessage, SubmitButton } from "./FormBits";

type QuizItem = { q: string; options: { label: string; value: number }[] };

const TEXT_FIELDS: { name: string; hint?: string; long?: boolean; type?: string }[] = [
  { name: "Biznes nomi yoki g‘oya" },
  { name: "Asosiy mahsulot yoki xizmat", long: true },
  { name: "STIR (bo‘lsa)", hint: "Ro‘yxatdan o‘tgan bo‘lsangiz" },
  { name: "Oylik daromad (mln so‘m)", type: "number" },
  { name: "Xodimlar soni", type: "number" },
  { name: "Mijozlaringiz kim", long: true },
  { name: "Qanday yordam kerak", long: true, hint: "Kurator va inkubatordan nimani kutasiz?" },
  { name: "Moliyalash ehtiyoji (mln so‘m)", type: "number" },
  { name: "Tadbirkorlik tajribangiz", long: true },
];

export function ApplicationForm({ quiz }: { quiz: QuizItem[] }) {
  const [state, action] = useActionState(submitApplication, undefined);

  return (
    <form action={action} className="space-y-8">
      <fieldset className="card space-y-4">
        <legend className="eyebrow mb-2">1. Ariza turi</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { v: "idea", t: "G‘oya", d: "Hali ro‘yxatdan o‘tmagan" },
            { v: "business", t: "Faoliyat yuritayotgan biznes", d: "YTT yoki MChJ" },
            { v: "startup", t: "Startap", d: "Texnologik, masshtablanuvchi" },
          ].map((o) => (
            <label key={o.v} className="flex cursor-pointer gap-3 rounded-xl border border-line bg-white p-4 has-[:checked]:border-navy has-[:checked]:bg-cream-2">
              <input type="radio" name="kind" value={o.v} required className="mt-1 accent-[#0F1E3A]" />
              <span>
                <span className="block font-semibold">{o.t}</span>
                <span className="text-xs text-muted">{o.d}</span>
              </span>
            </label>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="sector">Soha</label>
            <select id="sector" name="sector" className="input" required defaultValue="">
              <option value="" disabled>Tanlang</option>
              {SECTORS.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="reg">Ro‘yxatdan o‘tganmi</label>
            <select id="reg" name="Ro‘yxatdan o‘tganmi" className="input" defaultValue="Yo‘q">
              <option>Yo‘q</option>
              <option>Ha, YTT</option>
              <option>Ha, MChJ</option>
            </select>
          </div>
        </div>
      </fieldset>

      <fieldset className="card space-y-4">
        <legend className="eyebrow mb-2">2. Biznesingiz haqida</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          {TEXT_FIELDS.map((f) => (
            <div key={f.name} className={f.long ? "sm:col-span-2" : ""}>
              <label className="label" htmlFor={f.name}>{f.name}</label>
              {f.long ? (
                <textarea id={f.name} name={f.name} rows={3} className="input" />
              ) : (
                <input id={f.name} name={f.name} type={f.type ?? "text"} min={0} step="any" className="input" />
              )}
              {f.hint && <p className="mt-1 text-xs text-muted">{f.hint}</p>}
            </div>
          ))}
        </div>
      </fieldset>

      <fieldset className="card space-y-5">
        <legend className="eyebrow mb-2">3. Kompetensiya ekspress-testi (10 savol)</legend>
        {quiz.map((item, i) => (
          <div key={i}>
            <p className="font-semibold">{i + 1}. {item.q}</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {item.options.map((o) => (
                <label key={o.value} className="flex cursor-pointer items-start gap-2 rounded-lg border border-line bg-white px-3 py-2 text-sm has-[:checked]:border-navy has-[:checked]:bg-cream-2">
                  <input type="radio" name={`q${i}`} value={o.value} required className="mt-0.5 accent-[#0F1E3A]" />
                  {o.label}
                </label>
              ))}
            </div>
          </div>
        ))}
      </fieldset>

      <FormMessage state={state} />
      <SubmitButton className="btn btn-primary px-6 py-3" pending="Ariza tahlil qilinmoqda…">Arizani yuborish</SubmitButton>
      <p className="text-xs text-muted">AI arizani oldindan baholaydi, yakuniy qarorni inkubator komissiyasi 3 ish kunida qabul qiladi.</p>
    </form>
  );
}
