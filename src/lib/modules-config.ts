/** Mijoz va server uchun umumiy sozlamalar (server-only importsiz). */

// Komissiyalar – taxminiy boshlang'ich qiymat; har bir sotuvchi o'z shartnomasiga ko'ra o'zgartiradi.
export const MARKETPLACES = [
  { id: "uzum", name: "Uzum Market", defaultFee: 15 },
  { id: "wildberries", name: "Wildberries", defaultFee: 20 },
  { id: "ozon", name: "Ozon", defaultFee: 18 },
  { id: "yandex", name: "Yandex Market", defaultFee: 15 },
] as const;

export const PLAN_TEMPLATES = [
  {
    id: "bank",
    name: "Bank krediti uchun",
    instruction: "Bank kredit qo‘mitasi uchun: garov, qaytarish jadvali, DSCR (qarzni qoplash koeffitsiyenti) va pul oqimi jadvaliga alohida e’tibor bering.",
  },
  {
    id: "grant",
    name: "Grant uchun",
    instruction: "Grant beruvchi uchun: ijtimoiy ta’sir (ish o‘rinlari, hudud rivoji), mablag‘ sarflash smetasi va natija ko‘rsatkichlarini batafsil yozing.",
  },
  {
    id: "investor",
    name: "Investor uchun",
    instruction: "Investor uchun: bozor hajmi, o‘sish strategiyasi, unit-ekonomika, so‘ralayotgan investitsiya va undan foydalanish, chiqish (exit) imkoniyatlari.",
  },
  {
    id: "ichki",
    name: "Ichki foydalanish",
    instruction: "Asoschi va jamoa uchun amaliy reja: oyma-oy vazifalar, mas’ullar va KPI’lar.",
  },
] as const;

export const LEAD_STATUSES: Record<string, { label: string; cls: string }> = {
  new: { label: "Yangi", cls: "bg-amber/20 text-amber-deep" },
  contacted: { label: "Aloqa qilindi", cls: "bg-cream-2 text-muted" },
  interested: { label: "Qiziqdi", cls: "bg-teal/10 text-teal" },
  resident: { label: "Rezident bo‘ldi", cls: "bg-navy text-cream" },
  declined: { label: "Rad etdi", cls: "bg-danger/10 text-danger" },
};

export const FUNDING_STATUSES: Record<string, string> = {
  sent: "Yuborildi",
  meeting: "Uchrashuv",
  due_diligence: "Tekshiruv",
  funded: "Moliyalashtirildi",
  declined: "Rad etildi",
};

/** Faoliyat turiga qarab inkubator taklif qilishi mumkin bo'lgan xizmatlar (soddalashtirilgan qoida). */
export function suggestServices(activity: string): string[] {
  const a = activity.toLowerCase();
  const out = ["Bepul 30 kunlik boshlang‘ich paket", "Buxgalteriya va soliq maslahati"];
  if (/savdo|eksport|tikuv|mebel|non|sut|meva/.test(a)) out.push("Marketplace’ga chiqish");
  if (/eksport|qishloq|don|meva|gul/.test(a)) out.push("Imtiyozli kredit va subsidiya");
  if (/it|dastur|ta’lim|turizm/.test(a)) out.push("Grant va tanlovlar radari");
  out.push("AI biznes-reja");
  return out;
}
