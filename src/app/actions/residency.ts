"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser, type User } from "@/lib/auth";
import { get, run, tx } from "@/lib/db";
import { canManageResident, getIncubator } from "@/lib/access";
import { reviewApplication } from "@/lib/ai";
import { scoreQuiz } from "@/lib/quiz";
import { LEVEL_ORDER, PROFILE_FIELDS, SECTORS, STAFF_ROLES, type Level } from "@/lib/constants";
import { getProfile } from "@/lib/data";

export type AppState = { error?: string } | undefined;

const QUESTIONS = [
  "Biznes nomi yoki g‘oya",
  "Asosiy mahsulot yoki xizmat",
  "Ro‘yxatdan o‘tganmi",
  "STIR (bo‘lsa)",
  "Oylik daromad (mln so‘m)",
  "Xodimlar soni",
  "Mijozlaringiz kim",
  "Qanday yordam kerak",
  "Moliyalash ehtiyoji (mln so‘m)",
  "Tadbirkorlik tajribangiz",
];

export async function submitApplication(_: AppState, form: FormData): Promise<AppState> {
  const user = await requireUser(["student"]);
  if (get("SELECT 1 FROM applications WHERE user_id = ? AND status = 'pending'", user.id)) {
    return { error: "Sizda ko‘rib chiqilayotgan ariza bor." };
  }
  const kind = String(form.get("kind") ?? "");
  if (!["idea", "business", "startup"].includes(kind)) return { error: "Ariza turini tanlang." };
  const sector = String(form.get("sector") ?? "");
  if (!(SECTORS as readonly string[]).includes(sector)) return { error: "Sohani tanlang." };

  const answers: Record<string, string> = { Soha: sector };
  for (const q of QUESTIONS) answers[q] = String(form.get(q) ?? "").trim().slice(0, 2000);
  if (!answers["Biznes nomi yoki g‘oya"] || !answers["Qanday yordam kerak"]) {
    return { error: "Biznes nomi va “Qanday yordam kerak” maydonlarini to‘ldiring." };
  }

  // Inkubo kursini tugatganlar uchun tezlashtirilgan qabul: profil arizaga qo'shiladi.
  const profile = getProfile(user.id);
  const filled = Object.keys(PROFILE_FIELDS).filter((k) => profile[k]);
  if (filled.length) {
    answers["Inkubo Biznes profili"] = filled.map((k) => `${PROFILE_FIELDS[k]}: ${profile[k].slice(0, 400)}`).join("\n");
  }

  const testScore = scoreQuiz(form);
  const review = await reviewApplication({ kind, answers, testScore });
  run(
    "INSERT INTO applications (user_id, kind, answers, test_score, ai_score, ai_level, ai_summary) VALUES (?, ?, ?, ?, ?, ?, ?)",
    user.id,
    kind,
    JSON.stringify(answers),
    testScore,
    review.score,
    review.level,
    review.summary,
  );
  revalidatePath("/rezidentlik");
  redirect("/rezidentlik");
}

/** Xodim tanlay oladigan kurator: admin – istalgan xodim; boshqalar – faqat o'z inkubatori xodimlari. */
function validCurator(staff: User, curatorId: number) {
  const c = get<{ id: number; incubator_id: number | null }>(
    "SELECT id, incubator_id FROM users WHERE id = ? AND role IN ('curator','incubator','admin')",
    curatorId,
  );
  if (!c) return undefined;
  if (staff.role !== "admin" && c.id !== staff.id && c.incubator_id !== staff.incubator_id) return undefined;
  return c;
}

