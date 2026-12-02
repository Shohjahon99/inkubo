import { AlignmentType, Document, HeadingLevel, Packer, Paragraph, Table, TableCell, TableRow, TextRun, WidthType } from "docx";
import { getCurrentUser } from "@/lib/auth";
import { get } from "@/lib/db";
import type { Doc } from "@/lib/data";
import { canManageResident } from "@/lib/access";

/** Hujjatni DOCX ko'rinishida yuklab berish. Faqat egasi, uning kuratori yoki admin. */
export async function GET(_: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return new Response("Kirish talab qilinadi", { status: 401 });
  const { id } = await ctx.params;
  const doc = get<Doc>("SELECT * FROM documents WHERE id = ?", Number(id));
  if (!doc) return new Response("Topilmadi", { status: 404 });
  if (doc.user_id !== user.id && !canManageResident(user, doc.user_id)) return new Response("Ruxsat yo‘q", { status: 403 });

  const file = new Document({
    creator: "Inkubo",
    title: doc.title,
    styles: { default: { document: { run: { font: "Arial", size: 22 } } } },
    sections: [{ children: [new Paragraph({ text: doc.title, heading: HeadingLevel.TITLE, alignment: AlignmentType.LEFT }), ...markdownToDocx(doc.content)] }],
  });
  const buffer = await Packer.toBuffer(file);
  const name = doc.kind.replace(/[^a-z_]/g, "") || "hujjat";
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "Content-Disposition": `attachment; filename="inkubo-${name}.docx"`,
    },
  });
}

function runs(text: string): TextRun[] {
  return text.split(/(\*\*[^*]+\*\*)/g).filter(Boolean).map((part) =>
    /^\*\*[^*]+\*\*$/.test(part) ? new TextRun({ text: part.slice(2, -2), bold: true }) : new TextRun(part.replace(/[*_]/g, "")),
  );
}

function markdownToDocx(md: string): (Paragraph | Table)[] {
  const out: (Paragraph | Table)[] = [];
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) continue;
    const h = /^(#{1,4})\s+(.*)$/.exec(line);
    if (h) {
      out.push(new Paragraph({ children: runs(h[2]), heading: h[1].length <= 2 ? HeadingLevel.HEADING_1 : HeadingLevel.HEADING_2, spacing: { before: 240, after: 120 } }));
      continue;
    }
    if (line.trim().startsWith("|")) {
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        const cells = lines[i].trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
        if (!cells.every((c) => /^:?-{2,}:?$/.test(c))) rows.push(cells);
        i++;
      }
      i--;
      const cols = Math.max(...rows.map((r) => r.length));
      out.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: rows.map((r, ri) =>
            new TableRow({
              children: Array.from({ length: cols }, (_, ci) =>
                new TableCell({ children: [new Paragraph({ children: ri === 0 ? [new TextRun({ text: r[ci] ?? "", bold: true })] : runs(r[ci] ?? "") })] }),
              ),
            }),
          ),
        }),
      );
      continue;
    }
    const bullet = /^\s*[-*]\s+(.*)$/.exec(line);
    if (bullet) {
      out.push(new Paragraph({ children: runs(bullet[1]), bullet: { level: 0 } }));
      continue;
    }
    const numbered = /^\s*(\d+)[.)]\s+(.*)$/.exec(line);
    if (numbered) {
      out.push(new Paragraph({ children: [new TextRun(`${numbered[1]}. `), ...runs(numbered[2])] }));
      continue;
    }
    out.push(new Paragraph({ children: runs(line.replace(/^>\s?/, "")), spacing: { after: 120 } }));
  }
  return out;
}
