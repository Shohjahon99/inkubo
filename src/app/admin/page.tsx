import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { all, get } from "@/lib/db";
import { LEVEL_ORDER, OPPORTUNITY_KINDS, REGIONS, ROLE_LABELS, SECTORS, formatSum, type Role } from "@/lib/constants";
import { addOpportunity, deleteOpportunity, setLessonVideo, setUserRole } from "@/app/actions/admin";
import { SubmitButton } from "@/components/FormBits";
import { ActionForm } from "@/components/ActionForm";
import { createIncubator, setIncubatorQuota } from "@/app/actions/incubator";
import { aiEnabled } from "@/lib/ai";

export const metadata: Metadata = { title: "Admin" };

const count = (sql: string) => get<{ n: number }>(sql)!.n;

export default async function AdminPage() {
  const admin = await requireUser(["admin"]);
  const stats = [
    { label: "Foydalanuvchilar", value: count("SELECT COUNT(*) AS n FROM users") },
    { label: "Kursga yozilganlar", value: count("SELECT COUNT(*) AS n FROM enrollments") },
    { label: "Sertifikatlar", value: count("SELECT COUNT(*) AS n FROM certificates") },
    { label: "Rezidentlar", value: count("SELECT COUNT(*) AS n FROM residency") },
    { label: "AI hujjatlar", value: count("SELECT COUNT(*) AS n FROM documents") },
    { label: "Tushum (demo)", value: formatSum(get<{ s: number | null }>("SELECT SUM(amount) AS s FROM payments WHERE status = 'paid'")!.s ?? 0) },
  ];
  const users = all<{ id: number; name: string; phone: string; role: Role; region: string; created_at: string }>(
    "SELECT id, name, phone, role, region, created_at FROM users ORDER BY id DESC LIMIT 50",
  );
  const incubators = all<{ id: number; name: string; region: string; brand_color: string; plan_quota: number; head: string | null; residents: number; curators: number }>(
    `SELECT i.*, (SELECT name FROM users WHERE incubator_id = i.id AND role = 'incubator' LIMIT 1) AS head,
       (SELECT COUNT(*) FROM residency WHERE incubator_id = i.id) AS residents,
       (SELECT COUNT(*) FROM users WHERE incubator_id = i.id AND role = 'curator') AS curators
     FROM incubators i ORDER BY i.name`,
  );
  const opps = all<{ id: number; kind: string; title: string; deadline: string; region: string }>("SELECT id, kind, title, deadline, region FROM opportunities ORDER BY deadline");
  const lessons = all<{ id: number; course: string; order_idx: number; title: string; video_url: string }>(
    "SELECT l.id, c.title AS course, l.order_idx, l.title, l.video_url FROM lessons l JOIN courses c ON c.id = l.course_id ORDER BY c.order_idx, l.order_idx",
  );

  return (
    <div className="container-page space-y-10 py-10">
      <div>
        <p className="eyebrow">Administrator</p>
        <h1 className="h1 mt-2">Boshqaruv paneli</h1>
        <p className="mt-2 text-sm text-muted">AI holati: {aiEnabled() ? "ulangan (Claude API)" : "demo rejim — ANTHROPIC_API_KEY sozlanmagan"}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {stats.map((s) => (
          <div key={s.label} className="card !p-4">
            <p className="font-display text-2xl font-semibold">{s.value}</p>
            <p className="text-xs text-muted">{s.label}</p>
          </div>
        ))}
      </div>

      <section>
        <h2 className="h2">Foydalanuvchilar</h2>
        <p className="mt-1 text-sm text-muted">Kurator yoki admin tayinlash shu yerda. Rezident maqomi kurator panelidagi ariza orqali beriladi.</p>
        <div className="card mt-4 overflow-x-auto !p-0">
          <table className="w-full text-sm">
            <thead className="bg-cream-2 text-left text-xs text-muted"><tr><th className="p-3">Ism</th><th>Telefon</th><th>Hudud</th><th>Rol</th><th></th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-t border-line">
                  <td className="p-3 font-semibold">{u.name}</td>
                  <td>+{u.phone}</td>
                  <td>{u.region}</td>
                  <td>{ROLE_LABELS[u.role]}</td>
                  <td className="pr-3">
                    {u.id !== admin.id && u.role !== "resident" && u.role !== "incubator" && (
                      <form action={setUserRole.bind(null, u.id)} className="flex justify-end gap-2">
                        <select name="role" defaultValue={u.role} className="input !w-36 !py-1.5" aria-label={`${u.name} roli`}>
                          <option value="student">Tinglovchi</option>
                          <option value="curator">Kurator</option>
                          <option value="admin">Administrator</option>
                        </select>
                        <SubmitButton className="btn btn-ghost !py-1.5">Saqlash</SubmitButton>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[1fr_420px]">
        <div>
          <h2 className="h2">Hamkor inkubatorlar</h2>
          <div className="card mt-4 divide-y divide-line !py-2">
            {incubators.length === 0 && <p className="py-2 text-sm text-muted">Hali inkubator yo‘q.</p>}
            {incubators.map((i) => (
              <div key={i.id} className="flex flex-col gap-2 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                <span>
                  <span className="mr-2 inline-block h-3 w-3 rounded-full align-middle" style={{ background: i.brand_color }} />
                  <b>{i.name}</b>
                  <span className="block text-xs text-muted">{i.region} · rahbar: {i.head ?? "—"} · {i.residents} rezident · {i.curators} kurator</span>
                </span>
                <form action={setIncubatorQuota.bind(null, i.id)} className="flex items-center gap-2">
                  <label className="text-xs text-muted" htmlFor={`q${i.id}`}>Biznes-reja kvotasi/oy</label>
                  <input id={`q${i.id}`} name="plan_quota" type="number" min={0} defaultValue={i.plan_quota} className="input !w-20 !py-1.5" />
                  <SubmitButton className="btn btn-ghost !py-1.5">Saqlash</SubmitButton>
                </form>
              </div>
            ))}
          </div>
        </div>
        <div className="card h-fit">
          <p className="font-semibold">Yangi inkubator ulash</p>
          <ActionForm action={createIncubator} submit="Yaratish" className="mt-3 space-y-3">
            <input name="name" className="input" placeholder="Inkubator nomi" required />
            <select name="region" className="input" defaultValue="" aria-label="Hudud" required>
              <option value="" disabled>Hudud</option>
              {REGIONS.map((r) => <option key={r}>{r}</option>)}
            </select>
            <input name="plan_quota" type="number" min={0} defaultValue={20} className="input" aria-label="Oylik biznes-reja kvotasi" />
            <input name="head_phone" className="input" placeholder="Rahbar telefoni (ro‘yxatdan o‘tgan)" inputMode="tel" required />
          </ActionForm>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[1fr_420px]">
        <div>
          <h2 className="h2">Imkoniyatlar (grant, imtiyoz, tanlov)</h2>
          <ul className="card mt-4 divide-y divide-line !py-2">
            {opps.map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span><span className="badge mr-2 bg-cream-2 text-muted">{OPPORTUNITY_KINDS[o.kind]}</span>{o.title}<span className="ml-2 text-xs text-muted">{o.deadline} · {o.region === "all" ? "barcha hududlar" : o.region}</span></span>
                <form action={deleteOpportunity.bind(null, o.id)}><SubmitButton className="btn btn-ghost !px-2.5 !py-1 text-danger">O‘chirish</SubmitButton></form>
              </li>
            ))}
          </ul>
        </div>
        <form action={addOpportunity} className="card space-y-3">
          <p className="font-semibold">Yangi imkoniyat qo‘shish</p>
          <select name="kind" className="input" aria-label="Turi">{Object.entries(OPPORTUNITY_KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <input name="title" className="input" placeholder="Nomi" required />
          <input name="organization" className="input" placeholder="Tashkilot" required />
          <input name="amount" className="input" placeholder="Summa yoki imtiyoz" />
          <input name="deadline" type="date" className="input" required aria-label="Muddat" />
          <select name="region" className="input" defaultValue="all" aria-label="Hudud"><option value="all">Barcha hududlar</option>{REGIONS.map((r) => <option key={r}>{r}</option>)}</select>
          <input name="sectors" className="input" placeholder={`Sohalar, vergul bilan (${SECTORS.slice(0, 2).join(", ")})`} />
          <select name="min_level" className="input" aria-label="Minimal daraja">{LEVEL_ORDER.map((l) => <option key={l}>{l}</option>)}</select>
          <textarea name="description" rows={3} className="input" placeholder="Shartlar va tavsif" required />
          <input name="url" className="input" placeholder="Rasmiy manba (https://…)" />
          <SubmitButton className="btn btn-primary w-full">Qo‘shish</SubmitButton>
        </form>
      </section>

      <section>
        <h2 className="h2">Dars videolari</h2>
        <p className="mt-1 text-sm text-muted">YouTube (embed) yoki Vimeo player havolasi. Keyingi bosqichda o‘z HLS serverimiz.</p>
        <div className="card mt-4 divide-y divide-line !py-2">
          {lessons.map((l) => (
            <form key={l.id} action={setLessonVideo.bind(null, l.id)} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center">
              <span className="text-sm sm:w-80"><span className="text-muted">{l.course} · {l.order_idx}.</span> {l.title}</span>
              <input name="video_url" defaultValue={l.video_url} className="input flex-1" placeholder="https://www.youtube-nocookie.com/embed/…" aria-label={`${l.title} video havolasi`} />
              <SubmitButton className="btn btn-ghost">Saqlash</SubmitButton>
            </form>
          ))}
        </div>
      </section>
    </div>
  );
}
