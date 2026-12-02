import type { DatabaseSync } from "node:sqlite";
import { hashPassword } from "./password";

/** TZ 2–3-bosqich modullari uchun jadvallar. Mavjud bazaga ham xavfsiz qo'shiladi (IF NOT EXISTS). */
export const SCHEMA_EXTRAS = `
CREATE TABLE IF NOT EXISTS region_stats (
  region TEXT PRIMARY KEY,
  population_mln REAL NOT NULL,
  key_sectors TEXT NOT NULL,
  opportunities TEXT NOT NULL,
  zones TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT 'namuna'
);
CREATE TABLE IF NOT EXISTS region_advice (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  region TEXT NOT NULL,
  question TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL,
  source TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS plan_orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  template TEXT NOT NULL,
  title TEXT NOT NULL,
  inputs TEXT NOT NULL,
  document_id INTEGER REFERENCES documents(id),
  paid_by TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT '',
  price INTEGER NOT NULL,
  cost INTEGER NOT NULL DEFAULT 0,
  stock INTEGER NOT NULL DEFAULT 0,
  barcode TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS product_listings (
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  marketplace TEXT NOT NULL,
  commission REAL NOT NULL,
  price INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued',
  synced_at TEXT,
  PRIMARY KEY (product_id, marketplace)
);
CREATE TABLE IF NOT EXISTS leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  stir TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  legal_form TEXT NOT NULL,
  activity TEXT NOT NULL,
  region TEXT NOT NULL,
  registered_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new',
  assigned_to INTEGER REFERENCES users(id),
  note TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT 'namuna',
  contacted_count INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS partners (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL,
  name TEXT NOT NULL,
  focus TEXT NOT NULL,
  ticket TEXT NOT NULL,
  min_score INTEGER NOT NULL DEFAULT 70,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS funding_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  partner_id INTEGER NOT NULL REFERENCES partners(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL,
  purpose TEXT NOT NULL,
  readiness INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'sent',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(user_id, partner_id)
);
CREATE TABLE IF NOT EXISTS competitors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  channel TEXT NOT NULL DEFAULT '',
  price_note TEXT NOT NULL DEFAULT '',
  strengths TEXT NOT NULL DEFAULT '',
  weaknesses TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS incubators (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  region TEXT NOT NULL,
  brand_color TEXT NOT NULL DEFAULT '#F2A93B',
  tagline TEXT NOT NULL DEFAULT '',
  plan_quota INTEGER NOT NULL DEFAULT 20,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS competitor_reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  period TEXT NOT NULL,
  content TEXT NOT NULL,
  source TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`;

// Aholi soni – taxminiy, yaxlitlangan; sohalar – umumiy tavsif. InvestRegion API ulanganda almashtiriladi.
const REGIONS: [string, number, string, string, string][] = [
  ["Toshkent shahri", 3.0, "Xizmatlar, IT, savdo, moliya", "Raqamli xizmatlar, B2B autsorsing, ta’lim markazlari, HoReCa", "IT Park"],
  ["Toshkent viloyati", 3.0, "Sanoat, metallurgiya, qurilish materiallari", "Sanoat uchun ehtiyot qismlar, logistika, qadoqlash", "Erkin iqtisodiy zonalar"],
  ["Andijon", 3.4, "Avtomobil sanoati, qishloq xo‘jaligi, to‘qimachilik", "Avtokomponentlar, meva-sabzavotni qayta ishlash", "Kichik sanoat zonalari"],
  ["Buxoro", 2.0, "Turizm, paxta, gaz", "Mehmonxona va gid xizmatlari, hunarmandchilik eksporti", "Turistik zona"],
  ["Farg‘ona", 4.0, "To‘qimachilik, kimyo, qishloq xo‘jaligi", "Tikuvchilik, tayyor kiyim eksporti, marketplace savdosi", "Kichik sanoat zonalari"],
  ["Jizzax", 1.5, "Qishloq xo‘jaligi, qurilish materiallari", "Issiqxonalar, qurilish materiallari, sovuq omborlar", "Erkin iqtisodiy zona"],
  ["Xorazm", 1.9, "Turizm, qishloq xo‘jaligi", "Agroturizm, guruch va poliz mahsulotlarini qayta ishlash", "Turistik zona"],
  ["Namangan", 3.0, "To‘qimachilik, qishloq xo‘jaligi", "Tikuvchilik, meva quritish, onlayn savdo", "Kichik sanoat zonalari"],
  ["Navoiy", 1.1, "Kon sanoati, energetika", "Kon sanoatiga xizmat ko‘rsatish, qurilish, oziq-ovqat", "Erkin iqtisodiy zona"],
  ["Qashqadaryo", 3.6, "Neft-gaz, qishloq xo‘jaligi", "Chorvachilik mahsulotlarini qayta ishlash, servis xizmatlari", "Kichik sanoat zonalari"],
  ["Qoraqalpog‘iston", 2.0, "Qishloq xo‘jaligi, kimyo", "Baliqchilik, qurilish materiallari, logistika", "Erkin iqtisodiy zona"],
  ["Samarqand", 4.2, "Turizm, oziq-ovqat sanoati, qishloq xo‘jaligi", "Turizm xizmatlari, oziq-ovqat ishlab chiqarish, hunarmandchilik", "Turistik zona"],
  ["Sirdaryo", 0.9, "Qishloq xo‘jaligi, energetika", "Agrologistika, issiqxonalar, yem ishlab chiqarish", "Erkin iqtisodiy zona"],
  ["Surxondaryo", 2.9, "Qishloq xo‘jaligi, meva-sabzavot, chegara savdosi", "Erta meva-sabzavot eksporti, sovuq omborlar, Afg‘oniston yo‘nalishi logistikasi", "Erkin iqtisodiy zona (Termiz)"],
];

