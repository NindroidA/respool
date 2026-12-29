import { describe, it, expect, vi, beforeEach } from "vitest";

const { findFirst, requireUser } = vi.hoisted(() => ({
  findFirst: vi.fn(),
  requireUser: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({ prisma: { spool: { findFirst } } }));
vi.mock("@/lib/auth-helpers", () => ({ requireUser }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirect ${url}`);
  },
  notFound: () => {
    throw new Error("not found");
  },
}));

import SpoolLabelPage from "./page";

const open = (shortId: string) =>
  SpoolLabelPage({ params: Promise.resolve({ shortId }) });

describe("SpoolLabelPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireUser.mockResolvedValue({ id: "user-1" });
  });

  it("opens the spool", async () => {
    findFirst.mockResolvedValue({ id: "spool-1" });
    await expect(open("k3j9x0ab")).rejects.toThrow("redirect /spools/spool-1");
  });

  it("only looks among the signed-in user's spools", async () => {
    findFirst.mockResolvedValue(null);
    await expect(open("k3j9x0ab")).rejects.toThrow("not found");
    expect(findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { shortId: "k3j9x0ab", userId: "user-1" } }),
    );
  });

  it("doesn't touch the database when signed out", async () => {
    requireUser.mockRejectedValue(new Error("Unauthorized"));
    await expect(open("k3j9x0ab")).rejects.toThrow("Unauthorized");
    expect(findFirst).not.toHaveBeenCalled();
  });
});
