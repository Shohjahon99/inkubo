import Link from "next/link";
import { LEVELS, LEVEL_ORDER, TEOAI_URL } from "@/lib/constants";
import { Icon } from "@/components/Icon";

type Status = "live" | "sample" | "demo";

const STATUS: Record<Status, { label: string; cls: string }> = {
  live: { label: "Ishlaydi", cls: "bg-teal/10 text-teal" },
  sample: { label: "Namuna ma’lumot", cls: "bg-amber/20 text-amber-deep" },
  demo: { label: "Demo rejim", cls: "bg-cream-2 text-muted" },
};

const MODULES: { n: number; icon: string; title: string; text: string; status: Status; href: string; external?: boolean }[] = [
  { n: 1, icon: "book", title: "O‘quv kurslari", text: "Video dars, amaliy vazifa, AI baho va QR kodli sertifikat", status: "live", href: "/kurslar" },
  { n: 2, icon: "users", title: "Rezidentlik va kurator", text: "Ariza, test, daraja L0–L3, haftalik check-in va chat", status: "live", href: "/rezidentlik" },
  { n: 3, icon: "map", title: "Hududiy tahlil", text: "14 hudud pasporti va AI: qaysi tumanda qaysi soha foydali", status: "sample", href: "/investregion" },
  { n: 4, icon: "doc", title: "AI biznes-reja", text: "Bank, grant yoki investor uchun to‘liq reja — TEO AI bilan", status: "live", href: TEOAI_URL, external: true },
  { n: 5, icon: "cart", title: "Marketplace hub", text: "Bitta mahsulot — Uzum, Wildberries, Ozon, Yandex Market", status: "demo", href: "/savdo" },
  { n: 6, icon: "building", title: "Yangi bizneslar", text: "Ochilgan YTT va MChJ’lar inkubatorga darhol ko‘rinadi", status: "sample", href: "/lidlar" },
  { n: 7, icon: "bank", title: "Moliyalash", text: "Tayyorlik bali, venchur fondlar va banklarga taqdimot", status: "sample", href: "/moliyalash" },
  { n: 8, icon: "card", title: "To‘lovlar", text: "Click, Payme va Uzum Bank orqali kurs va xizmatlar", status: "demo", href: "/kurslar" },
  { n: 9, icon: "chart", title: "Raqobat tahlili", text: "Raqobatchilar ro‘yxati va AI kunlik, oylik hisobot", status: "live", href: "/raqobat" },
  { n: 10, icon: "bell", title: "Imkoniyatlar radari", text: "Grant, imtiyoz va tanlovlar — profilga moslik foizi bilan", status: "live", href: "/imkoniyatlar" },
];

const STEPS = [
  { icon: "book", title: "O‘qiydi", text: "Telefondan kurs o‘qiydi, har dars oxirida o‘z biznesi haqida vazifa bajaradi." },
  { icon: "spark", title: "AI baholaydi", text: "Sun’iy intellekt javobni baholaydi, maslahat beradi va keyingi darsni ochadi." },
  { icon: "doc", title: "Hujjat oladi", text: "Kurs oxirida sertifikat va javoblaridan yig‘ilgan tayyor hujjatlar paketi." },
  { icon: "users", title: "Kurator bilan o‘sadi", text: "Rezident bo‘ladi: kurator, kuzatuv, savdo va moliyalashga yo‘l." },
];

const AUDIENCE = [
  {
    icon: "spark",
    title: "Tadbirkor",
    points: ["Bepul kurs va sertifikat", "Tayyor biznes-reja va strategiya", "Shaxsiy kurator", "Grant va kreditlar haqida o‘z vaqtida xabar"],
    cta: { href: "/royxat", label: "Bepul boshlash" },
  },
  {
    icon: "building",
    title: "Biznes inkubator",
    points: ["Hududdagi yangi YTT va MChJ’lar", "Rezident va kuratorlarni boshqarish", "Rezidentga AI biznes-reja", "CSV hisobot"],
    cta: { href: "/kirish", label: "Kabinetga kirish" },
  },
  {
    icon: "shield",
    title: "Davlat idoralari",
    points: ["Dasturlar natijasi real vaqtda", "Hudud va soha bo‘yicha statistika", "Inkubatorlar samaradorligi", "InvestRegion bilan bog‘langan"],
    cta: { href: "/investregion", label: "InvestRegion" },
  },
  {
    icon: "bank",
    title: "Bank va fondlar",
    points: ["Tayyorlik bali bilan saralangan loyihalar", "Biznes-reja va o‘sish tarixi", "Kamroq xavf", "Deal flow kuzatuvi"],
    cta: { href: "/moliyalash", label: "Moliyalash" },
  },
];

