import { afterEach, describe, it, expect, vi } from "vitest";
import { PDFDocument, PDFPage, PrintScaling, StandardFonts } from "pdf-lib";
import QRCode from "qrcode";
import { DEFAULT_LABEL_FIELDS, type LabelSpool } from "@/components/labels/label-types";
import { LABEL_SHEETS } from "./label-sheets";
import { buildLabelPdf, buildTestPdf, packDetails, printable, wrapText } from "./label-pdf";

const spool: LabelSpool = {
  id: "spool-1",
  shortId: "k3j9x0ab",
  spoolNumber: 12,
  name: "Galaxy Black",
  brand: "Prusament",
  material: "PETG",
  color: "#1a1a2e",
  colorSecondary: null,
  currentMass: 850,
  startingMass: 1000,
  diameter: 1.75,
  printingTemperature: 240,
  bedTemperature: 80,
  cost: 2999,
  box: { name: "Dry box 1" },
  filamentColor: { name: "Black", category: "Basic" },
};

const build = (change: Partial<Parameters<typeof buildLabelPdf>[0]> = {}) =>
  buildLabelPdf({
    sheet: LABEL_SHEETS["5160"],
    offset: { x: 0, y: 0 },
    spools: [spool],
    fields: DEFAULT_LABEL_FIELDS,
    baseUrl: "https://respool.example",
    skip: 0,
    copies: 1,
    ...change,
  }).then((bytes) => PDFDocument.load(bytes));

