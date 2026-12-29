// US Letter label sheets, in inches, measured in Avery's own template PDFs.
// A wrong number here ruins a sheet, so check against avery.com/templates first.
export interface LabelSheet {
  name: string;
  avery: string;
  use: string;
  width: number;
  height: number;
  cols: number;
  rows: number;
  top: number;
  left: number;
  pitchX: number;
  pitchY: number;
}

export const PAGE = { width: 8.5, height: 11 };

export const LABEL_SHEETS = {
  "5160": {
    name: '1" x 2-5/8"',
    avery: "5160, 8160, 6460",
    use: "Fits the side of 1 kg and small 250 g spools. Avery 6460 is the removable version.",
    width: 2.625,
    height: 1,
    cols: 3,
    rows: 10,
    top: 0.5,
    left: 0.1875,
    pitchX: 2.75,
    pitchY: 1,
  },
  "6572": {
    name: '2" x 2-5/8"',
    avery: "6572, 6578",
    use: "Larger text for 1 kg spools with a flat side. Too tall for 250 g spools.",
    width: 2.625,
    height: 2,
    cols: 3,
    rows: 5,
    top: 0.5,
    left: 0.1875,
    pitchX: 2.75,
    pitchY: 2,
  },
  "5163": {
    name: '2" x 4"',
    avery: "5163, 8163",
    use: "For boxes and dry bags. Too wide for the side of most spools.",
    width: 4,
    height: 2,
    cols: 2,
    rows: 5,
    top: 0.5,
    left: 0.15625,
    pitchX: 4.1875,
    pitchY: 2,
  },
} satisfies Record<string, LabelSheet>;

export type LabelSheetId = keyof typeof LABEL_SHEETS;

export interface LabelSpot {
  page: number;
  x: number;
  y: number;
}

export function labelsPerSheet(sheet: LabelSheet): number {
  return sheet.cols * sheet.rows;
}

/** Where label number `index` goes, counted from 0, row by row. From the top left, in inches. */
export function labelSpot(sheet: LabelSheet, index: number): LabelSpot {
  const perSheet = labelsPerSheet(sheet);
  const onPage = index % perSheet;
  return {
    page: Math.floor(index / perSheet),
    x: sheet.left + (onPage % sheet.cols) * sheet.pitchX,
    y: sheet.top + Math.floor(onPage / sheet.cols) * sheet.pitchY,
  };
}