const DOCS = ["Biznes-reja", "Marketing strategiya", "SWOT tahlili", "Lean Canvas", "Moliyaviy model", "Pitch deck"];

export default function Home() {
  return (
    <>
      {/* ------------------------------------------------ HERO */}
      <section className="hero-grid relative overflow-hidden bg-navy text-cream">
        <div className="container-page grid gap-12 py-16 sm:py-24 lg:grid-cols-[1.1fr_1fr] lg:items-center">
          <div className="rise-in">
            <p className="inline-flex items-center gap-2 rounded-full border border-navy-3 bg-navy-2 px-3 py-1 text-xs font-semibold text-amber">
              <span className="h-2 w-2 rounded-full bg-amber" aria-hidden="true" /> MVP ishlamoqda · 10 modul
            </p>
            <h1 className="mt-5 font-display text-4xl font-semibold leading-[1.04] tracking-tight sm:text-6xl">
              G‘oyadan o‘rta biznesgacha — <span className="text-amber">bitta platformada</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-[#BCC6D8]">
              Inkubo tadbirkorni o‘qitadi, kurator bilan kuzatadi, savdo va moliyalashga olib chiqadi. Kurs oxirida esa o‘z javoblaringizdan tayyorlangan biznes-reja qo‘lingizda bo‘ladi.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/royxat" className="btn btn-accent px-6 py-3 text-base">
                Bepul boshlash <Icon name="arrow" className="h-4 w-4" />
              </Link>
              <a href="#modullar" className="btn border border-navy-3 px-6 py-3 text-base text-cream hover:bg-navy-2">
                Platforma nima qiladi
              </a>
            </div>
            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-navy-3 pt-6">
              <div><dt className="text-xs text-[#BCC6D8]">Modullar</dt><dd className="font-display text-3xl font-semibold">10</dd></div>
              <div><dt className="text-xs text-[#BCC6D8]">Hududlar</dt><dd className="font-display text-3xl font-semibold">14</dd></div>
              <div><dt className="text-xs text-[#BCC6D8]">Darajalar</dt><dd className="font-display text-3xl font-semibold">L0–L3</dd></div>
            </dl>
          </div>

          {/* Kabinet ko'rinishi (namuna) */}
          <div className="rise-in relative" style={{ animationDelay: "150ms" }}>
            <div className="rounded-3xl border border-navy-3 bg-paper p-5 text-ink shadow-2xl shadow-black/30 sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted">Kabinet</p>
                  <p className="font-display text-lg font-semibold">G‘oyadan birinchi savdogacha</p>
                </div>
                <span className="badge bg-teal/10 text-teal">6/8 dars</span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-cream-2">
                <div className="fill-bar h-full w-3/4 rounded-full bg-amber" />
              </div>

              <div className="mt-5 rounded-2xl border border-teal/30 bg-teal/5 p-4">
                <div className="flex items-baseline gap-3">
                  <p className="font-display text-4xl font-semibold text-teal">86</p>
                  <p className="text-sm font-semibold">ball — vazifa topshirildi</p>
                </div>
                <p className="mt-1 text-sm text-muted">AI: “Mijozingiz aniq tasvirlangan. Narxni raqobatchilar bilan solishtiring.”</p>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-cream p-4">
                  <Icon name="award" className="h-6 w-6 text-amber-deep" />
                  <p className="mt-2 text-sm font-semibold">QR sertifikat</p>
                  <p className="text-xs text-muted">INK-2026-…</p>
                </div>
                <div className="rounded-2xl bg-navy p-4 text-cream">
                  <Icon name="doc" className="h-6 w-6 text-amber" />
                  <p className="mt-2 text-sm font-semibold">6 ta hujjat</p>
                  <p className="text-xs text-[#BCC6D8]">biznes-reja, SWOT…</p>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-3 rounded-2xl border border-line p-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-amber/20 text-amber-deep"><Icon name="bell" className="h-5 w-5" /></span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">Yangi grant: sizga 100% mos</p>
                  <p className="text-xs text-muted">Muddat tugashiga 7 kun</p>
                </div>
              </div>
            </div>
            <p className="mt-3 text-center text-xs text-[#BCC6D8]">Kabinet ko‘rinishi · namuna</p>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ MODULLAR */}
      <section id="modullar" className="container-page scroll-mt-20 py-20">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">MVP nima qiladi</p>
            <h2 className="h1 mt-2">10 ta modul — bitta biznes profili</h2>
            <p className="mt-3 max-w-2xl text-muted">Har bir modul hozir ishlaydi va sinab ko‘rish mumkin. Davlat va marketplace tizimlariga ulanish kerak bo‘lganlar hozircha namuna ma’lumot bilan ishlaydi.</p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            {(Object.keys(STATUS) as Status[]).map((s) => (
              <span key={s} className={`badge ${STATUS[s].cls}`}>{STATUS[s].label}</span>
            ))}
          </div>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {MODULES.map((m) => {
            const body = (
              <>
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy text-amber transition group-hover:bg-amber group-hover:text-navy">
                    <Icon name={m.icon} />
                  </span>
                  <span className="font-display text-xs font-semibold text-muted">{String(m.n).padStart(2, "0")}</span>
                </div>
                <h3 className="mt-4 font-display text-lg font-semibold leading-tight">{m.title}{m.external ? " ↗" : ""}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{m.text}</p>
                <span className={`badge mt-4 self-start ${STATUS[m.status].cls}`}>{STATUS[m.status].label}</span>
              </>
            );
            const cls = "card group flex flex-col !p-5 transition hover:-translate-y-0.5 hover:border-navy-3 hover:shadow-lg hover:shadow-navy/5";
            return m.external ? (
              <a key={m.n} href={m.href} target="_blank" rel="noopener noreferrer" className={cls}>{body}</a>
            ) : (
              <Link key={m.n} href={m.href} className={cls}>{body}</Link>
            );
          })}
        </div>
      </section>

      {/* ------------------------------------------------ QANDAY ISHLAYDI */}
      <section className="bg-cream-2 py-20">
        <div className="container-page">
          <p className="eyebrow">Qanday ishlaydi</p>
          <h2 className="h1 mt-2">Tadbirkorning yo‘li — to‘rt qadamda</h2>
          <ol className="mt-10 grid gap-4 md:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative">
                <div className="card h-full">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-amber font-display font-semibold text-navy">{i + 1}</span>
                    <Icon name={s.icon} className="h-6 w-6 text-amber-deep" />
                  </div>
                  <h3 className="mt-4 font-display text-xl font-semibold">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{s.text}</p>
                </div>
                {i < STEPS.length - 1 && (
                  <span className="absolute -right-3 top-1/2 z-10 hidden h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full bg-navy text-amber md:flex" aria-hidden="true">
                    <Icon name="arrow" className="h-3.5 w-3.5" />
                  </span>
                )}
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ------------------------------------------------ HUJJATLAR */}
      <section className="container-page py-20">
        <div className="grid gap-10 overflow-hidden rounded-3xl bg-navy p-8 text-cream sm:p-12 lg:grid-cols-[1fr_1.1fr] lg:items-center">
          <div>
            <p className="eyebrow !text-amber">Asosiy farq</p>
            <h2 className="mt-3 font-display text-3xl font-semibold leading-tight sm:text-4xl">Kurs tugaganda qo‘lingizda tayyor hujjatlar bo‘ladi</h2>
            <p className="mt-4 text-[#BCC6D8]">Har dars vazifasidagi javoblaringiz Biznes profilingizga yig‘iladi. Kurs oxirida AI ulardan to‘liq hujjatlar paketini tayyorlaydi — tahrirlash va DOCX’da yuklab olish mumkin.</p>
            <Link href="/kurslar" className="btn btn-accent mt-6">Kurslarni ko‘rish <Icon name="arrow" className="h-4 w-4" /></Link>
          </div>
          <ul className="grid grid-cols-2 gap-3">
            {DOCS.map((d) => (
              <li key={d} className="flex items-center gap-3 rounded-2xl border border-navy-3 bg-navy-2 px-4 py-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber text-navy"><Icon name="check" className="h-4 w-4" /></span>
                <span className="text-sm font-semibold">{d}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ------------------------------------------------ KIMLAR UCHUN */}
      <section className="bg-cream-2 py-20">
        <div className="container-page">
          <p className="eyebrow">Kimlar uchun</p>
          <h2 className="h1 mt-2">Har bir ishtirokchi o‘z foydasini ko‘radi</h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {AUDIENCE.map((a) => (
              <div key={a.title} className="card flex flex-col">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber/20 text-amber-deep"><Icon name={a.icon} /></span>
                <h3 className="mt-4 font-display text-xl font-semibold">{a.title}</h3>
                <ul className="mt-3 flex-1 space-y-2 text-sm text-muted">
                  {a.points.map((p) => (
                    <li key={p} className="flex gap-2"><Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-teal" />{p}</li>
                  ))}
                </ul>
                <Link href={a.cta.href} className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-ink underline-offset-4 hover:underline">
                  {a.cta.label} <Icon name="arrow" className="h-4 w-4" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ DARAJALAR */}
      <section className="container-page py-20">
        <p className="eyebrow">Rezidentlik darajalari</p>
        <h2 className="h1 mt-2">Har rezidentga darajasiga mos yordam</h2>
        <div className="mt-10 grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {LEVEL_ORDER.map((lv, i) => (
            <div key={lv} className={`card ${i === 3 ? "bg-navy text-cream" : ""}`} style={{ minHeight: 230 + i * 30 }}>
              <div className="h-2 rounded-full bg-amber" style={{ opacity: 0.3 + i * 0.23 }} />
              <p className={`mt-4 font-display text-sm font-semibold ${i === 3 ? "text-amber" : "text-amber-deep"}`}>{lv} · {LEVELS[lv].name}</p>
              <p className={`mt-1 text-sm ${i === 3 ? "text-[#BCC6D8]" : "text-muted"}`}>{LEVELS[lv].criteria}</p>
              <p className={`mt-3 font-display text-3xl font-semibold ${i === 3 ? "text-amber" : "text-teal"}`}>{LEVELS[lv].ratio}</p>
              <p className={`text-xs ${i === 3 ? "text-[#BCC6D8]" : "text-muted"}`}>kurator : rezident</p>
              <p className={`mt-3 text-sm ${i === 3 ? "text-[#BCC6D8]" : "text-muted"}`}>{LEVELS[lv].perks}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------ CTA */}
      <section className="container-page pb-20">
        <div className="flex flex-col items-start gap-6 rounded-3xl bg-amber p-8 sm:flex-row sm:items-center sm:justify-between sm:p-12">
          <div>
            <h2 className="font-display text-3xl font-semibold leading-tight text-navy sm:text-4xl">Bugun boshlang — birinchi kurs bepul</h2>
            <p className="mt-2 max-w-xl text-navy">Ro‘yxatdan o‘ting, birinchi darsni o‘qing va biznes g‘oyangiz uchun AI bahosini oling.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/royxat" className="btn btn-primary px-6 py-3 text-base">Ro‘yxatdan o‘tish</Link>
            <a href={TEOAI_URL} target="_blank" rel="noopener noreferrer" className="btn border border-navy px-6 py-3 text-base text-navy hover:bg-navy/10">AI biznes-reja ↗</a>
          </div>
        </div>
      </section>
    </>
  );
}
