import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const body = html.slice(html.indexOf("<body"));
const css = readFileSync(new URL("./styl.css", import.meta.url), "utf8");

describe("strona", () => {
  it("nie ma nad Modelem napisu z tytułem; tytuł zostaje tylko na karcie przeglądarki", () => {
    expect(html).toContain("<title>Dom na Działce</title>");
    expect(body).not.toContain("Dom na Działce");
    expect(body).not.toMatch(/<h[1-6]/);
  });

  it("ma przełącznik Orbita, Z góry, Spacer, bez Punktów widokowych; „Z góry” to przelot, a nie tryb", () => {
    expect(body).toMatch(
      /<button[^>]*data-tryb="orbita"[^>]*>Orbita<\/button>\s*<button type="button" class="z-gory">Z góry<\/button>\s*<button[^>]*data-tryb="spacer"[^>]*>Spacer<\/button>/,
    );
    expect(body).not.toContain('data-tryb="punkty"');
    expect(body).not.toMatch(/Punkt(y|ów)? widokow/i);
  });

  it("ma przełącznik Przekroju Całość, Poddasze, Parter, ukryty w Spacerze", () => {
    expect(body).toMatch(
      /<div class="przekroj" role="group" aria-label="Przekrój">\s*<button[^>]*data-przekroj="calosc"[^>]*>Całość<\/button>\s*<button[^>]*data-przekroj="poddasze"[^>]*>Poddasze<\/button>\s*<button[^>]*data-przekroj="parter"[^>]*>Parter<\/button>/,
    );
    expect(css).toMatch(/\.widoki\[data-tryb="spacer"\] \.przekroj\s*\{\s*display: none;/);
  });

  it("ma podpowiedź sterowania dla każdego trybu, osobno dla myszy i dotyku", () => {
    for (const tryb of ["orbita", "spacer"]) {
      for (const urzadzenie of ["mysz", "dotyk"]) expect(body).toMatch(new RegExp(`<p class="${urzadzenie}" data-tryb="${tryb}">`));
    }
  });

  it("ma przycisk drzwi w Spacerze („E – otwórz” na komputerze, „Otwórz drzwi” na telefonie), ukryty na starcie", () => {
    expect(body).toMatch(/<button type="button" class="podpowiedz-drzwi" hidden aria-live="polite"><\/button>/);
  });

  it("na telefonie suwaki Słońca są w menu za przyciskiem „Słońce”, żeby nie zasłaniały Modelu", () => {
    expect(body).toMatch(/<button type="button" class="menu-slonca" aria-expanded="false" aria-controls="slonce">Słońce<\/button>/);
    expect(body).toMatch(/<form id="slonce" class="slonce"/);
    expect(css).toMatch(/@media \(max-width: 640px\)[\s\S]*\.slonce:not\(\.otwarte\)\s*\{\s*display: none;/);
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
