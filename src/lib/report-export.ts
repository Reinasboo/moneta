import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
export function csvCell(value: unknown) {
  const raw = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}
export function csvRows(rows: unknown[][]) {
  return rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
}
export async function financialReportPdf(title: string, lines: string[]) {
  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  let page = doc.addPage([595, 842]);
  let y = 785;
  const draw = (line: string, size = 10) => {
    if (y < 55) {
      page = doc.addPage([595, 842]);
      y = 785;
    }
    page.drawText(line.replace(/[^\x20-\x7E]/g, "?").slice(0, 105), {
      x: 44,
      y,
      size,
      font: size > 14 ? bold : regular,
      color: rgb(0.12, 0.14, 0.12),
    });
    y -= size > 14 ? 34 : 18;
  };
  draw("MONETA", 24);
  draw(title, 18);
  for (const text of lines) {
    const chunks = text.match(/.{1,100}(?:\s|$)|.{1,100}/g) ?? [""];
    for (const chunk of chunks) draw(chunk);
  }
  return doc.save();
}
