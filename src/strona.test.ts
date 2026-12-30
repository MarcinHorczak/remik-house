import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const body = html.slice(html.indexOf("<body"));

describe("strona", () => {
  it("nie ma nad Modelem napisu z tytułem; tytuł zostaje tylko na karcie przeglądarki", () => {
    expect(html).toContain("<title>Dom na Działce</title>");
    expect(body).not.toContain("Dom na Działce");
    expect(body).not.toMatch(/<h[1-6]/);
  });
});