export async function decideApplication(id: number, form: FormData) {
  const staff = await requireUser(STAFF_ROLES);
  const app = get<{ user_id: number; status: string; answers: string; region: string }>(
    "SELECT a.user_id, a.status, a.answers, u.region FROM applications a JOIN users u ON u.id = a.user_id WHERE a.id = ?",
    id,
  );
  if (!app || app.status !== "pending") redirect("/kurator");
  const inc = getIncubator(staff.incubator_id);
  if (staff.role !== "admin" && inc && inc.region !== app.region) redirect("/kurator");
  const decision = String(form.get("decision"));
  const note = String(form.get("note") ?? "").trim().slice(0, 1000);

  if (decision === "approve") {
    const level = String(form.get("level")) as Level;
    if (!LEVEL_ORDER.includes(level)) redirect(`/kurator/ariza/${id}`);
    const curator = validCurator(staff, Number(form.get("curator_id")) || staff.id) ?? { id: staff.id, incubator_id: staff.incubator_id };
    const sector = (JSON.parse(app.answers) as Record<string, string>)["Soha"] ?? "";
    const curatorId = curator.id;
    tx(() => {
      run("UPDATE applications SET status = 'approved', decided_by = ?, decision_note = ?, decided_at = datetime('now') WHERE id = ?", staff.id, note, id);
      run("UPDATE users SET role = 'resident' WHERE id = ? AND role = 'student'", app.user_id);
      run(
        `INSERT INTO residency (user_id, level, curator_id, sector, incubator_id) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET level = excluded.level, curator_id = excluded.curator_id, sector = excluded.sector, incubator_id = excluded.incubator_id`,
        app.user_id,
        level,
        curatorId,
        sector,
        curator.incubator_id ?? staff.incubator_id,
      );
      run(
        "INSERT INTO messages (resident_id, sender_id, body) VALUES (?, ?, ?)",
        app.user_id,
        curatorId,
        `Assalomu alaykum! Inkubo rezidentligiga xush kelibsiz. Men sizning kuratoringizman. Darajangiz: ${level}. ${note}`.trim(),
      );
    });
  } else {
    run("UPDATE applications SET status = 'rejected', decided_by = ?, decision_note = ?, decided_at = datetime('now') WHERE id = ?", staff.id, note, id);
  }
  revalidatePath("/kurator");
  redirect("/kurator");
}

export async function submitCheckin(_: AppState, form: FormData): Promise<AppState> {
  const user = await requireUser(["resident"]);
  const num = (k: string) => Math.max(0, Math.round(Number(String(form.get(k) ?? "").replace(/\s/g, "")) || 0));
  const problem = String(form.get("problem") ?? "").trim().slice(0, 1000);
  const last = get<{ created_at: string }>("SELECT created_at FROM checkins WHERE user_id = ? ORDER BY id DESC LIMIT 1", user.id);
  if (last && Date.now() - new Date(last.created_at + "Z").getTime() < 3 * 864e5) {
    return { error: "Check-in haftasiga bir marta topshiriladi. Keyingisini bir necha kundan keyin yuboring." };
  }
  run(
    "INSERT INTO checkins (user_id, revenue, customers, expenses, problem) VALUES (?, ?, ?, ?, ?)",
    user.id,
    num("revenue"),
    num("customers"),
    num("expenses"),
    problem,
  );
  revalidatePath("/rezident");
  return undefined;
}

export async function sendMessage(residentId: number, form: FormData) {
  const user = await requireUser(["resident", ...STAFF_ROLES]);
  const body = String(form.get("body") ?? "").trim().slice(0, 4000);
  if (!body) return;
  const allowed = (user.role === "resident" && user.id === residentId) || canManageResident(user, residentId);
  if (!allowed) redirect("/kabinet");
  run("INSERT INTO messages (resident_id, sender_id, body) VALUES (?, ?, ?)", residentId, user.id, body);
  revalidatePath(user.role === "resident" ? "/rezident" : `/kurator/rezident/${residentId}`);
}

export async function updateResidency(residentId: number, form: FormData) {
  const staff = await requireUser(STAFF_ROLES);
  if (!canManageResident(staff, residentId)) redirect("/kurator");
  const level = String(form.get("level")) as Level;
  if (LEVEL_ORDER.includes(level)) run("UPDATE residency SET level = ? WHERE user_id = ?", level, residentId);
  // Kuratorni almashtirish – admin va inkubator rahbari (o'z inkubatori doirasida).
  if (staff.role === "admin" || staff.role === "incubator") {
    const curator = validCurator(staff, Number(form.get("curator_id")));
    if (curator) {
      run("UPDATE residency SET curator_id = ?, incubator_id = COALESCE(?, incubator_id) WHERE user_id = ?", curator.id, curator.incubator_id, residentId);
    }
  }
  revalidatePath(`/kurator/rezident/${residentId}`);
}
