import type { Metadata } from "next";
import Link from "next/link";
import { requireUser, type User } from "@/lib/auth";
import { all } from "@/lib/db";
import { formatSum } from "@/lib/constants";
import { readinessScore } from "@/lib/modules";
import { FUNDING_STATUSES } from "@/lib/modules-config";
import { addPartner, requestFunding, setFundingStatus } from "@/app/actions/modules";
import { ActionForm } from "@/components/ActionForm";
import { SubmitButton } from "@/components/FormBits";

export const metadata: Metadata = { title: "Moliyalash" };

type Partner = { id: number; kind: string; name: string; focus: string; ticket: string; min_score: number };

export default async function FundingPage() {
  const user = await requireUser();
  const partners = all<Partner>("SELECT * FROM partners ORDER BY kind, min_score DESC");
  const isStaff = user.role === "curator" || user.role === "incubator" || user.role === "admin";

  return (
    <div className="container-page space-y-8 py-10">
      <div>
        <p className="eyebrow">Modul 7 · Venchur fondlar va banklar</p>
        <h1 className="h1 mt-2">Investitsiya, kredit va subsidiya</h1>
        <p className="mt-2 max-w-3xl text-muted">
          Tayyorlik bali yetarli bo‘lgan rezidentlar hamkor fond va banklarga bitta paket bilan taqdim etiladi; kurator bitim yopilguncha kuzatadi.
        </p>
      </div>

      {user.role === "resident" && <ResidentView userId={user.id} partners={partners} />}
      {user.role === "student" && (
        <div className="card">
          <p>Moliyalash moduli rezidentlar uchun. Avval rezidentlikka qabul qilining.</p>
          <Link href="/rezidentlik" className="btn btn-primary mt-4">Ariza topshirish</Link>
        </div>
      )}
      {isStaff && <StaffView user={user} />}

      <section>
        <h2 className="h2">Hamkorlar</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {partners.map((p) => (
            <div key={p.id} className="card">
              <span className="badge bg-navy text-cream">{p.kind === "fond" ? "Venchur fond" : "Bank"}</span>
              <p className="mt-2 font-semibold">{p.name}</p>
              <p className="text-sm text-muted">{p.focus} · {p.ticket}</p>
              <p className="mt-1 text-xs text-muted">Minimal tayyorlik bali: {p.min_score}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function ResidentView({ userId, partners }: { userId: number; partners: Partner[] }) {
  const r = readinessScore(userId);
  const requests = all<{ id: number; partner: string; amount: number; status: string; created_at: string }>(
    "SELECT f.id, p.name AS partner, f.amount, f.status, f.created_at FROM funding_requests f JOIN partners p ON p.id = f.partner_id WHERE f.user_id = ? ORDER BY f.id DESC",
    userId,
  );
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
      <div className="card">
        <div className="flex items-baseline gap-3">
          <p className={`font-display text-5xl font-semibold ${r.total >= 70 ? "text-teal" : "text-amber-deep"}`}>{r.total}</p>
          <p className="text-sm text-muted">/100 — investitsiyaga tayyorlik bali{r.total >= 70 ? " (taqdimot ochiq)" : " (70+ kerak)"}</p>
        </div>
        <ul className="mt-5 space-y-3">
          {r.parts.map((p) => (
            <li key={p.label}>
              <div className="flex justify-between text-sm"><span className="font-semibold">{p.label}</span><span>{p.score}/{p.max}</span></div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-cream-2"><div className="h-full bg-amber" style={{ width: `${(p.score / p.max) * 100}%` }} /></div>
              {p.score < p.max && <p className="mt-1 text-xs text-muted">{p.hint}</p>}
            </li>
          ))}
        </ul>
      </div>
      <div className="space-y-4">
        <div className="card">
          <p className="font-semibold">Hamkorga taqdim etish</p>
          <ActionForm action={requestFunding} submit="Yuborish" className="mt-3 space-y-3">
            <select name="partner_id" className="input" aria-label="Hamkor">
              {partners.map((p) => <option key={p.id} value={p.id}>{p.name} (≥{p.min_score})</option>)}
            </select>
            <input name="amount" type="number" min={1} className="input" placeholder="Summa (so‘m)" required aria-label="Summa (so‘m)" />
            <textarea name="purpose" rows={3} className="input" placeholder="Mablag‘ nimaga sarflanadi" required aria-label="Mablag‘ maqsadi" />
          </ActionForm>
          <p className="mt-2 text-xs text-muted">Paket: biznes-reja, moliyaviy model, pitch deck va check-in tarixi kurator orqali yuboriladi.</p>
        </div>
        {requests.length > 0 && (
          <div className="card">
            <p className="font-semibold">Arizalarim</p>
            <ul className="mt-2 divide-y divide-line text-sm">
              {requests.map((q) => (
                <li key={q.id} className="flex justify-between gap-2 py-2"><span>{q.partner}<br /><span className="text-xs text-muted">{formatSum(q.amount)}</span></span><span className="badge h-fit bg-cream-2 text-muted">{FUNDING_STATUSES[q.status]}</span></li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

function StaffView({ user }: { user: User }) {
  const isAdmin = user.role === "admin";
  const scope = isAdmin
    ? { sql: "", args: [] as number[] }
    : user.role === "incubator"
      ? { sql: "WHERE r.incubator_id = ?", args: [user.incubator_id ?? -1] }
      : { sql: "WHERE r.curator_id = ?", args: [user.id] };
  const pipeline = all<{ id: number; resident: string; partner: string; amount: number; readiness: number; status: string; purpose: string; user_id: number }>(
    `SELECT f.id, u.name AS resident, p.name AS partner, f.amount, f.readiness, f.status, f.purpose, f.user_id
     FROM funding_requests f JOIN users u ON u.id = f.user_id JOIN partners p ON p.id = f.partner_id
     LEFT JOIN residency r ON r.user_id = f.user_id ${scope.sql} ORDER BY f.id DESC`,
    ...scope.args,
  );
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <section className="card overflow-x-auto">
        <h2 className="h2">Deal flow</h2>
        {pipeline.length === 0 ? (
          <p className="mt-3 text-sm text-muted">Hali ariza yo‘q.</p>
        ) : (
          <table className="mt-3 w-full text-sm">
            <thead className="text-left text-xs text-muted"><tr><th className="py-2">Rezident</th><th>Hamkor</th><th>Summa</th><th>Ball</th><th>Holat</th></tr></thead>
            <tbody>
              {pipeline.map((p) => (
                <tr key={p.id} className="border-t border-line align-top">
                  <td className="py-2"><Link href={`/kurator/rezident/${p.user_id}`} className="font-semibold underline">{p.resident}</Link><p className="max-w-xs text-xs text-muted">{p.purpose}</p></td>
                  <td>{p.partner}</td>
                  <td>{formatSum(p.amount)}</td>
                  <td>{p.readiness}</td>
                  <td>
                    <form action={setFundingStatus.bind(null, p.id)} className="flex gap-1">
                      <select name="status" defaultValue={p.status} className="input !py-1 text-xs" aria-label="Holat">
                        {Object.entries(FUNDING_STATUSES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                      </select>
                      <SubmitButton className="btn btn-ghost !px-2 !py-1 text-xs">OK</SubmitButton>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      {isAdmin && (
        <form action={addPartner} className="card h-fit space-y-3">
          <p className="font-semibold">Hamkor qo‘shish</p>
          <select name="kind" className="input" aria-label="Turi"><option value="fond">Venchur fond</option><option value="bank">Bank</option></select>
          <input name="name" className="input" placeholder="Nomi" required />
          <input name="focus" className="input" placeholder="Yo‘nalish" />
          <input name="ticket" className="input" placeholder="Chek hajmi / kredit summasi" />
          <input name="min_score" type="number" min={0} max={100} defaultValue={70} className="input" aria-label="Minimal ball" />
          <SubmitButton className="btn btn-primary w-full">Qo‘shish</SubmitButton>
        </form>
      )}
    </div>
  );
}
