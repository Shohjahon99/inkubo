import "server-only";
import { randomBytes } from "node:crypto";
import { all, get, run, tx } from "./db";
import { LEVEL_ORDER, type Level } from "./constants";

export type Course = {
  id: number;
  slug: string;
  title: string;
  description: string;
  track: string;
  hours: number;
  price: number;
  generates_docs: number;
};

export type Lesson = {
  id: number;
  course_id: number;
  order_idx: number;
  title: string;
  video_url: string;
  minutes: number;
  content: string;
  task_prompt: string;
  rubric: string;
  profile_field: string;
};

export type Progress = { lesson_id: number; watched: number; passed: number; best_score: number };

export const getCourses = () => all<Course>("SELECT * FROM courses ORDER BY order_idx");
export const getCourse = (slug: string) => get<Course>("SELECT * FROM courses WHERE slug = ?", slug);
export const getLessons = (courseId: number) =>
  all<Lesson>("SELECT * FROM lessons WHERE course_id = ? ORDER BY order_idx", courseId);

export function getProgress(userId: number, courseId: number): Map<number, Progress> {
  const rows = all<Progress>(
    `SELECT p.lesson_id, p.watched, p.passed, p.best_score FROM lesson_progress p
     JOIN lessons l ON l.id = p.lesson_id WHERE p.user_id = ? AND l.course_id = ?`,
    userId,
    courseId,
  );
  return new Map(rows.map((r) => [r.lesson_id, r]));
}

export function getEnrollment(userId: number, courseId: number) {
  return get<{ started_at: string; completed_at: string | null }>(
    "SELECT started_at, completed_at FROM enrollments WHERE user_id = ? AND course_id = ?",
    userId,
    courseId,
  );
}

export function hasPaid(userId: number, courseId: number) {
  return Boolean(get("SELECT 1 FROM payments WHERE user_id = ? AND course_id = ? AND status = 'paid'", userId, courseId));
}

export function enroll(userId: number, courseId: number) {
  run("INSERT OR IGNORE INTO enrollments (user_id, course_id) VALUES (?, ?)", userId, courseId);
}

/** Dars ochiqmi: birinchi dars yoki oldingi dars topshirilgan bo'lsa. */
export function isUnlocked(lessons: Lesson[], progress: Map<number, Progress>, lesson: Lesson) {
  if (lesson.order_idx === 1) return true;
  const prev = lessons.find((l) => l.order_idx === lesson.order_idx - 1);
  return Boolean(prev && progress.get(prev.id)?.passed);
}

export function markWatched(userId: number, lessonId: number) {
  run(
    `INSERT INTO lesson_progress (user_id, lesson_id, watched) VALUES (?, ?, 1)
     ON CONFLICT(user_id, lesson_id) DO UPDATE SET watched = 1`,
    userId,
    lessonId,
  );
}

export function attemptsCount(userId: number, lessonId: number) {
  return get<{ n: number }>("SELECT COUNT(*) AS n FROM submissions WHERE user_id = ? AND lesson_id = ?", userId, lessonId)!.n;
}

export function recordSubmission(input: {
  userId: number;
  lesson: Lesson;
  answer: string;
  score: number;
  feedback: string;
  passed: boolean;
  by: string;
}) {
  tx(() => {
    run(
      "INSERT INTO submissions (user_id, lesson_id, answer, score, feedback, passed, graded_by) VALUES (?, ?, ?, ?, ?, ?, ?)",
      input.userId,
      input.lesson.id,
      input.answer,
      input.score,
      input.feedback,
      input.passed ? 1 : 0,
      input.by,
    );
    run(
      `INSERT INTO lesson_progress (user_id, lesson_id, watched, passed, best_score) VALUES (?, ?, 1, ?, ?)
       ON CONFLICT(user_id, lesson_id) DO UPDATE SET
         passed = MAX(passed, excluded.passed), best_score = MAX(best_score, excluded.best_score)`,
      input.userId,
      input.lesson.id,
      input.passed ? 1 : 0,
      input.score,
    );
    // Har bir javob Biznes profiliga yoziladi (eng so'nggi variant saqlanadi).
    if (input.lesson.profile_field) {
      run(
        `INSERT INTO profile_fields (user_id, field, value) VALUES (?, ?, ?)
         ON CONFLICT(user_id, field) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`,
        input.userId,
        input.lesson.profile_field,
        input.answer,
      );
    }
  });
}

export function lastSubmission(userId: number, lessonId: number) {
  return get<{ answer: string; score: number; feedback: string; passed: number; created_at: string }>(
    "SELECT answer, score, feedback, passed, created_at FROM submissions WHERE user_id = ? AND lesson_id = ? ORDER BY id DESC LIMIT 1",
    userId,
    lessonId,
  );
}

export function getProfile(userId: number): Record<string, string> {
  const rows = all<{ field: string; value: string }>("SELECT field, value FROM profile_fields WHERE user_id = ?", userId);
  return Object.fromEntries(rows.map((r) => [r.field, r.value]));
}

