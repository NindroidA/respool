import {
  PDFDocument,
  type PDFFont,
  type PDFPage,
  PrintScaling,
  StandardFonts,
  rgb,
} from "pdf-lib";
import QRCode from "qrcode";
import type { LabelFields, LabelSpool } from "@/components/labels/label-types";
import { labelUrl } from "./spool-labels";
import {
  type LabelSheet,
  PAGE,
  labelSpot,
  labelsPerSheet,
} from "./label-sheets";

const PT = 72;
const BLACK = rgb(0, 0, 0);
const GRAY = rgb(0.45, 0.45, 0.45);
const QUIET_MODULES = 4;

export interface SheetOptions {
  sheet: LabelSheet;
  /** Moves everything to correct for the printer, in inches. Positive is right and down. */
  offset: { x: number; y: number };
}

export interface LabelPdfOptions extends SheetOptions {
  spools: LabelSpool[];
  fields: LabelFields;
  baseUrl: string;
  /** How many labels at the top of the first sheet are already used */
  skip: number;
  copies: number;
}

interface Fonts {
  regular: PDFFont;
  bold: PDFFont;
}

export async function buildLabelPdf(options: LabelPdfOptions): Promise<Uint8Array> {
  const { sheet, offset, spools, fields, baseUrl, skip, copies } = options;
  const { doc, fonts } = await newDocument("Spool labels");

  const labels = spools.flatMap((spool) => Array<LabelSpool>(copies).fill(spool));
  labels.forEach((spool, i) => {
    const spot = labelSpot(sheet, skip + i);
    const page = doc.getPages()[spot.page] ?? addPage(doc);
    drawLabel(page, fonts, sheet, spool, fields, labelUrl(baseUrl, spool.shortId), {
      x: (spot.x + offset.x) * PT,
      y: (spot.y + offset.y) * PT,
    });
  });

  return doc.save();
}

/** Label outlines and a ruler, to try on plain paper before using a label sheet */
export async function buildTestPdf({ sheet, offset }: SheetOptions): Promise<Uint8Array> {
  const { doc, fonts } = await newDocument("Label sheet test page");
  const page = addPage(doc);

  for (let i = 0; i < labelsPerSheet(sheet); i++) {
    const spot = labelSpot(sheet, i);
    page.drawRectangle({
      x: (spot.x + offset.x) * PT,
      y: (PAGE.height - spot.y - offset.y - sheet.height) * PT,
      width: sheet.width * PT,
      height: sheet.height * PT,
      borderColor: GRAY,
      borderWidth: 0.5,
    });
  }

  const x = ((PAGE.width - 4) / 2) * PT;
  const y = (PAGE.height - 0.3) * PT;
  page.drawLine({ start: { x, y }, end: { x: x + 4 * PT, y }, thickness: 1, color: BLACK });
  for (let inch = 0; inch <= 4; inch++) {
    page.drawLine({
      start: { x: x + inch * PT, y: y - 4 },
      end: { x: x + inch * PT, y: y + 4 },
      thickness: 1,
      color: BLACK,
    });
  }
  page.drawText("Must measure exactly 4 inches", {
    x: x + 4 * PT + 8,
    y: y - 2.5,
    size: 7,
    font: fonts.regular,
  });

  return doc.save();
}

async function newDocument(title: string): Promise<{ doc: PDFDocument; fonts: Fonts }> {
  const doc = await PDFDocument.create();
  doc.setTitle(title);
  doc.catalog.getOrCreateViewerPreferences().setPrintScaling(PrintScaling.None);
  return {
    doc,
    fonts: {
      regular: await doc.embedFont(StandardFonts.Helvetica),
      bold: await doc.embedFont(StandardFonts.HelveticaBold),
    },
  };
}

function addPage(doc: PDFDocument): PDFPage {
  return doc.addPage([PAGE.width * PT, PAGE.height * PT]);
}

/** QR code on the left, text on the right. `at` is the label's top left corner in points. */
function drawLabel(
  page: PDFPage,
  fonts: Fonts,
  sheet: LabelSheet,
  spool: LabelSpool,
  fields: LabelFields,
  url: string,
  at: { x: number; y: number },
) {
  const height = sheet.height * PT;
  const padding = 0.1 * PT;
  const top = page.getHeight() - at.y;

  const qr = QRCode.create(url, { errorCorrectionLevel: "M" });
  // Whole printer dots at 300 dpi keep the squares even
  const dot = PT / 300;
  const room = Math.min(height - 2 * padding, 0.42 * sheet.width * PT, 1.5 * PT);
  const cell = Math.max(1, Math.floor(room / qr.modules.size / dot)) * dot;
  const qrSize = cell * qr.modules.size;
  const quiet = QUIET_MODULES * cell;
  const qrLeft = at.x + Math.max(padding, quiet);
  page.drawSvgPath(qrPath(qr.modules), {
    x: qrLeft,
    y: top - (height - qrSize) / 2,
    scale: cell,
    color: BLACK,
  });

  const left = qrLeft + qrSize + quiet;
  const width = at.x + sheet.width * PT - padding - left;
  const big = sheet.height > 1;
  const sizes = big
    ? { title: 18, name: 12, small: 9 }
    : { title: 13, name: 9, small: 7 };

  const rows: { height: number; draw: (top: number) => void }[] = [];
  const addText = (text: string, size: number, font: PDFFont, maxLines: number) => {
    for (const line of wrapText(text, font, size, width, maxLines)) {
      rows.push({
        height: size * 1.2,
        draw: (y) => page.drawText(line, { x: left, y: y - size * 0.95, size, font }),
      });
    }
  };
  const addDetails = (details: string[]) => {
    const parts = details.map((detail) => printable(detail, fonts.regular));
    for (const line of packDetails(parts, fonts.regular, sizes.small, width)) {
      addText(line, sizes.small, fonts.regular, 1);
    }
  };

  const title = printable(
    present([fields.spoolNumber && `#${spool.spoolNumber}`, fields.material && spool.material]).join(" "),
    fonts.bold,
  );
  let titleSize = sizes.title;
  while (titleSize > sizes.name && fonts.bold.widthOfTextAtSize(title, titleSize) > width) {
    titleSize -= 0.5;
  }
  addText(title, titleSize, fonts.bold, 1);
  if (fields.name) {
    addText(printable(spool.name, fonts.bold), sizes.name, fonts.bold, big ? 3 : 2);
  }
  addDetails(
    present([fields.brand && spool.brand, fields.colorName && spool.filamentColor?.name]),
  );
  addDetails(printDetails(spool, fields));
  if (fields.colorSwatch) {
    const swatch = big ? { width: 36, height: 10 } : { width: 24, height: 6 };
    rows.push({
      height: swatch.height + 3,
      draw: (y) => drawSwatch(page, spool, { x: left, y: y - swatch.height - 3, ...swatch }),
    });
  }

  // What doesn't fit is left out, so the most important rows come first
  let used = 0;
  const shown = rows.filter((row) => {
    if (used + row.height > height - 2 * padding) return false;
    used += row.height;
    return true;
  });
  let y = top - (height - used) / 2;
  for (const row of shown) {
    row.draw(y);
    y -= row.height;
  }
}

