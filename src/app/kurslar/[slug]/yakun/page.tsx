import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { get } from "@/lib/db";
import { getCourse, getEnrollment } from "@/lib/data";
import { generateDocumentPackage } from "@/app/actions/learn";
import { SubmitButton } from "@/components/FormBits";
import { DOC_KINDS } from "@/lib/constants";

export const metadata = { title: "Kurs yakuni" };

export default async function CompletionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await requireUser();
  const course = getCourse(slug);
  if (!course) notFound();
  const enrollment = getEnrollment(user.id, course.id);
  if (!enrollment?.completed_at) redirect(`/kurslar/${slug}`);
  const cert = get<{ number: string; score: number }>(
    "SELECT number, score FROM certificates WHERE user_id = ? AND course_id = ?",
    user.id,
    course.id,
  );
  const docs = get<{ n: number }>("SELECT COUNT(*) AS n FROM documents WHERE user_id = ? AND course_id = ?", user.id, course.id)!.n;

  return (
    <div className="container-page max-w-3xl space-y-6 py-12">
      <div className="card bg-navy text-center text-cream">
        <p className="eyebrow !text-amber">Tabriklaymiz!</p>
        <h1 className="mt-3 font-display text-3xl font-semibold sm:text-4xl">“{course.title}” kursi yakunlandi</h1>
        {cert && (
          <p className="mt-3 text-[#BCC6D8]">
            O‘rtacha ball: <b className="text-amber">{cert.score}</b> · Sertifikat raqami: <b>{cert.number}</b>
          </p>
        )}
        {cert && (
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <a href={`/api/sertifikat/${cert.number}`} className="btn btn-accent">Sertifikatni yuklab olish (PDF)</a>
            <Link href={`/sertifikat/${cert.number}`} className="btn border border-navy-3 text-cream hover:bg-navy-2">Ommaviy tekshiruv sahifasi</Link>
          </div>
        )}
      </div>

      {course.generates_docs ? (
        <div className="card">
          <p className="eyebrow">Sovg‘a</p>
          <h2 className="h2 mt-2">Sizning biznes hujjatlar paketingiz</h2>
          <p className="mt-2 text-sm text-muted">
            Har dars vazifasidagi javoblaringiz asosida AI quyidagi hujjatlarni tayyorlaydi. Keyin ularni tahrirlashingiz va DOCX formatida yuklab olishingiz mumkin.
          </p>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {DOC_KINDS.map((d) => (
              <li key={d.kind} className="rounded-xl bg-cream-2 px-3 py-2 text-sm font-semibold">{d.title}</li>
            ))}
          </ul>
          <div className="mt-5">
            {docs > 0 ? (
              <Link href="/hujjatlar" className="btn btn-primary">Hujjatlarni ochish</Link>
            ) : (
              <form action={generateDocumentPackage.bind(null, slug)}>
                <SubmitButton className="btn btn-primary" pending="AI hujjatlarni tayyorlamoqda… (1–3 daqiqa)">Hujjatlarni yaratish</SubmitButton>
              </form>
            )}
          </div>
        </div>
      ) : null}

      <div className="card flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-semibold">Keyingi qadam: rezidentlik</h2>
          <p className="text-sm text-muted">Bizda o‘qiganlar uchun qabul tezlashtirilgan — profilingiz allaqachon to‘la.</p>
        </div>
        <Link href="/rezidentlik" className="btn btn-accent">Ariza topshirish</Link>
      </div>
    </div>
  );
}