/** Barcha darslar topshirilgan bo'lsa kursni yakunlaydi va sertifikat beradi. */
export function completeCourseIfDone(userId: number, courseId: number): string | null {
  const lessons = getLessons(courseId);
  const progress = getProgress(userId, courseId);
  const done = lessons.length > 0 && lessons.every((l) => progress.get(l.id)?.passed);
  if (!done) return null;
  const existing = get<{ number: string }>("SELECT number FROM certificates WHERE user_id = ? AND course_id = ?", userId, courseId);
  if (existing) return existing.number;
  const avg = Math.round(lessons.reduce((s, l) => s + (progress.get(l.id)?.best_score ?? 0), 0) / lessons.length);
  const number = `INK-${new Date().getFullYear()}-${randomBytes(4).toString("hex").toUpperCase()}`;
  tx(() => {
    run("UPDATE enrollments SET completed_at = datetime('now') WHERE user_id = ? AND course_id = ?", userId, courseId);
    run("INSERT INTO certificates (number, user_id, course_id, score) VALUES (?, ?, ?, ?)", number, userId, courseId, avg);
  });
  return number;
}

export type Certificate = {
  number: string;
  score: number;
  issued_at: string;
  user_name: string;
  course_title: string;
  hours: number;
  course_slug: string;
};

export function getCertificate(number: string) {
  return get<Certificate>(
    `SELECT c.number, c.score, c.issued_at, u.name AS user_name, co.title AS course_title, co.hours, co.slug AS course_slug
     FROM certificates c JOIN users u ON u.id = c.user_id JOIN courses co ON co.id = c.course_id WHERE c.number = ?`,
    number,
  );
}

export function getUserCertificates(userId: number) {
  return all<Certificate>(
    `SELECT c.number, c.score, c.issued_at, u.name AS user_name, co.title AS course_title, co.hours, co.slug AS course_slug
     FROM certificates c JOIN users u ON u.id = c.user_id JOIN courses co ON co.id = c.course_id WHERE c.user_id = ? ORDER BY c.id DESC`,
    userId,
  );
}

export type Doc = {
  id: number;
  user_id: number;
  course_id: number | null;
  kind: string;
  title: string;
  content: string;
  source: string;
  reviewed_by: number | null;
  created_at: string;
};

export const getUserDocuments = (userId: number) =>
  all<Doc>("SELECT * FROM documents WHERE user_id = ? ORDER BY id", userId);

/* ---------------------------------------------------------------- Rezidentlik */

export type Residency = { user_id: number; level: Level; curator_id: number | null; sector: string; started_at: string };

export const getResidency = (userId: number) => get<Residency>("SELECT * FROM residency WHERE user_id = ?", userId);

export type Checkin = { id: number; revenue: number; customers: number; expenses: number; problem: string; created_at: string };

export const getCheckins = (userId: number) =>
  all<Checkin>("SELECT * FROM checkins WHERE user_id = ? ORDER BY id DESC LIMIT 12", userId);

export type Health = { color: "green" | "yellow" | "red"; label: string };

/** TZ 6.3: 2 hafta check-in yo'q yoki daromad 30%+ tushsa – sariq; 4 hafta yo'q – qizil. */
export function residentHealth(checkins: Checkin[]): Health {
  if (checkins.length === 0) return { color: "yellow", label: "Hali check-in yo‘q" };
  const days = (Date.now() - new Date(checkins[0].created_at + "Z").getTime()) / 864e5;
  if (days > 28) return { color: "red", label: `${Math.floor(days)} kundan beri faol emas` };
  if (days > 14) return { color: "yellow", label: `${Math.floor(days)} kundan beri check-in yo‘q` };
  if (checkins[1] && checkins[1].revenue > 0 && checkins[0].revenue < checkins[1].revenue * 0.7) {
    return { color: "yellow", label: "Daromad 30%+ tushgan" };
  }
  return { color: "green", label: "Barqaror" };
}

export function getMessages(residentId: number) {
  return all<{ id: number; body: string; created_at: string; sender_id: number; sender_name: string; sender_role: string }>(
    `SELECT m.id, m.body, m.created_at, m.sender_id, u.name AS sender_name, u.role AS sender_role
     FROM messages m JOIN users u ON u.id = m.sender_id WHERE m.resident_id = ? ORDER BY m.id`,
    residentId,
  );
}

/* ---------------------------------------------------------------- Imkoniyatlar radari */

export type Opportunity = {
  id: number;
  kind: string;
  title: string;
  organization: string;
  amount: string;
  deadline: string;
  region: string;
  sectors: string;
  min_level: Level;
  description: string;
  url: string;
};

export type Match = { percent: number; missing: string[]; daysLeft: number };

export function matchOpportunity(o: Opportunity, ctx: { region: string; level: Level; sector: string }): Match {
  const missing: string[] = [];
  let percent = 0;
  if (o.region === "all" || o.region === ctx.region) percent += 35;
  else missing.push(`faqat ${o.region} uchun`);
  if (LEVEL_ORDER.indexOf(ctx.level) >= LEVEL_ORDER.indexOf(o.min_level)) percent += 35;
  else missing.push(`kamida ${o.min_level} daraja kerak`);
  const sectors = o.sectors.split(",").map((s) => s.trim()).filter(Boolean);
  if (sectors.length === 0 || (ctx.sector && sectors.includes(ctx.sector))) percent += 30;
  else if (!ctx.sector) {
    percent += 15;
    missing.push("profilda soha ko‘rsatilmagan");
  } else missing.push(`soha: ${sectors.join(", ")}`);
  const daysLeft = Math.ceil((new Date(o.deadline + "T23:59:59").getTime() - Date.now()) / 864e5);
  return { percent, missing, daysLeft };
}

export const getOpenOpportunities = () =>
  all<Opportunity>("SELECT * FROM opportunities WHERE deadline >= date('now') ORDER BY deadline");
