import { describe, expect, it } from "vitest";
import { CZAS_PRZELOTU } from "./przelot";
import { klatkaLotu, lec, POCZATEK, wSpacerze, wyladuj, zmienPrzekroj } from "./stanWidoku";
import { poleWidzenia } from "./tryby";
import type { Ujecie } from "./widok";

const tu: Ujecie = { miejsce: [10, 5, 10], cel: [0, 0, 0] };
const tam: Ujecie = { miejsce: [20, 1.65, 0], cel: [0, 1.65, 0] };

describe("przelot do trybu", () => {
  it("do Spaceru przywraca Przekrój „Całość”, bo Spacer pokazuje cały dom", () => {
    const s = lec(zmienPrzekroj(POCZATEK, "parter"), { z: tu, na: tam, tryb: "spacer", start: 0, pole: 40 });
    expect(s.tryb).toBe("spacer");
    expect(s.przekroj).toBe("calosc");
  });

  it("do Orbity, np. do Widoku z góry, zostawia wybrany Przekrój", () => {
    const s = lec(zmienPrzekroj(POCZATEK, "parter"), { z: tu, na: tam, tryb: "orbita", start: 0, pole: 40 });
    expect(s.tryb).toBe("orbita");
    expect(s.przekroj).toBe("parter");
  });
});

describe("klatka przelotu", () => {
  const lot = { z: tu, na: tam, tryb: "spacer" as const, start: 1000, pole: 40 };

  it("w połowie czasu stawia kamerę w połowie drogi, a pole widzenia w połowie między polami trybów", () => {
    const k = klatkaLotu(lot, 1000 + CZAS_PRZELOTU / 2, 1.6);
    expect(k.ujecie.miejsce).toEqual([15, 3.325, 5]);
    expect(k.pole).toBeCloseTo((40 + poleWidzenia("spacer", 1.6)) / 2);
    expect(k.koniec).toBe(false);
  });

  it("po czasie przelotu kończy go dokładnie w ujęciu docelowym", () => {
    const k = klatkaLotu(lot, 1000 + CZAS_PRZELOTU + 30, 1.6);
    expect(k.ujecie).toEqual(tam);
    expect(k.pole).toBe(poleWidzenia("spacer", 1.6));
    expect(k.koniec).toBe(true);
  });
});

describe("Spacer w toku", () => {
  const doSpaceru = lec(POCZATEK, { z: tu, na: tam, tryb: "spacer", start: 0, pole: 40 });

  it("chodzi się i otwiera drzwi dopiero po przylocie do Spaceru", () => {
    expect(wSpacerze(POCZATEK)).toBe(false);
    expect(wSpacerze(doSpaceru)).toBe(false);
    expect(wSpacerze(wyladuj(doSpaceru))).toBe(true);
  });

  it("lądowanie kończy przelot i zostawia tryb", () => {
    const s = wyladuj(doSpaceru);
    expect(s.lot).toBeNull();
    expect(s.tryb).toBe("spacer");
  });
});
