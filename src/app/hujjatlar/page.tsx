import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getUserDocuments } from "@/lib/data";

export const metadata: Metadata = { title: "Hujjatlarim" };

export default async function DocumentsPage() {
  const user = await requireUser();
  const docs = getUserDocuments(user.id);

  return (
    <div className="container-page py-10">
      <p className="eyebrow">Biznes hujjatlar</p>
      <h1 className="h1 mt-2">Hujjatlarim</h1>
      {docs.length === 0 ? (
        <div className="card mt-8 text-muted">
          Hozircha hujjat yo‘q. “G‘oyadan birinchi savdogacha” kursini yakunlang — hujjatlar paketi avtomatik tayyorlanadi.
          <div className="mt-4"><Link href="/kurslar" className="btn btn-primary">Kurslarga o‘tish</Link></div>
        </div>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {docs.map((d) => (
            <div key={d.id} className="card flex flex-col">
              <div className="flex flex-wrap gap-2">
                <span className={`badge ${d.source === "ai" ? "bg-teal/10 text-teal" : "bg-cream-2 text-muted"}`}>{d.source === "ai" ? "AI" : "Demo shablon"}</span>
                {d.reviewed_by && <span className="badge bg-amber/20 text-amber-deep">Kurator tekshirgan</span>}
              </div>
              <h2 className="mt-3 font-display text-lg font-semibold">{d.title}</h2>
              <p className="mt-1 flex-1 text-xs text-muted">{d.created_at.slice(0, 10)}</p>
              <div className="mt-4 flex gap-2">
                <Link href={`/hujjatlar/${d.id}`} className="btn btn-primary">Ochish</Link>
                <a href={`/api/hujjat/${d.id}`} className="btn btn-ghost">DOCX</a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
