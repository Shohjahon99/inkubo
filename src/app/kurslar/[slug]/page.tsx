import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { formatSum } from "@/lib/constants";
import { getCourse, getEnrollment, getLessons, getProgress, hasPaid, isUnlocked } from "@/lib/data";
import { enrollCourse } from "@/app/actions/learn";
import { SubmitButton } from "@/components/FormBits";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const course = getCourse((await params).slug);
  return { title: course?.title ?? "Kurs" };
}

export default async function CoursePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const course = getCourse(slug);
  if (!course) notFound();
  const user = await getCurrentUser();
  const lessons = getLessons(course.id);
  const enrollment = user ? getEnrollment(user.id, course.id) : undefined;
  const progress = user ? getProgress(user.id, course.id) : new Map();
  const paid = user ? hasPaid(user.id, course.id) : false;

  return (
    <div className="container-page grid gap-8 py-10 lg:grid-cols-[1fr_320px]">
      <div>
        <Link href="/kurslar" className="text-sm text-muted hover:underline">← Kurslar</Link>
        <p className="eyebrow mt-4">{course.track}</p>
        <h1 className="h1 mt-2">{course.title}</h1>
        <p className="mt-3 max-w-2xl text-muted">{course.description}</p>

        <ol className="mt-8 space-y-3">
          {lessons.map((l) => {
            const p = progress.get(l.id);
            const open = enrollment && isUnlocked(lessons, progress, l);
            const status = p?.passed ? `✓ ${p.best_score} ball` : open ? "Ochiq" : "Yopiq";
            const body = (
              <div className={`card flex items-center gap-4 !py-4 ${open ? "hover:border-navy-3" : "opacity-70"}`}>
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-display font-semibold ${
                    p?.passed ? "bg-teal text-cream" : open ? "bg-amber text-navy" : "bg-cream-2 text-muted"
                  }`}
                >
                  {l.order_idx}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{l.title}</p>
                  <p className="text-xs text-muted">{l.minutes} daqiqa · vazifa bilan</p>
                </div>
                <span className={`badge ${p?.passed ? "bg-teal/10 text-teal" : "bg-cream-2 text-muted"}`}>{status}</span>
              </div>
            );
            return (
              <li key={l.id}>
                {open ? <Link href={`/kurslar/${slug}/${l.order_idx}`}>{body}</Link> : body}
              </li>
            );
          })}
        </ol>
      </div>

      <aside className="space-y-4">
        <div className="card lg:sticky lg:top-24">
          <p className="font-display text-2xl font-semibold">{course.price ? formatSum(course.price) : "Bepul"}</p>
          <p className="mt-1 text-sm text-muted">{lessons.length} dars · {course.hours} soat · sertifikat</p>
          {course.generates_docs ? (
            <p className="mt-3 rounded-xl bg-amber/15 p-3 text-sm">
              Kurs oxirida sizni <b>sovg‘a</b> kutmoqda. Mazmunini kurs yakunida bilib olasiz.
            </p>
          ) : null}
          <div className="mt-5">
            {!user ? (
              <Link href="/royxat" className="btn btn-primary w-full">Ro‘yxatdan o‘tib boshlash</Link>
            ) : enrollment?.completed_at ? (
              <Link href={`/kurslar/${slug}/yakun`} className="btn btn-accent w-full">Natijalarni ko‘rish</Link>
            ) : enrollment ? (
              <Link href={`/kurslar/${slug}/${firstOpen(lessons, progress)}`} className="btn btn-primary w-full">Davom etish</Link>
            ) : (
              <form action={enrollCourse.bind(null, slug)}>
                <SubmitButton className="btn btn-primary w-full">
                  {course.price && !paid ? "Sotib olish" : "Kursni boshlash"}
                </SubmitButton>
              </form>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}

function firstOpen(lessons: { id: number; order_idx: number }[], progress: Map<number, { passed: number }>) {
  const next = lessons.find((l) => !progress.get(l.id)?.passed);
  return next?.order_idx ?? 1;
}
