/** Rezidentlik uchun kompetensiya ekspress-testi (TZ 6.1). To'g'ri javob indeksi faqat serverda tekshiriladi. */
export const QUIZ: { q: string; options: string[]; answer: number }[] = [
  {
    q: "Zararsizlik nuqtasi nima?",
    options: ["Daromad xarajatlarni to‘liq qoplaydigan sotuv hajmi", "Eng yuqori foyda nuqtasi", "Soliq to‘lanmaydigan daromad chegarasi", "Kreditni qaytarish sanasi"],
    answer: 0,
  },
  {
    q: "Mahsulot narxi 100 000 so‘m, tannarxi 60 000 so‘m. Marja necha foiz?",
    options: ["60%", "40%", "67%", "100%"],
    answer: 1,
  },
  {
    q: "CAC ko‘rsatkichi nimani bildiradi?",
    options: ["Bitta mijozni jalb qilish narxi", "Oylik aylanma", "Kompaniya kapitali", "Mijozning o‘rtacha cheki"],
    answer: 0,
  },
  {
    q: "Nima uchun foydali biznes ham pul yetishmasligidan yopilishi mumkin?",
    options: ["Foyda va pul oqimi bir xil narsa emas", "Foydali biznes yopilmaydi", "Soliq tufayli har doim", "Faqat kredit sababli"],
    answer: 0,
  },
  {
    q: "MVP (minimal hayotiy mahsulot) nima uchun kerak?",
    options: ["G‘oyani kam xarajat bilan real mijozlarda tekshirish uchun", "Investorga ko‘rsatish uchun yakuniy mahsulot", "Reklama kampaniyasi turi", "Soliq hisobotining shakli"],
    answer: 0,
  },
  {
    q: "Mijoz bilan muammo intervyusida eng to‘g‘ri savol qaysi?",
    options: ["Bu muammoni oxirgi marta qanday hal qildingiz?", "Mahsulotimiz sizga yoqdimi?", "Buni sotib olasizmi?", "Narxni qimmat deb o‘ylaysizmi?"],
    answer: 0,
  },
  {
    q: "YTT va MChJ o‘rtasidagi asosiy farq nimada?",
    options: ["MChJ’da ta’sischilar javobgarligi ulushi bilan cheklangan", "YTT faqat chet elda ochiladi", "MChJ soliq to‘lamaydi", "Farqi yo‘q"],
    answer: 0,
  },
  {
    q: "Qiymat taklifi nimani tasvirlaydi?",
    options: ["Mijoz sizdan oladigan natija va nega aynan sizni tanlashi", "Mahsulot tannarxi", "Kompaniya logotipi", "Xodimlar soni"],
    answer: 0,
  },
  {
    q: "Biznes va shaxsiy pulni ajratishning asosiy foydasi nima?",
    options: ["Biznesning haqiqiy natijasini ko‘rish va nazorat qilish", "Ko‘proq soliq to‘lash", "Bank talab qilmaydi", "Hech qanday foydasi yo‘q"],
    answer: 0,
  },
  {
    q: "Oylik doimiy xarajat 20 mln so‘m, bitta sotuvdan foyda 50 000 so‘m. Zararsizlik uchun oyiga nechta sotuv kerak?",
    options: ["200", "400", "1 000", "40"],
    answer: 1,
  },
];

/** Variantlar har savolda boshqacha tartibda ko'rsatiladi; qiymat – asl indeks, to'g'ri javob mijozga yuborilmaydi. */
export const QUIZ_PUBLIC = QUIZ.map(({ q, options }, i) => {
  const shift = (i * 3 + 1) % options.length;
  const indexed = options.map((label, value) => ({ label, value }));
  return { q, options: [...indexed.slice(shift), ...indexed.slice(0, shift)] };
});

export function scoreQuiz(form: FormData): number {
  let correct = 0;
  QUIZ.forEach((item, i) => {
    if (Number(form.get(`q${i}`)) === item.answer) correct++;
  });
  return Math.round((correct / QUIZ.length) * 100);
}
