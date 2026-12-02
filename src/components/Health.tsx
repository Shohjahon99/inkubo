import type { Health } from "@/lib/data";

const COLORS = {
  green: "bg-teal/10 text-teal",
  yellow: "bg-amber/20 text-amber-deep",
  red: "bg-danger/10 text-danger",
};

const DOT = { green: "bg-teal", yellow: "bg-amber", red: "bg-danger" };

export function HealthBadge({ health }: { health: Health }) {
  return (
    <span className={`badge gap-1.5 ${COLORS[health.color]}`}>
      <span className={`h-2 w-2 rounded-full ${DOT[health.color]}`} aria-hidden="true" />
      {health.label}
    </span>
  );
}
