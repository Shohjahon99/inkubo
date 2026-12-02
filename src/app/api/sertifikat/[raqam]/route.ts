import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import QRCode from "qrcode";
import { getCertificate } from "@/lib/data";

const NAVY = rgb(0.059, 0.118, 0.227);
const AMBER = rgb(0.949, 0.663, 0.231);
const MUTED = rgb(0.29, 0.333, 0.408);

// Standart PDF shriftlari WinAnsi kodlashda: o'zbekcha belgilarni moslaymiz.
function safe(text: string) {
  return text
    .replace(/[ʻ`]/g, "‘")
    .replace(/[ʼ]/g, "’")
    .replace(/[^\u0000-ÿ‘’“”–—…•]/g, "?");
}

export async function GET(request: Request, ctx: { params: Promise<{ raqam: string }> }) {
  const { raqam } = await ctx.params;
  const cert = getCertificate(raqam);
  if (!cert) return new Response("Sertifikat topilmadi", { status: 404 });

  const base = process.env.INKUBO_BASE_URL ?? new URL(request.url).origin;
  const verifyUrl = `${base}/sertifikat/${cert.number}`;

  const pdf = await PDFDocument.create();
  pdf.setTitle(`Inkubo sertifikati ${cert.number}`);
  const page = pdf.addPage([842, 595]); // A4 landshaft
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const { width, height } = page.getSize();

  page.drawRectangle({ x: 0, y: 0, width, height, color: rgb(0.965, 0.957, 0.933) });
  page.drawRectangle({ x: 24, y: 24, width: width - 48, height: height - 48, borderColor: NAVY, borderWidth: 2 });
  page.drawRectangle({ x: 24, y: height - 96, width: width - 48, height: 72, color: NAVY });
  page.drawText("INKUBO", { x: 56, y: height - 70, size: 24, font: bold, color: AMBER });
  page.drawText(safe("G‘oyadan o‘rta biznesgacha"), { x: 170, y: height - 66, size: 12, font: regular, color: rgb(0.74, 0.78, 0.85) });

  const center = (text: string, y: number, size: number, font = regular, color = NAVY) => {
    const t = safe(text);
    page.drawText(t, { x: (width - font.widthOfTextAtSize(t, size)) / 2, y, size, font, color });
  };

  center("SERTIFIKAT", height - 160, 34, bold);
  center("Ushbu sertifikat shuni tasdiqlaydiki", height - 195, 13, regular, MUTED);
  center(cert.user_name, height - 245, 30, bold);
  page.drawRectangle({ x: width / 2 - 140, y: height - 258, width: 280, height: 2, color: AMBER });
  center(`“${cert.course_title}” kursini muvaffaqiyatli yakunladi`, height - 295, 15);
  center(`Hajmi: ${cert.hours} soat   ·   O‘rtacha ball: ${cert.score}/100`, height - 322, 12, regular, MUTED);

  const issued = new Date(cert.issued_at.replace(" ", "T") + "Z").toLocaleDateString("uz-UZ");
  page.drawText(safe(`Berilgan sana: ${issued}`), { x: 60, y: 90, size: 11, font: regular, color: MUTED });
  page.drawText(safe(`Sertifikat raqami: ${cert.number}`), { x: 60, y: 72, size: 11, font: bold, color: NAVY });
  page.drawText(safe("Haqiqiyligini QR kod yoki raqam orqali tekshiring:"), { x: 60, y: 54, size: 9, font: regular, color: MUTED });
  page.drawText(safe(verifyUrl), { x: 60, y: 42, size: 9, font: regular, color: NAVY });

  const qr = await pdf.embedPng(await QRCode.toBuffer(verifyUrl, { type: "png", margin: 1, width: 300 }));
  page.drawImage(qr, { x: width - 60 - 110, y: 40, width: 110, height: 110 });

  const bytes = await pdf.save();
  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="inkubo-sertifikat-${cert.number}.pdf"`,
    },
  });
}
