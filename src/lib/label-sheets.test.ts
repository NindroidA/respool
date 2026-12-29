import { describe, it, expect } from "vitest";
import { LABEL_SHEETS, PAGE, labelSpot, labelsPerSheet } from "./label-sheets";

describe.each(Object.entries(LABEL_SHEETS))("sheet %s", (_, sheet) => {
  it("is centered and fills US Letter exactly", () => {
    const right = PAGE.width - (sheet.left + (sheet.cols - 1) * sheet.pitchX + sheet.width);
    const bottom = PAGE.height - (sheet.top + (sheet.rows - 1) * sheet.pitchY + sheet.height);
    expect(right).toBeCloseTo(sheet.left, 5);
    expect(bottom).toBeCloseTo(sheet.top, 5);
  });

  it("has labels that don't overlap", () => {
    expect(sheet.pitchX).toBeGreaterThanOrEqual(sheet.width);
    expect(sheet.pitchY).toBeGreaterThanOrEqual(sheet.height);
  });
});

describe("labelSpot", () => {
  const sheet = LABEL_SHEETS["5160"];

  it("goes row by row", () => {
    expect(labelSpot(sheet, 0)).toEqual({ page: 0, x: 0.1875, y: 0.5 });
    expect(labelSpot(sheet, 2)).toEqual({ page: 0, x: 5.6875, y: 0.5 });
    expect(labelSpot(sheet, 3)).toEqual({ page: 0, x: 0.1875, y: 1.5 });
    expect(labelSpot(sheet, 29)).toEqual({ page: 0, x: 5.6875, y: 9.5 });
  });

  it("starts a new sheet when one is full", () => {
    expect(labelsPerSheet(sheet)).toBe(30);
    expect(labelSpot(sheet, 30)).toEqual({ page: 1, x: 0.1875, y: 0.5 });
  });
});
