# Inkubo — g‘oyadan o‘rta biznesgacha

Biznes inkubatsiya platformasi: o‘qitish, rezidentlik, kuratorlik va moliyalash bitta biznes profili atrofida.
Ushbu repozitoriy — TZ’ning **1-bosqichi (MVP)**.

## Ishga tushirish

Talab: Node.js 22.5+ (o‘rnatilgan `node:sqlite` uchun), tavsiya — Node 24/26 LTS.

```powershell
npm install
copy .env.example .env.local   # kerak bo‘lsa ANTHROPIC_API_KEY qo‘shing
npm run dev                     # http://localhost:3000
```

Ma’lumotlar bazasi (`data/inkubo.db`) birinchi so‘rovda avtomatik yaratiladi va kurslar, darslar,
namuna imkoniyatlar hamda xodim hisoblari bilan to‘ldiriladi.

### Demo hisoblar (faqat lokal sinov uchun)

| Rol | Telefon | Parol |
| --- | --- | --- |
| Administrator | 998900000001 | `admin-demo-2026` (`INKUBO_ADMIN_PASSWORD`) |
| Kurator | 998900000002 | `kurator-demo-2026` (`INKUBO_CURATOR_PASSWORD`) |
| Hamkor inkubator rahbari | 998900000003 | `inkubator-demo-2026` (`INKUBO_INCUBATOR_PASSWORD`) |
Tinglovchi hisobini `/royxat` sahifasida o‘zingiz yarating.
Ishlab chiqarishda xodim parollarini `.env.local` orqali albatta o‘zgartiring.

## AI (Claude API)

`ANTHROPIC_API_KEY` sozlansa, platforma `claude-opus-5-5` modelidan foydalanadi:

| Funksiya | Fayl | Izoh |
| --- | --- | --- |
| Dars vazifasini baholash (0–100, izoh, maslahatlar) | `src/lib/ai.ts → gradeAnswer` | Structured output (Zod), effort `medium` |
| Yashirin hujjat paketi (6 hujjat) | `generateDocument` | Streaming, effort `high`, server-side fallback yoqilgan |
| Rezidentlik arizasini oldindan baholash | `reviewApplication` | Daraja L0–L3 va xavflar; yakuniy qaror — komissiyada |

Kalit bo‘lmasa yoki xato bo‘lsa, platforma **demo rejim**ga o‘tadi (shablon asosidagi baho va hujjatlar), foydalanuvchiga bu ochiq ko‘rsatiladi.
Rad etilgan so‘rovlar uchun `fallbacks: "default"` (beta `server-side-fallback-2026-07-01`) yoqilgan — kerak bo‘lmasa `ai.ts`’dan olib tashlang.

## MVP’da nima bor

| TZ moduli | Holat | Marshrutlar |
| --- | --- | --- |
| 1. LMS: dars → vazifa → AI baho → keyingi dars ochiladi (70+ ball), 24 soatda 3 urinish | ✅ | `/kurslar`, `/kurslar/[slug]/[dars]` |
| 1. Avtomatik PDF sertifikat + QR + ommaviy tekshiruv | ✅ | `/api/sertifikat/[raqam]`, `/sertifikat/[raqam]` |
| 1. Yashirin AI hujjat paketi (biznes-reja, marketing, SWOT, Lean Canvas, moliya, pitch) + tahrir + DOCX | ✅ | `/kurslar/[slug]/yakun`, `/hujjatlar` |
| 2. Rezidentlik arizasi + 10 savolli kompetensiya testi + AI skoring | ✅ | `/rezidentlik` |
| 2. Kurator paneli: arizalar, qaror, daraja, sog‘liq indikatori, chat, hujjatni “tekshirildi” | ✅ | `/kurator` |
| 2. Rezident kabineti: haftalik check-in, kurator chat | ✅ | `/rezident` |
| 8. To‘lov (Click / Payme / Uzum) | ⚠️ demo | `/tolov/[slug]` |
| 10. Imkoniyatlar radari: profilga moslik %, muddat | ✅ (SMS — keyin) | `/imkoniyatlar` |
| Admin: statistika, rollar, imkoniyatlar CRUD, dars videolari | ✅ | `/admin` |
| 3. Hudud pasporti + AI soha tavsiyasi, oylik limit darajaga qarab | ✅ namuna ma’lumot | `/hudud` |
| 4. Alohida AI biznes-reja (bank / grant / investor / ichki shablon), rezidentga bepul, boshqalarga pullik | ✅ demo to‘lov | `/biznes-reja` |
| 5. Marketplace hub: yagona katalog, komissiyani hisobga olgan narx, AI kartochka, daraja limitlari | ✅ demo sinxron | `/savdo` |
| 6. Yangi YTT/MChJ lidlari: hudud filtri, CRM holatlari, taklif shabloni, 2 xabar limiti, CSV import | ✅ namuna ma’lumot | `/lidlar` |
| 7. Investitsiyaga tayyorlik bali, fond/bank hamkorlar, deal flow | ✅ namuna hamkorlar | `/moliyalash` |
| 9. Raqobatchilar ro‘yxati + AI kunlik/oylik/yillik hisobot | ✅ qo‘lda kiritish | `/raqobat` |
| Hamkor inkubator kabineti: KPI, rezidentlar, kuratorlar, rezident uchun AI biznes-reja (oylik kvota), brending, CSV hisobot; faqat o‘z hududi lidlari va arizalari | ✅ | `/inkubator` |
| Admin: inkubator ulash (rahbar telefoni), kvota | ✅ | `/admin` |

## Tashqi integratsiyalar (shartnoma / API kaliti kerak)

- **InvestRegion API** → `region_stats` jadvalini to‘ldiradi (hozir taxminiy namuna). `INVESTREGION_URL` – sahifadagi havola.
- **Birdarcha / vazirlik API** (idoralararo shartnoma) → `leads` jadvali. Ungacha admin ochiq reyestrdan CSV import qiladi.
- **Uzum, Wildberries, Ozon, Yandex Market** sotuvchi API’lari yoki Robosell kabi hamkor → `product_listings` holati (hozir `demo_active`).
- **Click, Payme, Uzum Bank** merchant API → `payments` (hozir demo).
- **SMS (Eskiz/Playmobile), Telegram bot** → eslatmalar, kirish kodi.
- Raqobatchilarni avtomatik kuzatish – faqat ochiq ma’lumotlar va rasmiy API’lar orqali.
- PostgreSQL’ga ko‘chish, video uchun HLS + suv belgisi, OneID.

## Tuzilma

```
src/lib/        db.ts (SQLite + sxema), seed.ts, auth.ts (sessiya), ai.ts (Claude), data.ts (biznes mantiq), quiz.ts
src/app/actions server action’lar: auth, learn, docs, residency, payment, admin
src/app/        sahifalar (o‘zbekcha marshrutlar)
src/components/ UI komponentlar
```
