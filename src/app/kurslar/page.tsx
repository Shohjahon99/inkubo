import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { formatSum } from "@/lib/constants";
import { getCourses, getEnrollment, getLessons, getProgress } from "@/lib/data";

export const metadata: Metadata = { title: "Kurslar" };

export default async function CoursesPage() {
  const user = await getCurrentUser();
  const courses = getCourses();

  return (
    <div className="container-page py-10">
      <p className="eyebrow">O‘quv platformasi</p>
      <h1 className="h1 mt-2">Kurslar</h1>
      <p className="mt-2 max-w-2xl text-muted">
        Har dars yakunida vazifa beriladi. AI javobingizni baholaydi: 70 balldan yuqori bo‘lsa, keyingi dars ochiladi.
      </p>
      <div className="mt-8 grid gap-5 md:grid-cols-2">
        {courses.map((c) => {
          const lessons = getLessons(c.id);
          const enrolled = user ? getEnrollment(user.id, c.id) : undefined;
          const progress = user ? getProgress(user.id, c.id) : new Map();
          const passed = lessons.filter((l) => progress.get(l.id)?.passed).length;
          const pct = lessons.length ? Math.round((passed / lessons.length) * 100) : 0;
          return (
            <Link key={c.id} href={`/kurslar/${c.slug}`} className="card group flex flex-col transition hover:border-navy-3">
              <div className="flex items-center justify-between gap-2">
                <span className="badge bg-cream-2 text-muted">{c.track}</span>
                <span className={`badge ${c.price ? "bg-navy text-cream" : "bg-teal/10 text-teal"}`}>
                  {c.price ? formatSum(c.price) : "Bepul"}
                </span>
              </div>
              <h2 className="h2 mt-4 group-hover:underline">{c.title}</h2>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{c.description}</p>
              <p className="mt-4 text-xs text-muted">
                {lessons.length} dars · {c.hours} soat{c.generates_docs ? " · AI hujjat paketi" : ""}
              </p>
              {enrolled && (
                <div className="mt-3">
                  <div className="h-2 overflow-hidden rounded-full bg-cream-2">
                    <div className="h-full rounded-full bg-amber" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="mt-1 text-xs text-muted">{enrolled.completed_at ? "Yakunlangan" : `${passed}/${lessons.length} dars`}</p>
                </div>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
