import Link from "next/link";
import { LEVELS, LEVEL_ORDER } from "@/lib/constants";

const STEPS = [
  { n: "01", title: "O‘qish", text: "Video darslar, har dars yakunida amaliy vazifa va AI baholash. Kurs oxirida sertifikat." },
  { n: "02", title: "Rezidentlik", text: "Diagnostika, daraja, shaxsiy kurator va haftalik treking." },
  { n: "03", title: "Savdo", text: "Marketplace’lar bitta joydan, hudud va raqobat tahlili (keyingi bosqich)." },
  { n: "04", title: "Moliyalash", text: "Grant, imtiyoz, kredit va venchur fondlarga tayyor paket." },
];

const DOCS = ["Biznes-reja", "Marketing strategiya", "SWOT tahlili", "Lean Canvas", "Moliyaviy model", "Pitch deck"];

export default function Home() {
  return (
    <>
      <section className="bg-navy text-cream">
        <div className="container-page grid gap-10 py-16 sm:py-24 lg:grid-cols-[1.2fr_1fr] lg:items-center">
          <div>
            <p className="eyebrow !text-amber">Biznes inkubatsiya platformasi</p>
            <h1 className="mt-4 font-display text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl">
              G‘oyadan o‘rta biznesgacha
            </h1>
            <p className="mt-5 max-w-xl text-lg text-[#BCC6D8]">
              Tadbirkorlikni o‘rganing, kurator bilan o‘sing va kurs oxirida o‘z javoblaringizdan tayyorlangan biznes-reja bilan chiqing.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/royxat" className="btn btn-accent px-6 py-3 text-base">
                Bepul boshlash
              </Link>
              <Link href="/rezidentlik" className="btn border border-navy-3 px-6 py-3 text-base text-cream hover:bg-navy-2">
                Rezidentlikka ariza
              </Link>
            </div>
          </div>
          <div className="rounded-3xl border border-navy-3 bg-navy-2 p-6">
            <p className="eyebrow !text-amber">Kurs yakunida qo‘lingizda</p>
            <ul className="mt-4 grid grid-cols-2 gap-3">
              {DOCS.map((d) => (
                <li key={d} className="rounded-xl bg-navy px-3 py-3 text-sm font-semibold">
                  {d}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-[#BCC6D8]">
              Har dars vazifasidagi javoblaringiz Biznes profiliga yig‘iladi va AI ularni tayyor hujjatlarga aylantiradi.
            </p>
          </div>
        </div>
      </section>

      <section className="container-page py-16">
        <p className="eyebrow">Qanday ishlaydi</p>
        <h2 className="h1 mt-2">Bitta profil, to‘rt bosqich</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s) => (
            <div key={s.n} className="card">
              <p className="font-display text-sm font-semibold text-amber-deep">{s.n}</p>
              <h3 className="mt-2 font-display text-xl font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-cream-2 py-16">
        <div className="container-page">
          <p className="eyebrow">Rezidentlik darajalari</p>
          <h2 className="h1 mt-2">Har rezidentga darajasiga mos kurator</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {LEVEL_ORDER.map((lv, i) => (
              <div key={lv} className="card">
                <div className="h-2 rounded-full bg-amber" style={{ opacity: 0.3 + i * 0.23 }} />
                <p className="mt-4 font-display text-sm font-semibold text-amber-deep">{lv}</p>
                <h3 className="font-display text-xl font-semibold">{LEVELS[lv].name}</h3>
                <p className="mt-1 text-sm text-muted">{LEVELS[lv].criteria}</p>
                <p className="mt-3 font-display text-2xl font-semibold text-teal">{LEVELS[lv].ratio}</p>
                <p className="text-xs text-muted">kurator : rezident</p>
                <p className="mt-3 text-sm text-muted">{LEVELS[lv].perks}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page py-16">
        <div className="card flex flex-col items-start gap-4 bg-amber sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="h2">Imkoniyatlarni “bilmay” o‘tkazib yubormang</h2>
            <p className="mt-1 text-sm text-navy">Grant, soliq imtiyozi va tanlovlar profilingizga moslab tavsiya qilinadi.</p>
          </div>
          <Link href="/royxat" className="btn btn-primary">Boshlash</Link>
        </div>
      </section>
    </>
  );
}
