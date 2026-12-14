import "server-only";

import { PDFDocument, rgb, StandardFonts, type PDFFont } from "pdf-lib";

import { brand } from "@/config/brand";
import { formatDate } from "@/lib/format";

/** The built-in PDF fonts only cover Latin-1, so other characters become "?". */
const printable = (text: string) => text.replace(/[^\x20-\x7e\xa0-\xff]/g, "?");

export async function certificatePdf(input: {
  learner: string;
  course: string;
  instructor: string;
  completedAt: string;
}): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([842, 595]);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const red = rgb(0.77, 0.07, 0.18);
  const ink = rgb(0.12, 0.1, 0.11);

  const centre = (text: string, y: number, size: number, font: PDFFont, color = ink) => {
    const value = printable(text);
    // Long course titles shrink to stay inside the frame.
    const fitted = Math.min(size, (size * 740) / font.widthOfTextAtSize(value, size));
    page.drawText(value, {
      x: (842 - font.widthOfTextAtSize(value, fitted)) / 2,
      y,
      size: fitted,
      font,
      color,
    });
  };

  page.drawRectangle({ x: 24, y: 24, width: 794, height: 547, borderColor: red, borderWidth: 3 });
  centre(brand.name, 500, 28, bold, red);
  centre("Certificate of completion", 430, 34, bold);
  centre("This certifies that", 375, 14, regular);
  centre(input.learner, 325, 38, bold);
  centre("completed the course", 285, 14, regular);
  centre(input.course, 240, 24, bold);
  centre(`Taught by ${input.instructor}`, 205, 13, regular);
  centre(`Completed on ${formatDate(input.completedAt)}`, 90, 13, regular);
  return pdf.save();
}
