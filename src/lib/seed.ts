import type { DatabaseSync } from "node:sqlite";
import { hashPassword } from "./password";

type LessonSeed = {
  title: string;
  minutes: number;
  content: string;
  task: string;
  rubric: string;
  field: string;
};

const START_COURSE: LessonSeed[] = [
  {
    title: "Tadbirkorlik fikrlashi va g‘oya",
    minutes: 12,
    field: "idea",
    content: `## Tadbirkor kim?
Tadbirkor – boshqalar muammo ko‘rgan joyda **imkoniyat** ko‘radigan va uni pulga aylantiradigan odam. Yaxshi g‘oya “ajoyib narsa” emas, balki **aniq odamlarning aniq muammosini** hal qiladigan yechim.

## Yaxshi g‘oyaning 4 belgisi
- **Muammo real**: odamlar unga hozir vaqt yoki pul sarflayapti.
- **Mijoz aniq**: kim sotib olishini bir gapda ayta olasiz.
- **Siz bajara olasiz**: bilim, tajriba yoki resurs bor.
- **Pul oqimi bor**: kim, qancha va qanday to‘lashini tasavvur qila olasiz.

## Amaliy maslahat
G‘oyani “Men [kimga] uchun [qanday muammoni] [qanday yechim] bilan hal qilaman” shaklida yozing. Bu shakl keyingi barcha darslarning poydevori bo‘ladi.`,
    task: "Biznes g‘oyangizni 3–6 gapda yozing: kimga, qanday muammoni, qanday yechim bilan hal qilasiz va nima uchun aynan siz buni qila olasiz?",
    rubric: "Mijoz aniq ko‘rsatilganmi (20); muammo aniq va real (25); yechim tushunarli (25); asoschining ustunligi aytilgan (15); aniqlik va izchillik (15).",
  },
  {
    title: "Mijoz va uning muammosi",
    minutes: 14,
    field: "customer_problem",
    content: `## Mijoz portreti
“Hamma mening mijozim” – eng xavfli javob. Mijozni **yosh, hudud, daromad, kasb, odat** bo‘yicha tasvirlang. B2B bo‘lsa – kompaniya hajmi, soha, qaror qabul qiluvchi shaxs.

## Muammoni tekshirish
Kamida **5 ta potensial mijoz** bilan suhbatlashing. Ularga yechimingizni emas, muammoni so‘rang:
- Bu muammoga oxirgi marta qachon duch keldingiz?
- Hozir uni qanday hal qilyapsiz va bu sizga qanchaga tushyapti?
- Ideal yechim qanday bo‘lardi?

## Signal
Agar odamlar muammoni hal qilish uchun allaqachon pul yoki vaqt sarflayotgan bo‘lsa – bu kuchli signal.`,
    task: "Maqsadli mijozingizni tasvirlang (kim, qayerda, qancha topadi) va u duch keladigan asosiy muammoni yozing. Agar mijozlar bilan suhbatlashgan bo‘lsangiz, ulardan nimani bilib oldingiz?",
    rubric: "Mijoz segmenti aniq va o‘lchanadigan (30); muammo mijoz tilida tasvirlangan (25); hozirgi muqobil yechimlar aytilgan (20); real suhbat yoki dalil keltirilgan (25).",
  },
  {
    title: "Qiymat taklifi",
    minutes: 10,
    field: "value_proposition",
    content: `## Qiymat taklifi nima?
Bu mijoz **nima uchun aynan sizni tanlashi** haqidagi qisqa va'da. U mahsulot xususiyatlari emas, mijoz oladigan **natija**.

## Formula
“[Mijoz] uchun [natija], [muqobildan] farqli o‘laroq [asosiy ustunlik].”

## Misollar
- “Tumandagi kichik do‘konlar uchun ertalabki yetkazib berish – ulgurji bozordan 2 baravar tezroq.”
- “Ish bilan band onalar uchun 30 daqiqada tayyor uy taomi – kafedan arzon va sog‘lomroq.”`,
    task: "Qiymat taklifingizni formula bo‘yicha bitta gapda yozing va mijoz siz bilan nimani yutishini 2–3 ta aniq natija bilan izohlang (vaqt, pul, sifat, qulaylik).",
    rubric: "Formula to‘liq qo‘llangan (25); natija mijoz tomonidan o‘lchanadigan (30); muqobildan farq aniq (30); qisqa va esda qoladigan (15).",
  },
  {
    title: "Bozor va raqobatchilar",
    minutes: 15,
    field: "competitors",
    content: `## Raqobatchi kim?
To‘g‘ridan-to‘g‘ri raqobatchilar – xuddi shu mahsulotni sotadiganlar. Bilvosita – mijoz muammosini boshqa yo‘l bilan hal qiladiganlar (masalan, “hech narsa qilmaslik” ham raqobatchi).

## Qanday tahlil qilish kerak
Kamida 3 ta raqobatchi uchun yozing: **narx, sifat, joylashuv/kanal, kuchli tomon, zaif tomon**. Uzum, Instagram, Telegram va 2GIS – raqobatchilarni topishning eng tez yo‘li.

## Farqlanish
Raqobatda yutish uchun bitta yo‘nalishda aniq ustun bo‘ling: narx, tezlik, sifat, xizmat yoki tor segment.`,
    task: "Kamida 3 ta raqobatchingizni sanab, har biri uchun narx, kuchli va zaif tomonini yozing. So‘ngra siz qaysi jihatda ulardan ustun bo‘lishingizni tushuntiring.",
    rubric: "Kamida 3 ta aniq raqobatchi (25); har biri uchun narx/kuchli/zaif tomon (30); bilvosita raqobat hisobga olingan (15); farqlanish aniq va ishonarli (30).",
  },
  {
    title: "Biznes model va narx",
    minutes: 14,
    field: "revenue_model",
    content: `## Pul qayerdan keladi?
Daromad modellari: bir martalik sotuv, obuna, komissiya, xizmat haqi, ijara, reklama. Ko‘p kichik bizneslar uchun eng oddiy model – **har sotuvdan marja**.

## Narxni belgilash
1. **Tannarx** + kerakli marja.
2. Raqobatchilar narxi.
3. Mijoz uchun qiymat (u qancha tejaydi yoki topadi).
Uchalasini solishtirib, oraliqni tanlang.

## Unit-ekonomika
Bitta sotuvdan qancha foyda qolishini hisoblang: narx – tannarx – yetkazish – komissiya – reklama. Agar bu son manfiy bo‘lsa, masshtab zararni ko‘paytiradi.`,
    task: "Qanday daromad modelidan foydalanasiz? Asosiy mahsulot yoki xizmat narxi, tannarxi va bitta sotuvdan qoladigan foydani taxminiy hisoblab yozing.",
    rubric: "Daromad modeli aniq (20); narx va tannarx raqamda (30); bitta sotuvdan foyda hisoblangan (30); narx raqobat yoki qiymat bilan asoslangan (20).",
  },
  {
    title: "Marketing va savdo kanallari",
    minutes: 13,
    field: "marketing_channels",
    content: `## Mijozga qanday yetib borasiz?
O‘zbekistonda eng samarali kanallar: **Telegram kanal va bot, Instagram, marketplace (Uzum, Wildberries, Ozon), tavsiya (sarafan radio), offline nuqta**.

## Voronka
Ko‘rdi → qiziqdi → yozdi/qo‘ng‘iroq qildi → sotib oldi → qayta keldi. Har bosqichda nechta odam tushib qolishini o‘lchang.

## Birinchi 100 mijoz
Birinchi mijozlar odatda reklamadan emas, **shaxsiy tarmoq, tavsiya va to‘g‘ridan-to‘g‘ri savdo** orqali keladi. Mijoz jalb qilish narxini (CAC) hisoblashni boshidan o‘rganing.`,
    task: "Birinchi 100 mijozni qaysi 2–3 kanal orqali topasiz? Har kanal uchun aniq harakat va taxminiy byudjetni yozing.",
    rubric: "Kanallar mijozga mos (25); har kanal uchun aniq harakat (30); byudjet yoki resurs ko‘rsatilgan (25); natijani o‘lchash usuli (20).",
  },
  {
    title: "Boshlang‘ich xarajatlar va moliya",
    minutes: 16,
    field: "financials",
    content: `## Boshlang‘ich kapital
Bir martalik xarajatlar: jihozlar, ta’mirlash, birinchi tovar, ro‘yxatdan o‘tish, sayt/brend.

## Oylik xarajatlar
Ijara, ish haqi, kommunal, reklama, soliq, kredit to‘lovi.

## Zararsizlik nuqtasi
Oylik doimiy xarajatlar ÷ bitta sotuvdan foyda = oyiga kerakli sotuvlar soni. Shu son real bo‘lmasa, modelni qayta ko‘rib chiqing.

## Moliyalash manbalari
O‘z mablag‘i, oila, imtiyozli kredit, grant, sarmoyador. Har birining narxi va xavfi bor.`,
    task: "Boshlang‘ich kapital (asosiy moddalar bilan), oylik xarajatlar va birinchi 6 oy uchun kutilayotgan oylik savdoni yozing. Pulni qayerdan olishni rejalashtiryapsiz?",
    rubric: "Boshlang‘ich xarajatlar moddalar bo‘yicha (25); oylik xarajatlar (20); savdo prognozi raqamda (25); zararsizlik yoki qoplash muddati (15); moliyalash manbai (15).",
  },
  {
    title: "Jamoa, huquqiy shakl va 90 kunlik reja",
    minutes: 12,
    field: "team_legal",
    content: `## Jamoa
Kim nima uchun javob beradi? Yetishmayotgan ko‘nikmalarni (buxgalteriya, marketing) autsorsing yoki hamkor orqali yoping.

## YTT yoki MChJ?
- **YTT** – tez ochiladi, hisobot oddiy, javobgarlik shaxsiy mol-mulk bilan.
- **MChJ** – hamkorlar bilan ishlash, investor jalb qilish va katta shartnomalar uchun qulay.
Ro‘yxatdan o‘tish birdarcha orqali onlayn amalga oshiriladi.

## 90 kunlik reja
Uchta oy uchun uchta aniq va o‘lchanadigan maqsad qo‘ying: masalan, “1-oy: 10 ta to‘lovchi mijoz”.`,
    task: "Jamoangiz (kim, qanday rol), tanlagan huquqiy shakl (YTT yoki MChJ) va sababini, hamda keyingi 90 kun uchun 3 ta o‘lchanadigan maqsadni yozing.",
    rubric: "Jamoa va rollar (25); huquqiy shakl asoslangan (20); 3 ta o‘lchanadigan maqsad (40); maqsadlar real va izchil (15).",
  },
];

