import { describe, it, expect } from "vitest";
import { isShortId, labelPath, shortIdFromPath } from "./spool-labels";

describe("labelPath", () => {
  it("keeps the path that printed labels already carry", () => {
    expect(labelPath("k3j9x0ab")).toBe("/s/k3j9x0ab");
  });
});

describe("isShortId", () => {
  it("accepts both kinds of short id", () => {
    expect(isShortId("k3j9x0ab")).toBe(true);
    expect(isShortId("cm8q2v5x00001l503abcd1234")).toBe(true);
  });

  it("rejects anything that could change where the link goes", () => {
    for (const value of ["", "..", "a/b", "//evil.example", "a?b=c", "a%2Fb", "a\nb", "a".repeat(33)]) {
      expect(isShortId(value)).toBe(false);
    }
  });
});

describe("shortIdFromPath", () => {
  it("reads back what labelPath wrote", () => {
    expect(shortIdFromPath(labelPath("k3j9x0ab"))).toBe("k3j9x0ab");
    expect(shortIdFromPath("/s/k3j9x0ab/")).toBe("k3j9x0ab");
  });

  it("ignores other paths", () => {
    for (const path of ["/s", "/s/", "/spools/k3j9x0ab", "/settings", "/s/a/b", "/s/%2e%2e"]) {
      expect(shortIdFromPath(path)).toBeNull();
    }
  });
});
