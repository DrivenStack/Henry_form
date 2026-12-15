import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { summaryGroups } from "./summary";
import type { AppValues } from "./types";

export interface Audit { signedAt: string; ip: string; userAgent: string; applicationId: string; authorization: string; signatureAck: string; version: string }

/** Application summary PDF. No internal abbreviations appear in this document. */
export async function buildApplicationPdf(v: AppValues, a: Audit): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const script = await doc.embedFont(StandardFonts.TimesRomanBoldItalic); // stand-in for a handwriting font
  const W = 612, H = 792, M = 50;
  let page: PDFPage = doc.addPage([W, H]);
  let y = H - M;
  const navy = rgb(0.06, 0.12, 0.24);

  const ensure = (h: number) => { if (y - h < M) { page = doc.addPage([W, H]); y = H - M; } };
  const wrap = (t: string, f: PDFFont, size: number, width: number) => {
    const lines: string[] = [];
    for (const para of String(t).split("\n")) {
      let line = "";
      for (const w of para.split(/\s+/)) {
        const tryL = line ? line + " " + w : w;
        if (f.widthOfTextAtSize(tryL, size) > width && line) { lines.push(line); line = w; } else line = tryL;
      }
      lines.push(line);
    }
    return lines;
  };
  const clean = (s: string) => s.replace(/[^\x20-\x7E\n]/g, "-");
  const text = (t: string, f: PDFFont, size: number, x = M, width = W - 2 * M, color = navy) => {
    for (const l of wrap(clean(t), f, size, width)) { ensure(size + 4); page.drawText(l, { x, y: y - size, size, font: f, color }); y -= size + 4; }
  };

  try {
    const png = await doc.embedPng(await readFile(path.join(process.cwd(), "public", "yff-logo.png")));
    const s = png.scaleToFit(170, 80);
    page.drawImage(png, { x: (W - s.width) / 2, y: y - s.height, width: s.width, height: s.height });
    y -= s.height + 10;
  } catch { /* logo is optional in the PDF */ }

  text("Funding Application Summary", bold, 18); y -= 4;
  text("Reviewed by My Credit Results LLC, operating YourFinancialFunding.com", font, 10);
  text(`Application ID: ${a.applicationId}`, font, 9); y -= 8;

  for (const g of summaryGroups(v)) {
    ensure(40); y -= 6; text(g.title, bold, 13);
    for (const [k, val] of g.rows) {
      const lines = wrap(clean(val || "-"), font, 10, W - 2 * M - 170);
      ensure(lines.length * 14 + 2);
      page.drawText(clean(k), { x: M, y: y - 10, size: 9, font: bold, color: navy });
      for (const l of lines) { page.drawText(l, { x: M + 170, y: y - 10, size: 10, font, color: navy }); y -= 14; }
    }
  }

  ensure(190); y -= 14; text("Authorization and Electronic Signature", bold, 13);
  text(a.authorization, font, 9); y -= 4; text(a.signatureAck, font, 9); y -= 6;
  ensure(50);
  page.drawText(clean(v.signatureName), { x: M, y: y - 28, size: 26, font: script, color: navy });
  page.drawLine({ start: { x: M, y: y - 34 }, end: { x: M + 300, y: y - 34 }, thickness: 0.7, color: navy });
  y -= 46;
  text(`Signed electronically by ${v.signatureName} on ${a.signedAt}`, font, 9);
  text(`IP address: ${a.ip}`, font, 8); text(`Browser: ${a.userAgent.slice(0, 120)}`, font, 8); text(`Text version: ${a.version}`, font, 8);
  y -= 6;
  text("This application is not an approval. Funding decisions are made by the lender.", font, 9);
  return doc.save();
}
