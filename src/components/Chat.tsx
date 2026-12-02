import { sendMessage } from "@/app/actions/residency";
import { SubmitButton } from "./FormBits";

type Msg = { id: number; body: string; created_at: string; sender_id: number; sender_name: string; sender_role: string };

export function Chat({ residentId, meId, messages }: { residentId: number; meId: number; messages: Msg[] }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="max-h-96 space-y-2 overflow-y-auto rounded-xl bg-cream p-3">
        {messages.length === 0 && <p className="p-4 text-center text-sm text-muted">Hali xabar yo‘q.</p>}
        {messages.map((m) => {
          const mine = m.sender_id === meId;
          return (
            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm ${mine ? "bg-navy text-cream" : "border border-line bg-paper"}`}>
                <p className={`text-[11px] font-semibold ${mine ? "text-amber" : "text-amber-deep"}`}>{m.sender_name}</p>
                <p className="whitespace-pre-wrap leading-relaxed">{m.body}</p>
                <p className={`mt-1 text-[10px] ${mine ? "text-[#BCC6D8]" : "text-muted"}`}>{m.created_at.slice(0, 16)}</p>
              </div>
            </div>
          );
        })}
      </div>
      <form action={sendMessage.bind(null, residentId)} className="flex gap-2">
        <label htmlFor="body" className="sr-only">Xabar</label>
        <input id="body" name="body" className="input" placeholder="Xabar yozing…" required autoComplete="off" />
        <SubmitButton>Yuborish</SubmitButton>
      </form>
    </div>
  );
}