const GROWTH_COURSE: LessonSeed[] = [
  {
    title: "Biznes jarayonlarini tizimlashtirish",
    minutes: 15,
    field: "",
    content: `## Nega tizim kerak?
Egasi bo‘lmasa ishlamaydigan biznes – bu biznes emas, ish joyi. Har takrorlanuvchi jarayonni (buyurtma, yetkazish, to‘lov, shikoyat) **qadam-baqadam yozing**.

## Standart operatsion tartib (SOP)
Har SOP: maqsad, mas’ul, qadamlar, natija va tekshiruv nuqtasi.`,
    task: "Biznesingizdagi eng ko‘p takrorlanadigan bitta jarayonni 5–8 qadamda SOP ko‘rinishida yozing.",
    rubric: "Jarayon aniq tanlangan (20); qadamlar ketma-ket va bajariladigan (40); mas’ul va natija ko‘rsatilgan (25); tekshiruv nuqtasi (15).",
  },
  {
    title: "Moliyaviy boshqaruv va pul oqimi",
    minutes: 15,
    field: "",
    content: `## Foyda ≠ pul
Foydali biznes ham pul oqimi tufayli yopilishi mumkin. Har hafta **kirim, chiqim va qoldiqni** kuzating.

## Oddiy qoidalar
- Shaxsiy va biznes pulini ajrating.
- 2–3 oylik xarajatga teng zaxira yarating.
- Debitorlik qarzini 30 kundan oshirmang.`,
    task: "Oxirgi oy (yoki rejadagi oy) uchun kirim, chiqim va qoldiqni yozing va pul oqimini yaxshilash uchun 2 ta aniq chora taklif qiling.",
    rubric: "Kirim/chiqim raqamda (40); qoldiq hisoblangan (20); choralar aniq va bajariladigan (40).",
  },
];

