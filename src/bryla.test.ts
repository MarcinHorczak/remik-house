import { describe, expect, it } from "vitest";
import { bryla } from "./bryla";
import type { Parametry } from "./parametry";

const zeSpecyfikacji: Parametry = {
  obrys: { dlugosc: 12.0, szerokosc: 7.4 },
  parter: { wysokoscWSwietle: 2.7 },
  strop: { grubosc: 0.3 },
  scianaKolankowa: { wysokosc: 0.5 },
  dach: { kat: 45, grubosc: 0.35 },
};

describe("bryła domu", () => {
  it("ma obrys 12,00 × 7,40 m, a kalenica biegnie wzdłuż dłuższej osi", () => {
    const b = bryla(zeSpecyfikacji);

    expect(b.korpus.dlugosc).toBe(12.0);
    const z = b.korpus.przekroj.map(([z]) => z);
    expect(Math.max(...z) - Math.min(...z)).toBeCloseTo(7.4);
    expect(b.kalenica.os).toBe("x");
  });

  it("ma ściany do 3,50 m (parter 2,70 + strop 0,30 + ścianka kolankowa 0,50)", () => {
    const b = bryla(zeSpecyfikacji);

    const naLicuSciany = b.korpus.przekroj.filter(([z]) => Math.abs(z) === 3.7);
    expect(Math.max(...naLicuSciany.map(([, y]) => y))).toBeCloseTo(3.5);
  });

  it("ma dach 45° z kalenicą ok. 7,70 m nad ±0,00, czyli ok. 8 m nad terenem", () => {
    // 3,50 (wierzch ściany) + 3,70 · tg 45° (do osi) + 0,35 / cos 45° (grubość połaci w pionie)
    const b = bryla(zeSpecyfikacji);

    expect(b.kalenica.wysokosc).toBeCloseTo(7.695, 3);
    expect(b.polacie).toHaveLength(2);
    for (const polac of b.polacie) {
      expect(polac.dlugosc).toBe(12.0);
      expect(polac.nachylenie).toBeCloseTo(45);
    }
  });

  it("po zmianie kąta dachu na 40° obniża kalenicę do ok. 7,06 m", () => {
    const b = bryla({ ...zeSpecyfikacji, dach: { kat: 40, grubosc: 0.35 } });

    expect(b.kalenica.wysokosc).toBeCloseTo(7.062, 3);
    for (const polac of b.polacie) expect(polac.nachylenie).toBe(40);
  });
});
