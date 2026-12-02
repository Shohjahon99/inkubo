import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getCourse, hasPaid } from "@/lib/data";
import { formatSum } from "@/lib/constants";
import { payForCourse } from "@/app/actions/payment";
import { SubmitButton } from "@/components/FormBits";

export default async function PaymentPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ xato?: string }> }) {
  const { slug } = await params;
  const { xato } = await searchParams;
  const user = await requireUser();
  const course = getCourse(slug);
  if (!course) notFound();
  if (course.price === 0 || hasPaid(user.id, course.id)) redirect(`/kurslar/${slug}`);

  return (
    <div className="container-page flex justify-center py-16">
      <form action={payForCourse.bind(null, slug)} className="card w-full max-w-md space-y-5">
        <div>
          <Link href={`/kurslar/${slug}`} className="text-sm text-muted hover:underline">← Kursga qaytish</Link>
          <p className="eyebrow mt-4">To‘lov</p>
          <h1 className="h2 mt-1">{course.title}</h1>
          <p className="mt-2 font-display text-3xl font-semibold">{formatSum(course.price)}</p>
        </div>
        <fieldset className="space-y-2">
          <legend className="label">To‘lov usuli</legend>
          {[
            { v: "click", t: "Click" },
            { v: "payme", t: "Payme" },
            { v: "uzum", t: "Uzum Bank" },
          ].map((p, i) => (
            <label key={p.v} className="flex cursor-pointer items-center gap-3 rounded-xl border border-line bg-white px-4 py-3 has-[:checked]:border-navy has-[:checked]:bg-cream-2">
              <input type="radio" name="provider" value={p.v} defaultChecked={i === 0} className="accent-[#0F1E3A]" />
              <span className="font-semibold">{p.t}</span>
            </label>
          ))}
        </fieldset>
        {xato === "live" && <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">Haqiqiy to‘lov tizimi hali ulanmagan.</p>}
        <p className="rounded-xl bg-amber/15 p-3 text-xs">
          Demo rejim: haqiqiy pul yechilmaydi. Click, Payme va Uzum integratsiyasi merchant shartnomasidan keyin ulanadi.
        </p>
        <SubmitButton className="btn btn-primary w-full">To‘lash (demo)</SubmitButton>
      </form>
    </div>
  );
}