const OPPORTUNITIES = [
  {
    kind: "grant",
    title: "Namuna: Yoshlar tadbirkorligi uchun boshlang‘ich grant",
    organization: "Namuna tashkilot (admin almashtiradi)",
    amount: "50 mln so‘mgacha",
    days: 25,
    region: "all",
    sectors: "Ishlab chiqarish,Xizmatlar,IT va raqamli",
    min_level: "L0",
    description: "30 yoshgacha bo‘lgan boshlovchi tadbirkorlar uchun. Biznes-reja va taqdimot talab qilinadi. Bu demo yozuv – haqiqiy e’lon bilan almashtiring.",
  },
  {
    kind: "kredit",
    title: "Namuna: Oilaviy tadbirkorlik uchun imtiyozli kredit",
    organization: "Namuna bank (admin almashtiradi)",
    amount: "100 mln so‘mgacha, yillik 14%",
    days: 40,
    region: "all",
    sectors: "Qishloq xo‘jaligi,Ishlab chiqarish,Xizmatlar",
    min_level: "L1",
    description: "Ro‘yxatdan o‘tgan YTT va MChJ’lar uchun. Garov yoki kafillik talab qilinadi. Demo yozuv.",
  },
  {
    kind: "tanlov",
    title: "Namuna: Hududiy startap tanlovi",
    organization: "Namuna inkubator",
    amount: "Akseleratsiya + 30 mln so‘m",
    days: 12,
    region: "Surxondaryo",
    sectors: "IT va raqamli,Ta’lim,Turizm",
    min_level: "L0",
    description: "Hududdagi g‘oya va erta bosqich startaplar uchun pitch tanlovi. Demo yozuv.",
  },
  {
    kind: "imtiyoz",
    title: "Namuna: Kichik sanoat zonasidagi korxonalar uchun soliq imtiyozi",
    organization: "Namuna davlat dasturi",
    amount: "Mulk va yer solig‘idan ozod qilish",
    days: 90,
    region: "all",
    sectors: "Ishlab chiqarish",
    min_level: "L1",
    description: "Kichik sanoat zonalarida faoliyat yurituvchi ishlab chiqaruvchilar uchun. Shartlarni lex.uz’dagi tegishli hujjatdan tekshiring. Demo yozuv.",
  },
  {
    kind: "xorij",
    title: "Namuna: Xorijda tadbirkorlik bo‘yicha qisqa muddatli stajirovka",
    organization: "Namuna xalqaro dastur",
    amount: "To‘liq moliyalashtiriladi",
    days: 35,
    region: "all",
    sectors: "",
    min_level: "L1",
    description: "Faol tadbirkorlar uchun 2 haftalik xalqaro malaka oshirish. Ingliz tili B1 talab qilinadi. Demo yozuv.",
  },
];

