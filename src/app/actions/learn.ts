"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { get, run } from "@/lib/db";
import { gradeAnswer, generateDocument } from "@/lib/ai";
import { DOC_KINDS, MAX_ATTEMPTS_BEFORE_CURATOR } from "@/lib/constants";
import {
  completeCourseIfDone,
  enroll,
  getCourse,
  getEnrollment,
  getLessons,
  getProfile,
  getProgress,
  hasPaid,
  isUnlocked,
  markWatched,
  recordSubmission,
  type Lesson,
} from "@/lib/data";

export async function enrollCourse(slug: string) {
  const user = await requireUser();
  const course = getCourse(slug);
  if (!course) redirect("/kurslar");
  if (course.price > 0 && !hasPaid(user.id, course.id)) redirect(`/tolov/${slug}`);
  enroll(user.id, course.id);
  redirect(`/kurslar/${slug}/1`);
}

function loadLesson(slug: string, order: number) {
  const course = getCourse(slug);
  if (!course) return null;
  const lessons = getLessons(course.id);
  const lesson = lessons.find((l) => l.order_idx === order);
  return lesson ? { course, lessons, lesson } : null;
}

export async function markLessonWatched(slug: string, order: number) {
  const user = await requireUser();
  const found = loadLesson(slug, order);
  if (!found || !getEnrollment(user.id, found.course.id)) redirect(`/kurslar/${slug}`);
  markWatched(user.id, found.lesson.id);
  revalidatePath(`/kurslar/${slug}/${order}`);
}

export type TaskState =
  | {
      error?: string;
      score?: number;
      passed?: boolean;
      feedback?: string;
      improvements?: string[];
      by?: string;
      certificate?: string | null;
      nextOrder?: number | null;
    }
  | undefined;

export async function submitTask(slug: string, order: number, _: TaskState, form: FormData): Promise<TaskState> {
  const user = await requireUser();
  const found = loadLesson(slug, order);
  if (!found) return { error: "Dars topilmadi." };
  const { course, lessons, lesson } = found;
  if (!getEnrollment(user.id, course.id)) return { error: "Avval kursga yoziling." };

  const progress = getProgress(user.id, course.id);
  if (!isUnlocked(lessons, progress, lesson)) return { error: "Bu dars hali ochilmagan. Oldingi darsni yakunlang." };
  if (!progress.get(lesson.id)?.watched) return { error: "Vazifadan oldin darsni ko‘rib chiqing." };

  const answer = String(form.get("answer") ?? "").trim();
  if (answer.length < 30) return { error: "Javob juda qisqa. Kamida 2–3 gapda yozing." };
  if (answer.length > 6000) return { error: "Javob 6000 belgidan oshmasin." };

  const recentFails = get<{ n: number }>(
    `SELECT COUNT(*) AS n FROM submissions WHERE user_id = ? AND lesson_id = ? AND passed = 0
     AND created_at >= datetime('now', '-1 day')`,
    user.id,
    lesson.id,
  )!.n;
  if (!progress.get(lesson.id)?.passed && recentFails >= MAX_ATTEMPTS_BEFORE_CURATOR) {
    return {
      error: `Bugun ${MAX_ATTEMPTS_BEFORE_CURATOR} ta urinish bajarildi. Kurator javoblaringizni ko‘rib chiqadi; 24 soatdan keyin qayta topshirishingiz mumkin.`,
    };
  }

  const grade = await gradeAnswer({ lessonTitle: lesson.title, task: lesson.task_prompt, rubric: lesson.rubric, answer });
  recordSubmission({ userId: user.id, lesson, answer, score: grade.score, feedback: grade.feedback, passed: grade.passed, by: grade.by });

  let certificate: string | null = null;
  if (grade.passed) certificate = completeCourseIfDone(user.id, course.id);
  const next = nextLesson(lessons, lesson);

  revalidatePath(`/kurslar/${slug}`, "layout");
  return {
    score: grade.score,
    passed: grade.passed,
    feedback: grade.feedback,
    improvements: grade.improvements,
    by: grade.by,
    certificate,
    nextOrder: grade.passed && next ? next.order_idx : null,
  };
}

function nextLesson(lessons: Lesson[], current: Lesson) {
  return lessons.find((l) => l.order_idx === current.order_idx + 1) ?? null;
}

/** Kurs yakunida yashirin AI hujjat paketini yaratadi. */
export async function generateDocumentPackage(slug: string) {
  const user = await requireUser();
  const course = getCourse(slug);
  if (!course || !course.generates_docs) redirect("/kabinet");
  const enrollment = getEnrollment(user.id, course.id);
  if (!enrollment?.completed_at) redirect(`/kurslar/${slug}`);

  const existing = get<{ n: number }>("SELECT COUNT(*) AS n FROM documents WHERE user_id = ? AND course_id = ?", user.id, course.id)!.n;
  if (existing === 0) {
    const profile = getProfile(user.id);
    const results = await Promise.all(
      DOC_KINDS.map(async (d) => ({
        ...d,
        ...(await generateDocument({ kind: d.kind, title: d.title, ownerName: user.name, region: user.region, profile })),
      })),
    );
    for (const r of results) {
      run(
        "INSERT INTO documents (user_id, course_id, kind, title, content, source) VALUES (?, ?, ?, ?, ?, ?)",
        user.id,
        course.id,
        r.kind,
        r.title,
        r.content,
        r.source,
      );
    }
  }
  redirect("/hujjatlar");
}
