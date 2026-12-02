"use client";

import { useActionState } from "react";
import Link from "next/link";
import { submitTask, type TaskState } from "@/app/actions/learn";
import { SubmitButton } from "./FormBits";

export function TaskForm(props: {
  slug: string;
  order: number;
  initialAnswer: string;
  alreadyPassed: boolean;
  lastScore?: number;
  nextOrder: number | null;
}) {
  const [state, action] = useActionState<TaskState, FormData>(submitTask.bind(null, props.slug, props.order), undefined);

  return (
    <div className="mt-5 space-y-4">
      {props.alreadyPassed && !state && (
        <div className="rounded-xl bg-teal/10 p-4 text-sm text-teal">
          Bu vazifa topshirilgan ({props.lastScore} ball). Javobni yaxshilab qayta yuborishingiz mumkin.
          {props.nextOrder && (
            <Link href={`/kurslar/${props.slug}/${props.nextOrder}`} className="ml-2 font-semibold underline">Keyingi dars →</Link>
          )}
        </div>
      )}
      <form action={action} className="space-y-3">
        <label htmlFor="answer" className="sr-only">Javob</label>
        <textarea
          id="answer"
          name="answer"
          rows={8}
          defaultValue={props.initialAnswer}
          className="input min-h-40 leading-relaxed"
          placeholder="Javobingizni shu yerga yozing…"
          required
          minLength={30}
        />
        <SubmitButton className="btn btn-primary" pending="AI baholamoqda…">Javobni topshirish</SubmitButton>
      </form>

      {state?.error && <p role="alert" className="rounded-xl bg-danger/10 p-4 text-sm text-danger">{state.error}</p>}

      {state?.score !== undefined && (
        <div className={`rounded-2xl border p-5 ${state.passed ? "border-teal/40 bg-teal/5" : "border-amber/60 bg-amber/10"}`} aria-live="polite">
          <div className="flex items-baseline gap-3">
            <p className={`font-display text-4xl font-semibold ${state.passed ? "text-teal" : "text-amber-deep"}`}>{state.score}</p>
            <p className="text-sm font-semibold">{state.passed ? "ball — topshirildi!" : "ball — qayta urinib ko‘ring"}</p>
            {state.by === "demo" && <span className="badge bg-cream-2 text-muted">demo baho</span>}
          </div>
          <p className="mt-3 text-sm leading-relaxed">{state.feedback}</p>
          {state.improvements && state.improvements.length > 0 && (
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted">
              {state.improvements.map((s, i) => <li key={i}>{s}</li>)}
            </ul>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            {state.certificate ? (
              <Link href={`/kurslar/${props.slug}/yakun`} className="btn btn-accent">Kurs yakunlandi — natijalarni ochish</Link>
            ) : state.nextOrder ? (
              <Link href={`/kurslar/${props.slug}/${state.nextOrder}`} className="btn btn-primary">Keyingi dars →</Link>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
