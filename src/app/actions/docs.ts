"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser, type User } from "@/lib/auth";
import { get, run } from "@/lib/db";
import type { Doc } from "@/lib/data";
import { canManageResident } from "@/lib/access";
import { STAFF_ROLES } from "@/lib/constants";

function canAccess(user: User, doc: Doc) {
  return doc.user_id === user.id || canManageResident(user, doc.user_id);
}

export async function saveDocument(id: number, form: FormData) {
  const user = await requireUser();
  const doc = get<Doc>("SELECT * FROM documents WHERE id = ?", id);
  if (!doc || !canAccess(user, doc)) redirect("/hujjatlar");
  const content = String(form.get("content") ?? "").slice(0, 100_000);
  run("UPDATE documents SET content = ? WHERE id = ?", content, id);
  revalidatePath(`/hujjatlar/${id}`);
  redirect(`/hujjatlar/${id}`);
}

export async function markDocumentReviewed(id: number) {
  const user = await requireUser(STAFF_ROLES);
  const doc = get<Doc>("SELECT * FROM documents WHERE id = ?", id);
  if (!doc || !canAccess(user, doc) || doc.user_id === user.id) redirect("/kurator");
  run("UPDATE documents SET reviewed_by = ? WHERE id = ?", user.id, id);
  revalidatePath(`/hujjatlar/${id}`);
}