const texts = () => {
  const drawText = vi.spyOn(PDFPage.prototype, "drawText");
  return () => drawText.mock.calls.map(([text]) => text);
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("buildLabelPdf", () => {
  it("makes US Letter pages", async () => {
    const doc = await build();
    expect(doc.getPageCount()).toBe(1);
    expect(doc.getPage(0).getSize()).toEqual({ width: 612, height: 792 });
  });

  it("continues on a new sheet, counting used labels and copies", async () => {
    expect((await build({ skip: 29 })).getPageCount()).toBe(1);
    expect((await build({ skip: 29, copies: 2 })).getPageCount()).toBe(2);
    expect((await build({ spools: Array(31).fill(spool) })).getPageCount()).toBe(2);
  });

  it("asks the viewer to print at 100% scale", async () => {
    const doc = await build();
    expect(doc.catalog.getViewerPreferences()?.getPrintScaling()).toBe(PrintScaling.None);
  });

  it("puts the spool's address in the QR code", async () => {
    const create = vi.spyOn(QRCode, "create");
    await build();
    expect(create.mock.calls.map(([url]) => url)).toEqual([
      "https://respool.example/s/k3j9x0ab",
    ]);
  });

  it("draws the QR code inside its label, and moves it right and down", async () => {
    const drawQr = vi.spyOn(PDFPage.prototype, "drawSvgPath");
    // The fifth label is in the second row and column
    await build({ skip: 4 });
    await build({ skip: 4, offset: { x: 0.1, y: 0.2 } });
    const [at, moved] = drawQr.mock.calls.map(([, options]) => options as { x: number; y: number });
    const label = { left: 2.9375 * 72, top: (11 - 1.5) * 72 };
    expect(at.x).toBeGreaterThan(label.left);
    expect(at.x).toBeLessThan(label.left + 0.2 * 72);
    expect(at.y).toBeLessThan(label.top);
    expect(at.y).toBeGreaterThan(label.top - 0.2 * 72);
    // PDF pages count up from the bottom
    expect(moved.x - at.x).toBeCloseTo(0.1 * 72);
    expect(moved.y - at.y).toBeCloseTo(-0.2 * 72);
  });

  it("prints the fields that are switched on", async () => {
    const drawn = texts();
    await build();
    expect(drawn()).toEqual(["#12 PETG", "Galaxy Black", "Prusament", "240°C · 850 g"]);
  });

  it("leaves out the fields that are switched off", async () => {
    const drawn = texts();
    await build({ fields: { ...DEFAULT_LABEL_FIELDS, name: false, currentMass: false } });
    expect(drawn()).toEqual(["#12 PETG", "Prusament", "240°C"]);
  });

  it("leaves out what doesn't fit, starting with the least important", async () => {
    const drawn = texts();
    const swatch = vi.spyOn(PDFPage.prototype, "drawRectangle");
    await build({ spools: [{ ...spool, name: "Galaxy Black with quite a long name" }] });
    expect(drawn()).toEqual([
      "#12 PETG",
      "Galaxy Black with quite a",
      "long name",
      "Prusament",
      "240°C · 850 g",
    ]);
    expect(swatch).not.toHaveBeenCalled();
  });

  it("prints every sheet, field and odd value without failing", async () => {
    const all = Object.fromEntries(
      Object.keys(DEFAULT_LABEL_FIELDS).map((key) => [key, true]),
    ) as unknown as typeof DEFAULT_LABEL_FIELDS;
    const odd = {
      ...spool,
      name: `Überlong 黑色 🎨 ${"filament".repeat(30)}`,
      brand: "",
      color: "red",
      colorSecondary: "#ffffff",
      box: null,
    };
    for (const sheet of Object.values(LABEL_SHEETS)) {
      const doc = await build({ sheet, fields: all, spools: [spool, odd] });
      expect(doc.getPageCount()).toBe(1);
    }
  });
});

describe("buildTestPdf", () => {
  it("makes one US Letter page", async () => {
    const doc = await PDFDocument.load(
      await buildTestPdf({ sheet: LABEL_SHEETS["5163"], offset: { x: 0.1, y: -0.1 } }),
    );
    expect(doc.getPageCount()).toBe(1);
    expect(doc.getPage(0).getSize()).toEqual({ width: 612, height: 792 });
  });

  it("outlines every label, moved right and down like the labels", async () => {
    const outline = vi.spyOn(PDFPage.prototype, "drawRectangle");
    await buildTestPdf({ sheet: LABEL_SHEETS["5163"], offset: { x: 0.1, y: 0.2 } });
    expect(outline).toHaveBeenCalledTimes(10);
    const first = outline.mock.calls[0][0]!;
    expect(first.x).toBeCloseTo((0.15625 + 0.1) * 72);
    // A rectangle starts at its bottom left corner
    expect(first.y).toBeCloseTo((11 - 0.5 - 0.2 - 2) * 72);
  });
});

describe("printable", () => {
  it("keeps Western characters and replaces the rest", async () => {
    const font = await (await PDFDocument.create()).embedFont(StandardFonts.Helvetica);
    expect(printable("Größe\n5 °C", font)).toBe("Größe 5 °C");
    expect(printable("e\u0301", font)).toBe("é");
    expect(printable("Černá", font)).toBe("Cerná");
    expect(printable("黑 PLA 🎨", font)).toBe("? PLA ?");
  });
});

const font = { widthOfTextAtSize: (text: string, size: number) => text.length * size };

describe("packDetails", () => {
  it("breaks lines between details, without a dot at the end", () => {
    expect(packDetails(["240°C", "bed 80°C", "850 g"], font, 1, 16)).toEqual([
      "240°C · bed 80°C",
      "850 g",
    ]);
  });

  it("gives a detail that is too long its own line", () => {
    expect(packDetails(["850 g", "A very long box name"], font, 1, 10)).toEqual([
      "850 g",
      "A very long box name",
    ]);
  });
});

describe("wrapText", () => {
  const wrap = (text: string, width: number, lines: number) =>
    wrapText(text, font, 1, width, lines);

  it("breaks at spaces", () => {
    expect(wrap("Galaxy Black PETG", 12, 3)).toEqual(["Galaxy Black", "PETG"]);
  });

  it("shortens what doesn't fit", () => {
    expect(wrap("Galaxy Black PETG", 7, 2)).toEqual(["Galaxy", "Black…"]);
    expect(wrap("Supercalifragilistic", 8, 2)).toEqual(["Superca…"]);
  });

  it("returns nothing for no text", () => {
    expect(wrap("", 10, 2)).toEqual([]);
  });
});
