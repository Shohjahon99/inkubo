import type { Metadata } from "next";

export const metadata: Metadata = { title: "InvestRegion" };

const URL = process.env.INVESTREGION_URL ?? "https://investregion.vercel.app";

export default function InvestRegionPage() {
  return (
    <div className="container-page flex flex-col gap-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">Hududiy investitsiya platformasi</p>
          <h1 className="h2 mt-1">InvestRegion</h1>
        </div>
        <a href={URL} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
          Yangi oynada ochish ↗
        </a>
      </div>
      <iframe
        src={URL}
        title="InvestRegion — hududiy investitsiya platformasi"
        className="h-[calc(100dvh-13rem)] min-h-[560px] w-full rounded-2xl border border-line bg-white"
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
        referrerPolicy="no-referrer"
      />
    </div>
  );
}
