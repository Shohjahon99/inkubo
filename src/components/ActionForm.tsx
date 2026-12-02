"use client";

import { useActionState, type ReactNode } from "react";
import { FormMessage, SubmitButton } from "./FormBits";

type State = { error?: string; ok?: string } | undefined;

/** Xato/muvaffaqiyat xabarini ko'rsatadigan umumiy forma. */
export function ActionForm({
  action,
  children,
  submit,
  pending,
  className = "space-y-3",
  buttonClass,
}: {
  action: (state: State, form: FormData) => Promise<State>;
  children: ReactNode;
  submit: string;
  pending?: string;
  className?: string;
  buttonClass?: string;
}) {
  const [state, formAction] = useActionState(action, undefined);
  return (
    <form action={formAction} className={className}>
      {children}
      <FormMessage state={state} />
      <SubmitButton className={buttonClass ?? "btn btn-primary"} pending={pending}>{submit}</SubmitButton>
    </form>
  );
}