export function seed(db: DatabaseSync) {
  const isSeeded = () => (db.prepare("SELECT COUNT(*) AS n FROM courses").get() as { n: number }).n > 0;
  if (isSeeded()) return;

  // Bir nechta jarayon (build worker'lari) bir vaqtda ochsa ham faqat bittasi seed qiladi.
  db.exec("BEGIN IMMEDIATE");
  if (isSeeded()) {
    db.exec("COMMIT");
    return;
  }
  try {
    const insertCourse = db.prepare(
      "INSERT INTO courses (slug, title, description, track, hours, price, generates_docs, order_idx) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    );
    const insertLesson = db.prepare(
      "INSERT INTO lessons (course_id, order_idx, title, minutes, content, task_prompt, rubric, profile_field) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    );

    const c1 = insertCourse.run(
      "goyadan-savdogacha",
      "G‘oyadan birinchi savdogacha",
      "Noldan boshlovchilar uchun asosiy trek. 8 ta dars, har birida amaliy vazifa. Kurs yakunida sertifikat va sizning javoblaringizdan tayyorlangan biznes hujjatlar paketi.",
      "L0 · Boshlovchi",
      8,
      0,
      1,
      1,
    );
    START_COURSE.forEach((l, i) =>
      insertLesson.run(Number(c1.lastInsertRowid), i + 1, l.title, l.minutes, l.content, l.task, l.rubric, l.field),
    );

    const c2 = insertCourse.run(
      "biznesni-tizimlashtirish",
      "Biznesni tizimlashtirish",
      "Faoliyat yuritayotgan kichik biznes uchun: jarayonlar, pul oqimi va boshqaruv. Pullik trek.",
      "L1–L2 · Kichik biznes",
      6,
      290000,
      0,
      2,
    );
    GROWTH_COURSE.forEach((l, i) =>
      insertLesson.run(Number(c2.lastInsertRowid), i + 1, l.title, l.minutes, l.content, l.task, l.rubric, l.field),
    );

    const insertOpp = db.prepare(
      "INSERT INTO opportunities (kind, title, organization, amount, deadline, region, sectors, min_level, description) VALUES (?, ?, ?, ?, date('now', ?), ?, ?, ?, ?)",
    );
    for (const o of OPPORTUNITIES) {
      insertOpp.run(o.kind, o.title, o.organization, o.amount, `+${o.days} days`, o.region, o.sectors, o.min_level, o.description);
    }

    // Boshlang'ich xodim hisoblari. Parollar .env orqali beriladi (.env.example'ga qarang).
    const insertUser = db.prepare(
      "INSERT OR IGNORE INTO users (phone, name, password_hash, role, region) VALUES (?, ?, ?, ?, ?)",
    );
    insertUser.run(
      process.env.INKUBO_ADMIN_PHONE ?? "998900000001",
      "Platforma administratori",
      hashPassword(process.env.INKUBO_ADMIN_PASSWORD ?? "admin-demo-2026"),
      "admin",
      "Toshkent shahri",
    );
    insertUser.run(
      process.env.INKUBO_CURATOR_PHONE ?? "998900000002",
      "Demo kurator",
      hashPassword(process.env.INKUBO_CURATOR_PASSWORD ?? "kurator-demo-2026"),
      "curator",
      "Surxondaryo",
    );

    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
