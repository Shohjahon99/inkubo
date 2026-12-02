import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { get } from "@/lib/db";
import type { Doc } from "@/lib/data";
import { canManageResident } from "@/lib/access";
import { Markdown } from "@/components/Markdown";
import { SubmitButton } from "@/components/FormBits";
import { markDocumentReviewed, saveDocument } from "@/app/actions/docs";

export default async function DocumentPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tahrir?: string }>;
}) {
  const { id } = await params;
  const { tahrir } = await searchParams;
  const user = await requireUser();
  const doc = get<Doc & { owner_name: string }>(
    "SELECT d.*, u.name AS owner_name FROM documents d JOIN users u ON u.id = d.user_id WHERE d.id = ?",
    Number(id),
  );
  if (!doc) notFound();
  const isCurator = doc.user_id !== user.id && canManageResident(user, doc.user_id);
  if (doc.user_id !== user.id && !isCurator) notFound();
  const editing = tahrir === "1";

  return (
    <div className="container-page max-w-4xl py-10">
      <Link href={doc.user_id === user.id ? "/hujjatlar" : `/kurator/rezident/${doc.user_id}`} className="text-sm text-muted hover:underline">
        ← Orqaga
      </Link>
      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow">{doc.owner_name}</p>
          <h1 className="h1 mt-1">{doc.title}</h1>
          <div className="mt-2 flex gap-2">
            <span className={`badge ${doc.source === "ai" ? "bg-teal/10 text-teal" : "bg-cream-2 text-muted"}`}>{doc.source === "ai" ? "AI tayyorlagan" : "Demo shablon"}</span>
            {doc.reviewed_by && <span className="badge bg-amber/20 text-amber-deep">Kurator tekshirgan</span>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={`/api/hujjat/${doc.id}`} className="btn btn-ghost">DOCX yuklab olish</a>
          {!editing && <Link href={`/hujjatlar/${doc.id}?tahrir=1`} className="btn btn-primary">Tahrirlash</Link>}
          {isCurator && !doc.reviewed_by && (
            <form action={markDocumentReviewed.bind(null, doc.id)}>
              <SubmitButton className="btn btn-accent">Tekshirildi deb belgilash</SubmitButton>
            </form>
          )}
        </div>
      </div>

      <div className="card mt-6">
        {editing ? (
          <form action={saveDocument.bind(null, doc.id)} className="space-y-3">
            <p className="text-xs text-muted">Markdown: ## sarlavha, - ro‘yxat, **qalin**, | jadval |</p>
            <textarea name="content" defaultValue={doc.content} rows={28} className="input font-mono text-xs leading-relaxed" />
            <div className="flex gap-2">
              <SubmitButton>Saqlash</SubmitButton>
              <Link href={`/hujjatlar/${doc.id}`} className="btn btn-ghost">Bekor qilish</Link>
            </div>
          </form>
        ) : (
          <Markdown text={doc.content} />
        )}
      </div>
      <p className="mt-3 text-xs text-muted">
        AI tavsiyalari yordamchi xarakterga ega va moliyaviy maslahat hisoblanmaydi. Muhim qarorlardan oldin kurator bilan maslahatlashing.
      </p>
    </div>
  );
}