const LEAD_NAMES = ["Barakali Non", "Yashil Vodiy Agro", "Tez Yetkaz", "Oq Saroy Mebel", "Ilm Ziyo Markazi", "Shirin Meva Eksport", "Mehr Tikuv", "Raqam IT", "Oltin Bug‘doy", "Sog‘lom Sut", "Nur Qurilish", "Ipak Yo‘li Tur", "Smart Savdo", "Bahor Gul", "Mohir Usta"];
const ACTIVITIES = ["Non va un mahsulotlari", "Meva-sabzavot yetishtirish", "Kuryerlik xizmatlari", "Mebel ishlab chiqarish", "Ta’lim xizmatlari", "Meva eksporti", "Tikuvchilik", "Dasturiy ta’minot", "Don yetishtirish", "Sut mahsulotlari", "Qurilish ishlari", "Turizm", "Chakana savdo", "Gulchilik", "Maishiy ta’mirlash"];

/** Mavjud jadvallarga ustun qo'shish (bir necha jarayon bir vaqtda chaqirsa ham xavfsiz). */
function addColumn(db: DatabaseSync, table: string, column: string, ddl: string) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  if (cols.some((c) => c.name === column)) return;
  try {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${ddl}`);
  } catch (e) {
    if (!String(e).includes("duplicate column")) throw e;
  }
}

export function seedExtras(db: DatabaseSync) {
  db.exec(SCHEMA_EXTRAS);
  addColumn(db, "users", "incubator_id", "INTEGER REFERENCES incubators(id)");
  addColumn(db, "residency", "incubator_id", "INTEGER REFERENCES incubators(id)");
  addColumn(db, "plan_orders", "incubator_id", "INTEGER REFERENCES incubators(id)");
  const empty = (t: string) => (db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get() as { n: number }).n === 0;
  if (!empty("region_stats") && !empty("leads") && !empty("partners") && !empty("incubators")) return;

  db.exec("BEGIN IMMEDIATE");
  try {
    if (empty("incubators")) {
      // Namuna hamkor inkubator va uning rahbari; mavjud kurator va hududdagi rezidentlar unga biriktiriladi.
      const inc = db
        .prepare("INSERT INTO incubators (name, region, brand_color, tagline, plan_quota) VALUES (?, ?, ?, ?, ?)")
        .run("Namuna: Surxondaryo biznes inkubatori", "Surxondaryo", "#1F7A70", "Hududiy tadbirkorlarni qo‘llab-quvvatlash markazi", 20);
      const incId = Number(inc.lastInsertRowid);
      db.prepare("INSERT OR IGNORE INTO users (phone, name, password_hash, role, region, incubator_id) VALUES (?, ?, ?, 'incubator', ?, ?)").run(
        process.env.INKUBO_INCUBATOR_PHONE ?? "998900000003",
        "Demo inkubator rahbari",
        hashPassword(process.env.INKUBO_INCUBATOR_PASSWORD ?? "inkubator-demo-2026"),
        "Surxondaryo",
        incId,
      );
      db.prepare("UPDATE users SET incubator_id = ? WHERE role = 'curator' AND region = 'Surxondaryo' AND incubator_id IS NULL").run(incId);
      db.prepare(
        "UPDATE residency SET incubator_id = ? WHERE incubator_id IS NULL AND user_id IN (SELECT id FROM users WHERE region = 'Surxondaryo')",
      ).run(incId);
    }
    if (empty("region_stats")) {
      const ins = db.prepare("INSERT INTO region_stats (region, population_mln, key_sectors, opportunities, zones) VALUES (?, ?, ?, ?, ?)");
      for (const r of REGIONS) ins.run(...r);
    }
    if (empty("leads")) {
      const ins = db.prepare(
        "INSERT INTO leads (stir, name, legal_form, activity, region, registered_at) VALUES (?, ?, ?, ?, ?, datetime('now', ?))",
      );
      for (let i = 0; i < 30; i++) {
        const form = i % 3 === 0 ? "MChJ" : "YTT";
        const name = `${LEAD_NAMES[i % LEAD_NAMES.length]}${form === "MChJ" ? " MChJ" : ""} (namuna)`;
        ins.run(`9${String(10000000 + i * 7919).slice(-8)}`, name, form, ACTIVITIES[i % ACTIVITIES.length], REGIONS[(i * 5) % REGIONS.length][0], `-${i * 7} hours`);
      }
    }
    if (empty("partners")) {
      const ins = db.prepare("INSERT INTO partners (kind, name, focus, ticket, min_score) VALUES (?, ?, ?, ?, ?)");
      ins.run("fond", "Namuna: erta bosqich venchur fondi", "IT, ta’lim, logistika startaplari", "50 000–300 000 $", 75);
      ins.run("fond", "Namuna: biznes-farishtalar klubi", "Pre-seed, har qanday soha", "10 000–50 000 $", 70);
      ins.run("bank", "Namuna: tijorat banki – kichik biznes krediti", "YTT va MChJ, aylanma mablag‘ va asbob-uskuna", "500 mln so‘mgacha", 60);
      ins.run("bank", "Namuna: imtiyozli kredit dasturi", "Boshlovchi tadbirkorlar, oilaviy biznes", "100 mln so‘mgacha", 55);
    }
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
