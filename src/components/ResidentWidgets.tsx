"use client";

import { useActionState } from "react";
import { submitCheckin } from "@/app/actions/residency";
import { FormMessage, SubmitButton } from "./FormBits";

export function CheckinForm() {
  const [state, action] = useActionState(submitCheckin, undefined);
  return (
    <form action={action} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="revenue">Haftalik daromad (so‘m)</label>
          <input id="revenue" name="revenue" type="number" min={0} className="input" required />
        </div>
        <div>
          <label className="label" htmlFor="customers">Mijozlar soni</label>
          <input id="customers" name="customers" type="number" min={0} className="input" required />
        </div>
        <div>
          <label className="label" htmlFor="expenses">Xarajatlar (so‘m)</label>
          <input id="expenses" name="expenses" type="number" min={0} className="input" required />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="problem">Asosiy muammo yoki savol</label>
        <textarea id="problem" name="problem" rows={2} className="input" />
      </div>
      <FormMessage state={state} />
      <SubmitButton>Check-in yuborish</SubmitButton>
    </form>
  );
}
