import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { formatSum } from "@/lib/constants";
import { effectiveLevel, marketplaceLimits } from "@/lib/access";
import { MARKETPLACES } from "@/lib/modules-config";
import { addProduct, aiProductDescription, deleteProduct, publishProduct, unpublishProduct } from "@/app/actions/modules";
import { ActionForm } from "@/components/ActionForm";
import { SubmitButton } from "@/components/FormBits";
import { Markdown } from "@/components/Markdown";

export const metadata: Metadata = { title: "Marketplace hub" };

type Product = { id: number; name: string; description: string; category: string; price: number; cost: number; stock: number; barcode: string };
type Listing = { product_id: number; marketplace: string; commission: number; price: number; status: string; synced_at: string };

export default async function MarketplacePage() {
  const user = await requireUser();
  const level = effectiveLevel(user);
  const limits = marketplaceLimits(level);

  if (!limits) {
    return (
      <div className="container-page max-w-3xl py-16">
        <p className="eyebrow">Modul 5 · Marketplace hub</p>
        <h1 className="h1 mt-2">Bitta mahsulot — to‘rtta marketplace</h1>
        <div className="card mt-6">
          <p>Bu modul <b>L1 va undan yuqori</b> darajadagi rezidentlar uchun ochiladi: Uzum Market, Wildberries, Ozon va Yandex Market’dagi do‘konlarni bitta joydan boshqarish.</p>
          <Link href="/rezidentlik" className="btn btn-primary mt-4">Rezidentlikka ariza</Link>
        </div>
      </div>
    );
  }

  const products = all<Product>("SELECT * FROM products WHERE user_id = ? ORDER BY id DESC", user.id);
  const listings = all<Listing>(
    "SELECT pl.* FROM product_listings pl JOIN products p ON p.id = pl.product_id WHERE p.user_id = ?",
    user.id,
  );
  const byProduct = new Map<number, Listing[]>();
  for (const l of listings) byProduct.set(l.product_id, [...(byProduct.get(l.product_id) ?? []), l]);
  const activeMps = new Set(listings.map((l) => l.marketplace));

  return (
    <div className="container-page space-y-8 py-10">
      <div>
        <p className="eyebrow">Modul 5 · Marketplace hub</p>
        <h1 className="h1 mt-2">Bitta mahsulot — to‘rtta marketplace</h1>
        <p className="mt-2 max-w-3xl text-muted">
          Mahsulotni bir marta qo‘shing, narx komissiyani hisobga olib har bir marketplace uchun avtomatik hisoblanadi (marja saqlanadi).
          <b> Hozir sinxronizatsiya demo rejimida</b>: marketplace API’lari sotuvchi kalitlari yoki hamkor (masalan Robosell) orqali ulanadi.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card"><p className="font-display text-3xl font-semibold">{products.length}{limits.products !== Infinity ? `/${limits.products}` : ""}</p><p className="text-sm text-muted">mahsulot</p></div>
        <div className="card"><p className="font-display text-3xl font-semibold">{activeMps.size}/{limits.marketplaces}</p><p className="text-sm text-muted">faol marketplace (daraja {level})</p></div>
        <div className="card"><p className="font-display text-3xl font-semibold">{listings.length}</p><p className="text-sm text-muted">e’lon (demo)</p></div>
      </div>

      <section className="grid gap-6 lg:grid-cols-[380px_1fr]">
        <div className="card h-fit">
          <h2 className="font-display text-lg font-semibold">Yangi mahsulot</h2>
          <ActionForm action={addProduct} submit="Qo‘shish" className="mt-3 space-y-3">
            <input name="name" className="input" placeholder="Nomi" required />
            <input name="category" className="input" placeholder="Kategoriya" />
            <div className="grid grid-cols-2 gap-2">
              <input name="price" type="number" min={0} className="input" placeholder="Sotuv narxi" required aria-label="Sotuv narxi (so‘m)" />
              <input name="cost" type="number" min={0} className="input" placeholder="Tannarx" aria-label="Tannarx (so‘m)" />
              <input name="stock" type="number" min={0} className="input" placeholder="Qoldiq" aria-label="Qoldiq" />
              <input name="barcode" className="input" placeholder="Shtrix-kod" />
            </div>
            <textarea name="description" rows={3} className="input" placeholder="Qisqa tavsif yoki eslatmalar (AI to‘liq kartochka yozadi)" />
          </ActionForm>
        </div>

        <div className="space-y-4">
          {products.length === 0 && <p className="card text-muted">Hali mahsulot yo‘q.</p>}
          {products.map((p) => {
            const ls = byProduct.get(p.id) ?? [];
            const margin = p.price > 0 && p.cost > 0 ? Math.round(((p.price - p.cost) / p.price) * 100) : null;
            return (
              <article key={p.id} className="card space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-semibold">{p.name}</h3>
                    <p className="text-sm text-muted">{p.category || "kategoriya yo‘q"} · {formatSum(p.price)} · qoldiq {p.stock}{margin !== null ? ` · marja ${margin}%` : ""}</p>
                  </div>
                  <div className="flex gap-2">
                    <form action={aiProductDescription.bind(null, p.id)}><SubmitButton className="btn btn-ghost" pending="AI yozmoqda…">AI kartochka</SubmitButton></form>
                    <form action={deleteProduct.bind(null, p.id)}><SubmitButton className="btn btn-ghost text-danger">O‘chirish</SubmitButton></form>
                  </div>
                </div>
                {p.description && <details className="rounded-xl bg-cream p-3 text-sm"><summary className="cursor-pointer font-semibold">Tavsif</summary><div className="mt-2"><Markdown text={p.description} /></div></details>}

                <form action={publishProduct.bind(null, p.id)} className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {MARKETPLACES.map((m) => {
                    const l = ls.find((x) => x.marketplace === m.id);
                    return (
                      <div key={m.id} className={`rounded-xl border p-3 text-sm ${l ? "border-teal/50 bg-teal/5" : "border-line bg-white"}`}>
                        <label className="flex items-center gap-2 font-semibold">
                          <input type="checkbox" name={`mp_${m.id}`} defaultChecked={Boolean(l)} className="accent-[#0F1E3A]" />
                          {m.name}
                        </label>
                        <label className="mt-2 flex items-center gap-1 text-xs text-muted">
                          Komissiya %
                          <input name={`fee_${m.id}`} type="number" min={0} max={60} step="0.5" defaultValue={l?.commission ?? m.defaultFee} className="input !w-16 !px-2 !py-1 text-xs" />
                        </label>
                        {l && <p className="mt-2 text-xs">Narx: <b>{formatSum(l.price)}</b><br />Holat: faol (demo)</p>}
                      </div>
                    );
                  })}
                  <div className="sm:col-span-2 lg:col-span-4 flex flex-wrap gap-2">
                    <SubmitButton pending="Sinxronlanmoqda…">Tanlanganlarga joylash</SubmitButton>
                    <span className="self-center text-xs text-muted">
                      Komissiya – taxminiy, o‘z shartnomangiz bo‘yicha o‘zgartiring.
                      {limits.marketplaces < MARKETPLACES.length && ` Daraja ${level}: ko‘pi bilan ${limits.marketplaces} ta marketplace (ortiqchasi joylanmaydi).`}
                    </span>
                  </div>
                </form>
                {ls.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {ls.map((l) => (
                      <form key={l.marketplace} action={unpublishProduct.bind(null, p.id, l.marketplace)}>
                        <SubmitButton className="btn btn-ghost !py-1 text-xs">{MARKETPLACES.find((m) => m.id === l.marketplace)?.name} — olib tashlash</SubmitButton>
                      </form>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
