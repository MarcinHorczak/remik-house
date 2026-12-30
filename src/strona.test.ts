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

  it("ma przełącznik trybów Orbita, Punkty widokowe i Spacer oraz miejsce na listę Punktów widokowych", () => {
    expect(body).toMatch(/<button[^>]*data-tryb="orbita"[^>]*>Orbita<\/button>/);
    expect(body).toMatch(/<button[^>]*data-tryb="punkty"[^>]*>Punkty widokowe<\/button>/);
    expect(body).toMatch(/<button[^>]*data-tryb="spacer"[^>]*>Spacer<\/button>/);
    expect(body).toMatch(/<ol[^>]*class="punkty-widokowe"/);
  });

  it("ma podpowiedź sterowania dla każdego trybu, osobno dla myszy i dotyku", () => {
    for (const tryb of ["orbita", "punkty", "spacer"]) {
      for (const urzadzenie of ["mysz", "dotyk"]) expect(body).toMatch(new RegExp(`<p class="${urzadzenie}" data-tryb="${tryb}">`));
    }
  });

  it("ma wirtualny joystick do chodzenia w Spacerze", () => {
    expect(body).toMatch(/<div class="joystick"[^>]*aria-label="Joystick chodzenia"/);
  });

  it("ma suwaki Słońca: dnia roku i godziny co 15 minut, z opisem wybranej wartości", () => {
    expect(body).toMatch(/<form[^>]*class="slonce"[^>]*aria-label="Słońce"/);
    expect(body).toMatch(/Dzień[\s\S]*<input type="range" name="dzien" min="1" max="365"/);
    expect(body).toMatch(/Godzina[\s\S]*<input type="range" name="godzina" min="0" max="1425" step="15"/);
    expect(body).toMatch(/<output name="opisDnia"/);
    expect(body).toMatch(/<output name="opisGodziny"/);
  });
});