function present(parts: (string | 0 | false | null | undefined)[]): string[] {
  return parts.filter((part): part is string => !!part);
}

function printDetails(spool: LabelSpool, fields: LabelFields): string[] {
  const mass = present([
    fields.currentMass && String(spool.currentMass),
    fields.startingMass && String(spool.startingMass),
  ]).join(" / ");
  return present([
    fields.printTemp && spool.printingTemperature && `${spool.printingTemperature}°C`,
    fields.bedTemp && spool.bedTemperature && `bed ${spool.bedTemperature}°C`,
    fields.diameter && spool.diameter && `${spool.diameter} mm`,
    mass && `${mass} g`,
    fields.box && spool.box?.name,
    fields.cost && spool.cost && `$${(spool.cost / 100).toFixed(2)}`,
  ]);
}

function drawSwatch(
  page: PDFPage,
  spool: LabelSpool,
  box: { x: number; y: number; width: number; height: number },
) {
  page.drawRectangle({ ...box, color: hexColor(spool.color) });
  if (spool.colorSecondary) {
    page.drawRectangle({
      ...box,
      x: box.x + box.width / 2,
      width: box.width / 2,
      color: hexColor(spool.colorSecondary),
    });
  }
  page.drawRectangle({ ...box, borderColor: GRAY, borderWidth: 0.5 });
}

function hexColor(hex: string) {
  const value = /^#[0-9a-f]{6}$/i.test(hex) ? parseInt(hex.slice(1), 16) : 0xffffff;
  return rgb((value >> 16) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255);
}

/** One SVG path, one unit per module. Each run of dark modules in a row is one rectangle. */
function qrPath(modules: { size: number; get: (row: number, col: number) => number | boolean }) {
  let path = "";
  for (let row = 0; row < modules.size; row++) {
    for (let col = 0; col < modules.size; col++) {
      if (!modules.get(row, col)) continue;
      const start = col;
      while (col + 1 < modules.size && modules.get(row, col + 1)) col++;
      path += `M${start} ${row}h${col - start + 1}v1h-${col - start + 1}z`;
    }
  }
  return path;
}

/**
 * The built-in PDF fonts only have Western characters, and drawing any other one throws.
 * Letters lose an accent the font doesn't have. Anything else becomes "?".
 */
export function printable(text: string, font: PDFFont): string {
  const known = new Set(font.getCharacterSet());
  return Array.from(text.normalize("NFC").replace(/\s+/g, " ").trim(), (char) =>
    [char, char.normalize("NFD")[0]].find((c) => known.has(c.codePointAt(0)!)) ?? "?",
  ).join("");
}

/** Joins details with a dot, and starts a new line between two of them, never inside one */
export function packDetails(
  details: string[],
  font: Pick<PDFFont, "widthOfTextAtSize">,
  size: number,
  maxWidth: number,
): string[] {
  const lines: string[] = [];
  for (const detail of details) {
    const longer = `${lines.at(-1)} · ${detail}`;
    if (lines.length > 0 && font.widthOfTextAtSize(longer, size) <= maxWidth) {
      lines[lines.length - 1] = longer;
    } else {
      lines.push(detail);
    }
  }
  return lines;
}

export function wrapText(
  text: string,
  font: Pick<PDFFont, "widthOfTextAtSize">,
  size: number,
  maxWidth: number,
  maxLines: number,
): string[] {
  const fits = (t: string) => font.widthOfTextAtSize(t, size) <= maxWidth;
  const cut = (t: string) => {
    if (fits(t)) return t;
    while (t && !fits(`${t}…`)) t = t.slice(0, -1);
    return `${t.trimEnd()}…`;
  };

  const lines: string[] = [];
  let rest = text;
  while (rest && lines.length < maxLines - 1 && !fits(rest)) {
    let end = rest.length;
    while (end > 0 && !fits(rest.slice(0, end))) end = rest.lastIndexOf(" ", end - 1);
    if (end <= 0) break;
    lines.push(rest.slice(0, end));
    rest = rest.slice(end + 1);
  }
  if (rest) lines.push(cut(rest));
  return lines;
}
