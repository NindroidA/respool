import { Prisma } from "@prisma/client";
import { getAuthTables } from "better-auth/db";
import { describe, expect, it } from "vitest";
import { auth } from "./auth";

// A better-auth update can start using a column our tables don't have. Sign-in then fails at runtime,
// and neither the type check nor the build notices.
describe("better-auth's tables", () => {
  const models = new Map(Prisma.dmmf.datamodel.models.map((m) => [m.name.toLowerCase(), m]));

  it.each(Object.values(getAuthTables(auth.options)))("$modelName has every column better-auth uses", (table) => {
    const columns = models.get(table.modelName.toLowerCase())?.fields.map((f) => f.name) ?? [];
    const used = Object.entries(table.fields).map(([key, field]) => field.fieldName ?? key);
    expect(used.filter((name) => !columns.includes(name))).toEqual([]);
  });
});
