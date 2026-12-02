import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getCourse, getEnrollment, getLessons, getProgress, isUnlocked, lastSubmission } from "@/lib/data";
import { markLessonWatched } from "@/app/actions/learn";
import { Markdown } from "@/components/Markdown";
import { SubmitButton } from "@/components/FormBits";
import { TaskForm } from "@/components/TaskForm";
import { PASS_SCORE } from "@/lib/constants";

export async function generateMetadata({ params }: { params: Promise<{ slug: string; dars: string }> }) {
  const { slug, dars } = await params;
  const course = getCourse(slug);
  const lesson = course ? getLessons(course.id).find((l) => l.order_idx === Number(dars)) : undefined;
  return { title: lesson ? `${dars}-dars: ${lesson.title}` : "Dars" };
}

export default async function LessonPage({ params }: { params: Promise<{ slug: string; dars: string }> }) {
  const { slug, dars } = await params;
  const order = Number(dars);
  const user = await requireUser();
  const course = getCourse(slug);
  if (!course || !Number.isInteger(order)) notFound();
  if (!getEnrollment(user.id, course.id)) redirect(`/kurslar/${slug}`);

  const lessons = getLessons(course.id);
  const lesson = lessons.find((l) => l.order_idx === order);
  if (!lesson) notFound();
  const progress = getProgress(user.id, course.id);
  if (!isUnlocked(lessons, progress, lesson)) redirect(`/kurslar/${slug}`);

  const p = progress.get(lesson.id);
  const last = lastSubmission(user.id, lesson.id);
  const pct = Math.round((lessons.filter((l) => progress.get(l.id)?.passed).length / lessons.length) * 100);

  return (
    <div className="container-page grid gap-8 py-8 lg:grid-cols-[260px_1fr]">
      <aside className="hidden lg:block">
        <Link href={`/kurslar/${slug}`} className="text-sm text-muted hover:underline">← {course.title}</Link>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-cream-2">
          <div className="h-full bg-amber" style={{ width: `${pct}%` }} />
        </div>
        <ol className="mt-4 space-y-1 text-sm">
          {lessons.map((l) => {
            const open = isUnlocked(lessons, progress, l);
            const done = progress.get(l.id)?.passed;
            const cls = `block rounded-lg px-3 py-2 ${l.id === lesson.id ? "bg-navy text-cream" : open ? "hover:bg-cream-2" : "text-muted"}`;
            const label = `${done ? "✓" : l.order_idx + "."} ${l.title}`;
            return <li key={l.id}>{open ? <Link href={`/kurslar/${slug}/${l.order_idx}`} className={cls}>{label}</Link> : <span className={cls}>{label}</span>}</li>;
          })}
        </ol>
      </aside>

      <article className="min-w-0 space-y-6">
        <div>
          <p className="eyebrow">{order}-dars · {lesson.minutes} daqiqa</p>
          <h1 className="h1 mt-2">{lesson.title}</h1>
        </div>

        {lesson.video_url ? (
          <div className="aspect-video overflow-hidden rounded-2xl bg-navy">
            <iframe src={lesson.video_url} title={lesson.title} className="h-full w-full" allow="encrypted-media; picture-in-picture" allowFullScreen />
          </div>
        ) : (
          <div className="flex aspect-video flex-col items-center justify-center rounded-2xl bg-navy p-6 text-center text-cream">
            <p className="font-display text-lg font-semibold">Video tez orada yuklanadi</p>
            <p className="mt-1 max-w-md text-sm text-[#BCC6D8]">Kontent muallifi admin panel orqali video havolasini qo‘shadi. Hozircha dars matnini o‘qing.</p>
          </div>
        )}

        <div className="card">
          <Markdown text={lesson.content} />
          {!p?.watched && (
            <form action={markLessonWatched.bind(null, slug, order)} className="mt-6 border-t border-line pt-5">
              <SubmitButton className="btn btn-accent">Darsni o‘zlashtirdim — vazifani ochish</SubmitButton>
            </form>
          )}
        </div>

        <section className="card border-navy-3">
          <p className="eyebrow">Vazifa</p>
          <p className="mt-2 font-semibold leading-relaxed">{lesson.task_prompt}</p>
          <p className="mt-2 text-xs text-muted">O‘tish bali: {PASS_SCORE}. Javobingiz Biznes profilingizga saqlanadi.</p>
          {p?.watched ? (
            <TaskForm
              slug={slug}
              order={order}
              initialAnswer={last?.answer ?? ""}
              alreadyPassed={Boolean(p?.passed)}
              lastScore={last?.score}
              nextOrder={lessons.some((l) => l.order_idx === order + 1) ? order + 1 : null}
            />
          ) : (
            <p className="mt-4 rounded-xl bg-cream-2 p-4 text-sm text-muted">Vazifa dars o‘zlashtirilgandan keyin ochiladi.</p>
          )}
        </section>
      </article>
    </div>
  );
}
