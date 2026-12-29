import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "./proxy";

const ORIGIN = "https://respool.example";
const SESSION = "__Secure-better-auth.session_token=token";

function visit(path: string, cookies: string[] = [], origin = ORIGIN) {
  const response = proxy(
    new NextRequest(`${origin}${path}`, { headers: { cookie: cookies.join("; ") } }),
  );
  return {
    location: response.headers.get("location"),
    label: response.cookies.get("respool.scanned-label"),
  };
}

describe("proxy", () => {
  it("sends signed-out visitors to sign in", () => {
    expect(visit("/spools").location).toBe(`${ORIGIN}/login`);
    expect(visit("/spools").label).toBeUndefined();
  });

  it("remembers the scanned label while someone signs in", () => {
    const { location, label } = visit("/s/k3j9x0ab");
    expect(location).toBe(`${ORIGIN}/login`);
    expect(label).toMatchObject({
      value: "k3j9x0ab",
      httpOnly: true,
      sameSite: "lax",
      secure: true,
      path: "/",
      maxAge: 600,
    });
  });

  it("leaves out Secure on plain http, where browsers would drop the cookie", () => {
    expect(visit("/s/k3j9x0ab", [], "http://192.0.2.1:3000").label?.secure).toBeFalsy();
  });

  it("doesn't remember a malformed label", () => {
    const { location, label } = visit("/s/%2F%2Fevil.example");
    expect(location).toBe(`${ORIGIN}/login`);
    expect(label).toBeUndefined();
  });

  it("continues to the label after sign-in, once", () => {
    const { location, label } = visit("/dashboard", [SESSION, "respool.scanned-label=k3j9x0ab"]);
    expect(location).toBe(`${ORIGIN}/s/k3j9x0ab`);
    expect(label?.value).toBe("");
  });

  it("ignores a remembered label that isn't a short id", () => {
    for (const value of ["//evil.example", "../admin", "https:evil.example"]) {
      expect(visit("/dashboard", [SESSION, `respool.scanned-label=${value}`]).location).toBeNull();
    }
  });

  it("keeps the remembered label until sign-in finishes", () => {
    const { location, label } = visit("/dashboard", ["respool.scanned-label=k3j9x0ab"]);
    expect(location).toBe(`${ORIGIN}/login`);
    expect(label).toBeUndefined();
    expect(visit("/verify-2fa", ["respool.scanned-label=k3j9x0ab"]).location).toBeNull();
  });

  it("opens a label directly when signed in", () => {
    expect(visit("/s/k3j9x0ab", [SESSION]).location).toBeNull();
  });
});
