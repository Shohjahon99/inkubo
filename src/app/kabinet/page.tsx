import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { get } from "@/lib/db";
import { getCourses, getEnrollment, getLessons, getProfile, getProgress, getResidency, getUserCertificates, getUserDocuments } from "@/lib/data";
import { PROFILE_FIELDS } from "@/lib/constants";
import { aiEnabled } from "@/lib/ai";

export const metadata: Metadata = { title: "Kabinet" };

export default async function DashboardPage() {
  const user = await requireUser();
  const courses = getCourses()
    .map((c) => {
      const enrollment = getEnrollment(user.id, c.id);
      if (!enrollment) return null;
      const lessons = getLessons(c.id);
      const progress = getProgress(user.id, c.id);
      const passed = lessons.filter((l) => progress.get(l.id)?.passed).length;
      const next = lessons.find((l) => !progress.get(l.id)?.passed);
      return { ...c, total: lessons.length, passed, next, done: Boolean(enrollment.completed_at) };
    })
    .filter((c) => c !== null);
  const certs = getUserCertificates(user.id);
  const docs = getUserDocuments(user.id);
  const profile = getProfile(user.id);
  const profileDone = Object.keys(PROFILE_FIELDS).filter((k) => profile[k]).length;
  const residency = getResidency(user.id);
  const pendingApp = get("SELECT 1 FROM applications WHERE user_id = ? AND status = 'pending'", user.id);

  return (
    <div className="container-page space-y-8 py-10">
      <div>
        <p className="eyebrow">Shaxsiy kabinet</p>
        <h1 className="h1 mt-2">Salom, {user.name.split(" ")[0]}!</h1>
        {!aiEnabled() && (
          <p className="mt-3 rounded-xl bg-amber/15 px-4 py-2 text-sm">
            Platforma demo rejimida: AI ulanmagan, baholash va hujjatlar shablon asosida. Administrator .env faylida ANTHROPIC_API_KEY ni sozlaydi.
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Tile label="Faol kurslar" value={courses.filter((c) => !c.done).length} href="/kurslar" />
        <Tile label="Sertifikatlar" value={certs.length} />
        <Tile label="Biznes hujjatlar" value={docs.length} href="/hujjatlar" />
        <Tile label="Biznes profili" value={`${profileDone}/${Object.keys(PROFILE_FIELDS).length}`} />
      </div>

      <section>
        <h2 className="h2">Platforma modullari</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { n: 1, href: "/kurslar", t: "O‘quv kurslari", open: true },
            { n: 2, href: residency ? "/rezident" : "/rezidentlik", t: "Rezidentlik", open: true },
            { n: 3, href: "/hudud", t: "Hududiy tahlil", open: true },
            { n: 4, href: "/biznes-reja", t: "AI biznes-reja", open: true },
            { n: 5, href: "/savdo", t: "Marketplace hub", open: Boolean(residency && residency.level !== "L0") || user.role !== "student" && user.role !== "resident" },
            { n: 6, href: "/lidlar", t: "YTT/MChJ lidlari", open: user.role === "curator" || user.role === "incubator" || user.role === "admin" },
            { n: 7, href: "/moliyalash", t: "Moliyalash", open: user.role !== "student" },
            { n: 8, href: "/kurslar", t: "To‘lovlar", open: true },
            { n: 9, href: "/raqobat", t: "Raqobat tahlili", open: Boolean(residency && residency.level !== "L0") || user.role !== "student" && user.role !== "resident" },
            { n: 10, href: "/imkoniyatlar", t: "Imkoniyatlar radari", open: true },
          ].map((m) => (
            <Link key={m.n} href={m.href} className={`card !p-4 hover:border-navy-3 ${m.open ? "" : "opacity-60"}`}>
              <p className="font-display text-xs font-semibold text-amber-deep">MODUL {m.n}</p>
              <p className="mt-1 font-semibold">{m.t}</p>
              {!m.open && <p className="mt-1 text-xs text-muted">Rezidentlik bilan ochiladi</p>}
            </Link>
          ))}
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between">
          <h2 className="h2">Kurslarim</h2>
          <Link href="/kurslar" className="text-sm font-semibold underline">Barcha kurslar</Link>
        </div>
        {courses.length === 0 ? (
          <div className="card mt-4">
            <p>Hali kursga yozilmagansiz. Bepul asosiy trekdan boshlang.</p>
            <Link href="/kurslar/goyadan-savdogacha" className="btn btn-primary mt-4">“G‘oyadan birinchi savdogacha”</Link>
          </div>
        ) : (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {courses.map((c) => (
              <div key={c.id} className="card">
                <p className="font-display text-lg font-semibold">{c.title}</p>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-cream-2">
                  <div className="h-full bg-amber" style={{ width: `${(c.passed / c.total) * 100}%` }} />
                </div>
                <p className="mt-1 text-xs text-muted">{c.passed}/{c.total} dars topshirildi</p>
                <div className="mt-4">
                  {c.done ? (
                    <Link href={`/kurslar/${c.slug}/yakun`} className="btn btn-accent">Natijalar va sertifikat</Link>
                  ) : (
                    <Link href={`/kurslar/${c.slug}/${c.next?.order_idx ?? 1}`} className="btn btn-primary">Davom etish: {c.next?.title}</Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {certs.length > 0 && (
        <section>
          <h2 className="h2">Sertifikatlar</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {certs.map((c) => (
              <div key={c.number} className="card flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">{c.course_title}</p>
                  <p className="text-xs text-muted">{c.number} · {c.score} ball</p>
                </div>
                <a href={`/api/sertifikat/${c.number}`} className="btn btn-ghost">PDF</a>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="card flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-semibold">Rezidentlik</h2>
          <p className="text-sm text-muted">
            {residency ? `Siz ${residency.level} darajali rezidentsiz.` : pendingApp ? "Arizangiz ko‘rib chiqilmoqda." : "Kurator va treking bilan o‘sish uchun ariza topshiring."}
          </p>
        </div>
        <Link href={residency ? "/rezident" : "/rezidentlik"} className="btn btn-accent">{residency ? "Rezident kabineti" : "Batafsil"}</Link>
      </section>
    </div>
  );
}

function Tile({ label, value, href }: { label: string; value: number | string; href?: string }) {
  const body = (
    <div className="card h-full hover:border-navy-3">
      <p className="font-display text-3xl font-semibold">{value}</p>
      <p className="text-sm text-muted">{label}</p>
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}
