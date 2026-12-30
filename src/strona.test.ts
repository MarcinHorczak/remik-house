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

  it("ma przełącznik trybów Orbita i Spacer, bez Punktów widokowych", () => {
    expect(body).toMatch(/<button[^>]*data-tryb="orbita"[^>]*>Orbita<\/button>/);
    expect(body).toMatch(/<button[^>]*data-tryb="spacer"[^>]*>Spacer<\/button>/);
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

  it("ma miejsce na napis „E – otwórz” albo „E – zamknij” przy drzwiach w Spacerze, ukryty na starcie", () => {
    expect(body).toMatch(/<p class="podpowiedz-drzwi" hidden aria-live="polite"><\/p>/);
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
