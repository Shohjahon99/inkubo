import type { Metadata } from "next";
import { getCertificate } from "@/lib/data";

export const metadata: Metadata = { title: "Sertifikatni tekshirish" };

export default async function VerifyPage({ params }: { params: Promise<{ raqam: string }> }) {
  const { raqam } = await params;
  const cert = getCertificate(raqam);

  return (
    <div className="container-page flex justify-center py-16">
      <div className="card w-full max-w-lg text-center">
        <p className="eyebrow">Sertifikatni tekshirish</p>
        {cert ? (
          <>
            <p className="mt-4 inline-flex rounded-full bg-teal/10 px-4 py-1.5 text-sm font-semibold text-teal">✓ Sertifikat haqiqiy</p>
            <h1 className="h1 mt-4">{cert.user_name}</h1>
            <p className="mt-2 text-muted">“{cert.course_title}” kursini yakunlagan</p>
            <dl className="mt-6 grid grid-cols-3 gap-3 text-sm">
              <div className="rounded-xl bg-cream-2 p-3"><dt className="text-muted">Raqam</dt><dd className="font-semibold break-all">{cert.number}</dd></div>
              <div className="rounded-xl bg-cream-2 p-3"><dt className="text-muted">Ball</dt><dd className="font-semibold">{cert.score}/100</dd></div>
              <div className="rounded-xl bg-cream-2 p-3"><dt className="text-muted">Sana</dt><dd className="font-semibold">{cert.issued_at.slice(0, 10)}</dd></div>
            </dl>
          </>
        ) : (
          <>
            <p className="mt-4 inline-flex rounded-full bg-danger/10 px-4 py-1.5 text-sm font-semibold text-danger">Topilmadi</p>
            <p className="mt-4 text-muted">“{raqam}” raqamli sertifikat Inkubo reyestrida yo‘q. Raqamni tekshirib qayta kiriting.</p>
          </>
        )}
      </div>
    </div>
  );
}
