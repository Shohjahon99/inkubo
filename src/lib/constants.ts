export const REGIONS = [
  "Toshkent shahri",
  "Toshkent viloyati",
  "Andijon",
  "Buxoro",
  "Farg‘ona",
  "Jizzax",
  "Xorazm",
  "Namangan",
  "Navoiy",
  "Qashqadaryo",
  "Qoraqalpog‘iston",
  "Samarqand",
  "Sirdaryo",
  "Surxondaryo",
] as const;

export const SECTORS = [
  "Savdo",
  "Ishlab chiqarish",
  "Qishloq xo‘jaligi",
  "Xizmatlar",
  "IT va raqamli",
  "Ta’lim",
  "Turizm",
  "Oziq-ovqat",
  "Qurilish",
  "Tibbiyot",
] as const;

export type Role = "student" | "resident" | "curator" | "incubator" | "admin";

export const ROLE_LABELS: Record<Role, string> = {
  student: "Tinglovchi",
  resident: "Rezident",
  curator: "Kurator",
  incubator: "Inkubator rahbari",
  admin: "Administrator",
};

/** Rezidentlar bilan ishlaydigan xodim rollari. */
export const STAFF_ROLES: Role[] = ["curator", "incubator", "admin"];

export type Level = "L0" | "L1" | "L2" | "L3";

export const LEVELS: Record<Level, { name: string; criteria: string; ratio: string; perks: string }> = {
  L0: {
    name: "G‘oya",
    criteria: "Daromad yo‘q, ro‘yxatdan o‘tmagan",
    ratio: "1 : 40",
    perks: "Kurslar, guruh mashg‘ulotlari, YTT/MChJ ochish yo‘riqnomasi",
  },
  L1: {
    name: "Start",
    criteria: "Ro‘yxatdan o‘tgan, oyiga 30 mln so‘mgacha",
    ratio: "1 : 25",
    perks: "Hududiy ma’lumotlar, grant radari, 1 marketplace",
  },
  L2: {
    name: "O‘sish",
    criteria: "Oyiga 30–200 mln so‘m, 2–10 xodim",
    ratio: "1 : 15",
    perks: "Raqobat tahlili, barcha marketplace, bank krediti yo‘nalishi",
  },
  L3: {
    name: "Masshtab",
    criteria: "200 mln+ so‘m yoki investitsiyaga tayyor startap",
    ratio: "1 : 8",
    perks: "Investorlarga taqdimot, eksport, shaxsiy mentor",
  },
};

export const LEVEL_ORDER: Level[] = ["L0", "L1", "L2", "L3"];

/** Kurs vazifalari yoziladigan Biznes profili maydonlari. */
export const PROFILE_FIELDS: Record<string, string> = {
  idea: "Biznes g‘oyasi",
  customer_problem: "Mijoz va uning muammosi",
  value_proposition: "Qiymat taklifi",
  competitors: "Raqobatchilar va farq",
  revenue_model: "Daromad modeli va narx",
  marketing_channels: "Marketing va savdo kanallari",
  financials: "Boshlang‘ich xarajatlar va moliya",
  team_legal: "Jamoa, huquqiy shakl va 90 kunlik maqsad",
};

export const OPPORTUNITY_KINDS: Record<string, string> = {
  grant: "Grant",
  imtiyoz: "Soliq imtiyozi",
  tanlov: "Tanlov",
  xorij: "Xorijda o‘qish",
  kredit: "Imtiyozli kredit",
};

export const DOC_KINDS = [
  { kind: "biznes_reja", title: "Biznes-reja" },
  { kind: "marketing", title: "Marketing strategiya va 90 kunlik reja" },
  { kind: "swot", title: "SWOT tahlili" },
  { kind: "lean_canvas", title: "Lean Canvas" },
  { kind: "moliya", title: "Moliyaviy model (12 oy)" },
  { kind: "pitch", title: "Pitch deck matni" },
] as const;

/** AI biznes-reja va TEO tayyorlaydigan hamkor platforma (o'z sahifasini iframe'da ochishga ruxsat bermaydi). */
export const TEOAI_URL = "https://teoai.uz";

export const PASS_SCORE = 70;
export const MAX_ATTEMPTS_BEFORE_CURATOR = 3;

export function formatSum(n: number): string {
  return new Intl.NumberFormat("uz-UZ").format(n).replace(/,/g, " ") + " so‘m";
}
