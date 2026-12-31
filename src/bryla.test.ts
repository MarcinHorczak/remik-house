import { describe, expect, it } from "vitest";
import plik from "../model/parametry.json";
import { bryla, type Bryla } from "./bryla";
import { wczytajParametry, type Parametry } from "./parametry";

const zPliku: Parametry = wczytajParametry(plik);

const zmienOtwor = (p: Parametry, nazwa: string, zmiana: Partial<Parametry["otwory"][number]>): Parametry => ({
  ...p,
  otwory: p.otwory.map((o) => (o.nazwa === nazwa ? { ...o, ...zmiana } : o)),
});

const otwor = (b: Bryla, nazwa: string) => {
  const znaleziony = b.otwory.find((o) => o.nazwa === nazwa);
  if (!znaleziony) throw new Error(`Brak otworu ${nazwa}`);
  return znaleziony;
};

describe("bryła domu", () => {
  it("ma obrys 12,00 × 7,40 m, a kalenica biegnie wzdłuż dłuższej osi", () => {
    const b = bryla(zPliku);

    const u = b.sciany.polnocna.obrys.map(([u]) => u);
    expect(Math.min(...u)).toBeCloseTo(0.35);
    expect(Math.max(...u)).toBeCloseTo(12 - 0.35);
    const szczyt = b.sciany.wschodnia.obrys.map(([u]) => u);
    expect(Math.max(...szczyt) - Math.min(...szczyt)).toBeCloseTo(7.4);
    expect(b.kalenica.os).toBe("x");
  });

  it("ma ściany do 3,50 m (parter 2,70 + strop 0,30 + ścianka kolankowa 0,50)", () => {
    const b = bryla(zPliku);

    for (const sciana of [b.sciany.polnocna, b.sciany.poludniowa]) {
      expect(Math.max(...sciana.obrys.map(([, v]) => v))).toBeCloseTo(3.5);
    }
    const naLicuSzczytu = b.sciany.zachodnia.obrys.filter(([u]) => u === 0 || u === 7.4);
    expect(Math.max(...naLicuSzczytu.map(([, v]) => v))).toBeCloseTo(3.5);
  });

  it("ma dach 45° z kalenicą ok. 7,70 m nad ±0,00, czyli ok. 8 m nad terenem", () => {
    // 3,50 (wierzch ściany) + 3,70 · tg 45° (do osi) + 0,35 / cos 45° (grubość połaci w pionie)
    const b = bryla(zPliku);

    expect(b.kalenica.wysokosc).toBeCloseTo(7.695, 3);
    expect(b.polacie).toHaveLength(2);
    for (const polac of b.polacie) expect(polac.nachylenie).toBeCloseTo(45);
  });

  it("po zmianie kąta dachu na 40° obniża kalenicę do ok. 7,06 m", () => {
    const b = bryla({ ...zPliku, dach: { kat: 40, grubosc: 0.35 } });

    expect(b.kalenica.wysokosc).toBeCloseTo(7.062, 3);
    for (const polac of b.polacie) expect(polac.nachylenie).toBe(40);
  });
});

describe("otwory w bryle", () => {
  it("wycina okno kuchni w ścianie północnej, 9,20–10,60 m od narożnika zachodniego", () => {
    const b = bryla(zPliku);

    expect(b.sciany.polnocna.otwory).toContainEqual({ od: [9.2, 1.05], do: [10.6, 2.3] });
    // Środek obrysu domu to (0, 0, 0), x rośnie na wschód, z na południe.
    const okno = otwor(b, "okno kuchni");
    expect(okno.srodek[0]).toBeCloseTo(3.9);
    expect(okno.srodek[1]).toBeCloseTo(1.675);
    expect(okno.srodek[2]).toBeCloseTo(-3.7);
  });

  it("wycina przeszklenie na taras zadaszony w ścianie wschodniej", () => {
    const okno = otwor(bryla(zPliku), "przeszklenie na taras zadaszony");

    expect(okno.srodek[0]).toBeCloseTo(6);
    expect(okno.srodek[2]).toBeCloseTo(5.35 - 3.7);
  });

  it("po przesunięciu okna o 0,50 m w parametrach przesuwa otwór w Modelu", () => {
    const b = bryla(zmienOtwor(zPliku, "okno kuchni", { srodek: 9.4 }));

    expect(b.sciany.polnocna.otwory).toContainEqual({ od: [8.7, 1.05], do: [10.1, 2.3] });
    expect(otwor(b, "okno kuchni").srodek[0]).toBeCloseTo(3.4);
  });

  it("w szczycie wschodnim wycina dwa wysokie okna, a w zachodnim jedno", () => {
    const b = bryla(zPliku);
    const wSzczycie = (sciana: "wschodnia" | "zachodnia") =>
      b.sciany[sciana].otwory.filter(({ od: [, v] }) => v > 3);

    expect(wSzczycie("wschodnia")).toHaveLength(2);
    expect(wSzczycie("zachodnia")).toHaveLength(1);
  });

  it("odrzuca okno wystające poza ścianę i podaje jego nazwę", () => {
    expect(() => bryla(zmienOtwor(zPliku, "okno kuchni", { srodek: 11.5 }))).toThrow("okno kuchni");
  });

  it("odrzuca okno w szczycie, które wchodzi w dach", () => {
    expect(() => bryla(zmienOtwor(zPliku, "okno sypialni", { wysokosc: 3.5 }))).toThrow("okno sypialni");
  });

  it("odrzuca otwory, które na siebie zachodzą", () => {
    expect(() => bryla(zmienOtwor(zPliku, "wejście", { srodek: 3.9 }))).toThrow(/wejście.*okno łazienki|okno łazienki.*wejście/);
  });
});

describe("okapy", () => {
  it("połacie wysuwają się 0,50 m poza ściany podłużne i 0,40 m poza szczyty", () => {
    const b = bryla(zPliku);

    for (const polac of b.polacie) {
      expect(Math.max(...polac.przekroj.map(([z]) => Math.abs(z)))).toBeCloseTo(3.7 + 0.5);
      expect(polac.dlugosc).toBeCloseTo(12 + 2 * 0.4);
    }
  });

  it("połacie mają otwory na okna dachowe, a poza nimi są pełne", () => {
    const b = bryla(zPliku);
    const przykrywa = (x: number, z: number) =>
      b.polacieZOtworami.some((pas) => {
        const zs = pas.przekroj.map(([z]) => z);
        return Math.abs(x - (pas.srodekX ?? 0)) < pas.dlugosc / 2 && z > Math.min(...zs) && z < Math.max(...zs);
      });

    for (const o of b.oknaDachowe) expect(przykrywa(o.srodek[0], o.srodek[2])).toBe(false);
    // Pod oknem dachowym sypialni północnym, bliżej okapu, i na krawędziach okapu przy szczytach.
    expect(przykrywa(1.95 - 6, -3.6)).toBe(true);
    expect(przykrywa(-6.3, 4)).toBe(true);
    expect(przykrywa(6.3, -0.1)).toBe(true);
  });

  it("dwa okna dachowe jedno nad drugim w tej samej połaci mają osobne otwory", () => {
    const nad = { ...zPliku.oknaDachowe[0]!, nazwa: "okno nad", srodek: 2.1, odSciany: 2.9, dlugosc: 1.0 };
    const b = bryla({ ...zPliku, oknaDachowe: [zPliku.oknaDachowe[0]!, nad] });
    const przykrywa = (x: number, z: number) =>
      b.polacieZOtworami.some((pas) => {
        const zs = pas.przekroj.map(([z]) => z);
        return Math.abs(x - (pas.srodekX ?? 0)) < pas.dlugosc / 2 && z > Math.min(...zs) && z < Math.max(...zs);
      });

    for (const o of b.oknaDachowe) expect(przykrywa(o.srodek[0], o.srodek[2])).toBe(false);
    // Między oknami połać jest pełna.
    expect(przykrywa(2.0 - 6, -(3.7 - 2.15))).toBe(true);
  });

  it("mają podbitkę od lica ściany do krawędzi okapu po obu stronach i przy obu szczytach", () => {
    const b = bryla(zPliku);

    for (const strona of [-1, 1]) {
      const podOkapem = b.podbitki.find((p) => p.przekroj.every(([z]) => strona * z >= 3.7 - 1e-9));
      const z = podOkapem!.przekroj.map(([z]) => Math.abs(z));
      expect(Math.min(...z)).toBeCloseTo(3.7);
      expect(Math.max(...z)).toBeCloseTo(4.2);
      expect(podOkapem!.dlugosc).toBeCloseTo(12.8);
    }
    const przySzczytach = b.podbitki.filter((p) => p.srodekX).map((p) => [p.srodekX, p.dlugosc]);
    expect(przySzczytach).toEqual([
      [expect.closeTo(-6.2), expect.closeTo(0.4)],
      [expect.closeTo(6.2), expect.closeTo(0.4)],
    ]);
  });
});

describe("okna dachowe", () => {
  const zmienOknoDachowe = (nazwa: string, zmiana: Partial<Parametry["oknaDachowe"][number]>): Parametry => ({
    ...zPliku,
    oknaDachowe: zPliku.oknaDachowe.map((o) => (o.nazwa === nazwa ? { ...o, ...zmiana } : o)),
  });

  it("leżą na wierzchu połaci: okno sypialni od północy 1,40 m w poziomie od lica ściany", () => {
    const okno = bryla(zPliku).oknaDachowe.find((o) => o.nazwa === "okno dachowe sypialni północne")!;

    expect(okno.srodek[0]).toBeCloseTo(1.95 - 6);
    expect(okno.srodek[2]).toBeCloseTo(-(3.7 - 1.4));
    // spód połaci 3,50 + 1,40 · tg 45° i grubość połaci w pionie 0,35 / cos 45°
    expect(okno.srodek[1]).toBeCloseTo(4.9 + 0.495, 3);
    expect(okno.nachylenie).toBe(45);
    expect(okno.strona).toBe(-1);
  });

  it("po przesunięciu w parametrach przesuwają się wzdłuż kalenicy", () => {
    const okno = bryla(zmienOknoDachowe("okno dachowe sypialni północne", { srodek: 2.45 })).oknaDachowe[0]!;

    expect(okno.srodek[0]).toBeCloseTo(2.45 - 6);
  });

  it("odrzuca okno dachowe, które wychodzi za kalenicę", () => {
    expect(() => bryla(zmienOknoDachowe("okno dachowe sypialni północne", { odSciany: 3.5 }))).toThrow(
      "okno dachowe sypialni północne",
    );
  });
});

describe("komin", () => {
  it("stoi w północnej połaci przy Piecu kuchennym i wystaje ponad kalenicę", () => {
    const { komin } = bryla(zPliku);

    // Przewód na Rzucie parteru, w narożniku spiżarni: 7,90 m od narożnika zachodniego, 2,45 m od lica ściany północnej.
    expect((komin.od[0] + komin.do[0]) / 2).toBeCloseTo(7.9 - 6);
    expect((komin.od[2] + komin.do[2]) / 2).toBeCloseTo(-3.7 + 2.45);
    expect(komin.od[2]).toBeGreaterThan(-3.7);
    expect(komin.do[2]).toBeLessThan(0);
    expect(komin.do[1]).toBeCloseTo(7.695 + 0.4, 3);
  });

  it("ma trzon podzielony na kondygnacje: parter do wierzchu stropu, poddasze do spodu połaci, cegła nad nim", () => {
    const { komin, trzonKomina: t } = bryla(zPliku);
    const spod = (z: number) => 7.2 - Math.abs(z);

    expect(t.parter.od).toEqual(komin.od);
    expect(t.parter.do).toEqual([komin.do[0], 3, komin.do[2]]);
    // Przekrój w (z, y), wyciągnięty wzdłuż x na szerokość komina.
    expect(t.poddasze.dlugosc).toBeCloseTo(0.5);
    expect(t.poddasze.srodekX).toBeCloseTo(1.9);
    expect(t.poddasze.przekroj).toEqual([
      [komin.od[2], 3],
      [komin.do[2], 3],
      [komin.do[2], expect.closeTo(spod(komin.do[2]), 4)],
      [komin.od[2], expect.closeTo(spod(komin.od[2]), 4)],
    ]);
    expect(t.nadDachem.przekroj).toEqual([
      [komin.od[2], expect.closeTo(spod(komin.od[2]), 4)],
      [komin.do[2], expect.closeTo(spod(komin.do[2]), 4)],
      [komin.do[2], komin.do[1]],
      [komin.od[2], komin.do[1]],
    ]);
  });

  it("odrzuca komin, który przechodzi przez kalenicę", () => {
    expect(() => bryla({ ...zPliku, komin: { ...zPliku.komin, odScianyPolnocnej: 3.5 } })).toThrow("Komin");
  });
});

describe("ozdobny wiązar", () => {
  it("stoi w obu szczytach, na końcu wysięgu dachu, pod połaciami", () => {
    const b = bryla(zPliku);

    for (const strona of [-1, 1]) {
      const belki = b.wiazary.filter((belka) => strona * belka.od[0] > 6);
      expect(belki.length).toBeGreaterThanOrEqual(4);
      for (const belka of belki) {
        expect(Math.abs(belka.od[0])).toBeLessThanOrEqual(6.4);
        expect(Math.abs(belka.od[0])).toBeGreaterThan(6.0);
        for (const [, y, z] of [belka.od, belka.do]) expect(y).toBeLessThan(3.5 + (3.7 - Math.abs(z)));
      }
      const pionowe = belki.filter((belka) => belka.od[2] === 0 && belka.do[2] === 0);
      expect(pionowe).toHaveLength(1);
      const poziome = belki.filter((belka) => belka.od[1] === belka.do[1]);
      expect(poziome).toHaveLength(1);
    }
  });
});

describe("sprawdzanie dachu", () => {
  it("odrzuca okno dachowe nad okapem, poza obrysem domu", () => {
    const p = { ...zPliku, oknaDachowe: [{ ...zPliku.oknaDachowe[0]!, odSciany: 0.3 }] };
    expect(() => bryla(p)).toThrow(zPliku.oknaDachowe[0]!.nazwa);
  });

  it("odrzuca okno dachowe, które zachodzi na komin", () => {
    const p = {
      ...zPliku,
      oknaDachowe: [{ ...zPliku.oknaDachowe[1]!, srodek: 7.9, odSciany: 2.45 }],
    };
    expect(() => bryla(p)).toThrow(/komin/);
  });

  it("bez wysięgu okapu nie tworzy pustej podbitki", () => {
    const b = bryla({ ...zPliku, okap: { ...zPliku.okap, wzdluzScian: 0 } });
    expect(b.podbitki.every((p) => p.srodekX)).toBe(true);
  });

  it("odrzuca wysięg przy szczytach mniejszy niż belka wiązara", () => {
    expect(() => bryla({ ...zPliku, okap: { ...zPliku.okap, przySzczytach: 0.1 } })).toThrow("okap.przySzczytach");
  });
});

describe("tarasy", () => {
  const taras = (b: Bryla, nazwa: "poludniowy" | "wschodni") => b.tarasy.find((t) => t.nazwa === nazwa)!;
  const zakres = (punkty: [number, number][], os: 0 | 1) => {
    const wartosci = punkty.map((p) => p[os]);
    return [Math.min(...wartosci), Math.max(...wartosci)];
  };

  it("taras południowy biegnie wzdłuż ściany południowej, 3,50 m od narożnika zachodniego do krawędzi tarasu wschodniego, bez zadaszenia", () => {
    const t = taras(bryla(zPliku), "poludniowy");

    // x: od −6 + 3,50 do 6 + 2,05; z: od lica ściany południowej 3,70 o 2,80 m na południe.
    expect(zakres(t.obrys, 0)).toEqual([expect.closeTo(-2.5), expect.closeTo(8.05)]);
    expect(zakres(t.obrys, 1)).toEqual([expect.closeTo(3.7), expect.closeTo(6.5)]);
    expect(t.zadaszenie).toBeUndefined();
  });

  it("taras wschodni ma 2,05 × 6,80 m, przylega do szczytu wschodniego i kończy się na linii ściany południowej", () => {
    const t = taras(bryla(zPliku), "wschodni");

    expect(zakres(t.obrys, 0)).toEqual([expect.closeTo(6), expect.closeTo(8.05)]);
    expect(zakres(t.obrys, 1)).toEqual([expect.closeTo(3.7 - 6.8), expect.closeTo(3.7)]);
  });

  it("oba podesty leżą 0,30 m nad wyrównanym terenem, a ±0,00 parteru jest 0,30 m nad terenem", () => {
    const b = bryla(zPliku);

    expect(b.teren).toBeCloseTo(-0.3);
    for (const t of b.tarasy) {
      expect(t.podest.od[1]).toBeCloseTo(b.teren);
      expect(t.podest.do[1] - b.teren).toBeCloseTo(0.3);
    }
  });

  it("taras południowy ma od południa dwa stopnie po 0,10 m, 2,60 m szerokie, jak na Rzucie parteru", () => {
    const b = bryla(zPliku);
    const { stopnie } = taras(b, "poludniowy");

    expect(stopnie.map((s) => s.do[1] - b.teren)).toEqual([expect.closeTo(0.2), expect.closeTo(0.1)]);
    for (const s of stopnie) {
      expect(s.od[1]).toBeCloseTo(b.teren);
      // Środek 6,05 m od narożnika zachodniego domu.
      expect((s.od[0] + s.do[0]) / 2).toBeCloseTo(0.05);
      expect(s.do[0] - s.od[0]).toBeCloseTo(2.6);
      expect(s.od[2]).toBeCloseTo(6.5);
    }
    expect(stopnie[1]!.do[2]).toBeGreaterThan(stopnie[0]!.do[2]);
  });

  it("taras wschodni ma schodki od wschodu", () => {
    const { stopnie } = taras(bryla(zPliku), "wschodni");

    expect(stopnie).toHaveLength(2);
    for (const s of stopnie) {
      expect(s.od[0]).toBeCloseTo(8.05);
      expect((s.od[2] + s.do[2]) / 2).toBeCloseTo(6 - 3.7);
    }
  });

  it("odrzuca schodki szersze niż krawędź tarasu", () => {
    const p = structuredClone(zPliku);
    p.tarasy.wschodni.schody.srodek = 0.5;

    expect(() => bryla(p)).toThrow("tarasy.wschodni.schody");
  });

  describe("zadaszenie tarasu wschodniego", () => {
    const zadaszenie = (b: Bryla) => taras(b, "wschodni").zadaszenie!;
    const srodek = (s: { od: number[]; do: number[] }, os: 0 | 1 | 2) => (s.od[os]! + s.do[os]!) / 2;

    it("dach jednospadowy z blachy opada od szczytu na wschód i przykrywa cały taras", () => {
      const { dach } = zadaszenie(bryla(zPliku));

      expect(dach.nachylenie).toBe(10);
      const x = dach.przekroj.map(([x]) => x);
      expect(Math.min(...x)).toBeCloseTo(6);
      expect(Math.max(...x)).toBeCloseTo(8.05 + 0.3);
      const przySzczycie = dach.przekroj.filter(([x]) => Math.abs(x - 6) < 1e-6).map(([, y]) => y);
      const naKrawedzi = dach.przekroj.filter(([x]) => Math.abs(x - 8.35) < 1e-6).map(([, y]) => y);
      expect(Math.min(...przySzczycie)).toBeCloseTo(2.8);
      // spadek 2,35 m · tg 10°
      expect(Math.min(...naKrawedzi)).toBeCloseTo(2.8 - 2.35 * Math.tan(Math.PI / 18));
      expect(dach.odZ).toBeLessThanOrEqual(3.7 - 6.8);
      expect(dach.doZ).toBeGreaterThanOrEqual(3.7);
    });

    it("stoi na 4 drewnianych słupach wzdłuż wschodniej krawędzi tarasu, od podestu do dachu", () => {
      const { slupy, dach } = zadaszenie(bryla(zPliku));

      expect(slupy).toHaveLength(4);
      const z = slupy.map((s) => srodek(s, 2));
      expect(z[0]).toBeGreaterThanOrEqual(3.7 - 6.8);
      expect(z[3]).toBeLessThanOrEqual(3.7);
      expect(z[3]! - z[2]!).toBeCloseTo(z[1]! - z[0]!);
      for (const s of slupy) {
        expect(s.do[0]).toBeCloseTo(8.05);
        expect(s.od[1]).toBeCloseTo(0);
        const spodDachu = 2.8 - (s.do[0] - 6) * Math.tan(Math.PI / 18);
        expect(s.do[1]).toBeLessThan(spodDachu);
        expect(s.do[1]).toBeGreaterThan(spodDachu - 0.4);
      }
      expect(dach.przekroj.length).toBeGreaterThanOrEqual(4);
    });

    it("każdy słup ma zastrzał do belki pod dachem, a słupy środkowe po dwa", () => {
      const { slupy, zastrzaly } = zadaszenie(bryla(zPliku));

      const przySlupie = slupy.map((s) => zastrzaly.filter((z) => Math.abs(z.od[2] - srodek(s, 2)) < 1e-6));
      expect(przySlupie.map((z) => z.length)).toEqual([1, 2, 2, 1]);
      for (const [i, s] of slupy.entries()) {
        for (const z of przySlupie[i]!) {
          expect(z.od[0]).toBeCloseTo(srodek(s, 0));
          expect(z.od[1]).toBeLessThan(s.do[1]);
          expect(z.do[1]).toBeCloseTo(s.do[1]);
          expect(z.do[2]).not.toBeCloseTo(z.od[2]);
        }
      }
    });

    it("dach to blacha na drewnianym deskowaniu, które od spodu i na krawędziach wygląda jak deska czołowa", () => {
      const { dach } = zadaszenie(bryla(zPliku));

      const wierzch = (przekroj: [number, number][], x: number) =>
        Math.max(...przekroj.filter(([px]) => Math.abs(px - x) < 1e-6).map(([, y]) => y));
      const spod = (przekroj: [number, number][], x: number) =>
        Math.min(...przekroj.filter(([px]) => Math.abs(px - x) < 1e-6).map(([, y]) => y));
      for (const x of [6, 8.35]) {
        expect(wierzch(dach.blacha, x)).toBeCloseTo(wierzch(dach.przekroj, x));
        expect(spod(dach.blacha, x)).toBeCloseTo(wierzch(dach.przekroj, x) - 0.03 / Math.cos(Math.PI / 18));
        expect(wierzch(dach.deskowanie, x)).toBeCloseTo(spod(dach.blacha, x));
        expect(spod(dach.deskowanie, x)).toBeCloseTo(spod(dach.przekroj, x));
      }
    });

    it("dach leży na krokwiach co najwyżej co 0,90 m, opartych na belce przy ścianie i na oczepie", () => {
      const { krokwie, belkaPrzyScianie, oczep, dach, slupy } = zadaszenie(bryla(zPliku));
      const tg = Math.tan(Math.PI / 18);
      const spodDachu = (x: number) => 2.8 - (x - 6) * tg;

      const z = krokwie.map((k) => k.od[2]).sort((a, b) => a - b);
      expect(z[0]! - 0.06).toBeCloseTo(dach.odZ);
      expect(z.at(-1)! + 0.06).toBeCloseTo(dach.doZ);
      for (const [i, zk] of z.entries()) if (i > 0) expect(zk - z[i - 1]!).toBeLessThanOrEqual(0.9);
      for (const k of krokwie) {
        expect(k.przekroj).toBe(0.12);
        expect(k.od[0]).toBeCloseTo(6);
        expect(k.do[0]).toBeCloseTo(8.35);
        // wierzch krokwi pod spodem deskowania
        expect(k.od[1] + 0.06 / Math.cos(Math.PI / 18)).toBeCloseTo(spodDachu(6));
      }
      // belka przy licu szczytu, pod krokwiami, na całej szerokości dachu nad ścianą
      expect(belkaPrzyScianie.od[0]).toBeCloseTo(6 + 0.07);
      // wierzch belki pod spodem krokwi nad jej zewnętrzną krawędzią, 6,00 + 0,14 m
      expect(belkaPrzyScianie.od[1] + 0.07).toBeCloseTo(spodDachu(6.14) - 0.12 / Math.cos(Math.PI / 18));
      expect(belkaPrzyScianie.od[2]).toBeCloseTo(dach.odZ);
      expect(belkaPrzyScianie.do[2]).toBeCloseTo(3.7);
      // oczep na słupach, pod krokwiami
      expect(oczep.od[1] + 0.07).toBeCloseTo(slupy[0]!.do[1] + 0.14);
      expect(oczep.od[1] + 0.07).toBeLessThan(spodDachu(8.05) - 0.12);
    });

    it("ma rynnę wzdłuż wschodniej krawędzi dachu i rurę spustową przy północnym słupie, do terenu", () => {
      const { rynna, ruraSpustowa, slupy } = zadaszenie(bryla(zPliku));

      const [a, b] = rynna.punkty;
      expect(a![0]).toBeGreaterThan(8.35);
      expect(a![0]).toBeCloseTo(b![0]);
      expect(Math.abs(b![2] - a![2])).toBeCloseTo(6.8 + 0.6);
      expect(ruraSpustowa.punkty[0]![1]).toBeCloseTo(a![1]);
      const koniec = ruraSpustowa.punkty.at(-1)!;
      expect(koniec[1]).toBeCloseTo(-0.3);
      expect(koniec[0]).toBeGreaterThan(8.05);
      expect(koniec[0]).toBeLessThan(8.2);
      expect(koniec[2]).toBeCloseTo((slupy[0]!.od[2] + slupy[0]!.do[2]) / 2);
    });

    it("odrzuca dach tarasu, który zasłania okno w szczycie wschodnim", () => {
      const p = structuredClone(zPliku);
      p.tarasy.wschodni.dach.wysokoscPrzyScianie = 3.3;

      expect(() => bryla(p)).toThrow("okno biblioteczki");
    });

    it("odrzuca dach tarasu tak nisko, że słupy nie mają miejsca na zastrzały", () => {
      const p = structuredClone(zPliku);
      p.tarasy.wschodni.dach.wysokoscPrzyScianie = 0.8;

      expect(() => bryla(p)).toThrow("tarasy.wschodni");
    });

    it("odrzuca dach tarasu, który wchodzi w okap albo wiązar szczytu", () => {
      const p = structuredClone(zPliku);
      p.tarasy.wschodni.dach.wysokoscPrzyScianie = 3.0;

      expect(() => bryla(p)).toThrow("tarasy.wschodni.dach.wysokoscPrzyScianie");
    });
  });

  it("deski tarasów biegną równolegle do ściany, przy której leży taras", () => {
    const b = bryla(zPliku);

    expect(taras(b, "poludniowy").deskiWzdluz).toBe("x");
    expect(taras(b, "wschodni").deskiWzdluz).toBe("z");
  });

  it("odrzuca taras południowy, który zaczyna się za krawędzią tarasu wschodniego", () => {
    const p = structuredClone(zPliku);
    p.tarasy.poludniowy.odNaroznikaZachodniego = 15;

    expect(() => bryla(p)).toThrow("tarasy.poludniowy.odNaroznikaZachodniego");
  });

  it("odrzuca taras wschodni dłuższy niż szczyt", () => {
    const p = structuredClone(zPliku);
    p.tarasy.wschodni.dlugosc = 8;

    expect(() => bryla(p)).toThrow("tarasy.wschodni.dlugosc");
  });
});


describe("okładzina z pionowej deski", () => {
  const okladzina = (b: Bryla, sciana: string) => {
    const znaleziona = b.okladziny.find((o) => o.sciana === sciana);
    if (!znaleziona) throw new Error(`Brak okładziny na ścianie ${sciana}`);
    return znaleziona;
  };

  it("pokrywa fragment ściany południowej 2,90–7,60 m od narożnika zachodniego, od ±0,00 do wierzchu ściany, z drzwiami na taras", () => {
    const o = okladzina(bryla(zPliku), "poludniowa");

    const u = o.obrys.map(([u]) => u);
    const v = o.obrys.map(([, v]) => v);
    expect([Math.min(...u), Math.max(...u)]).toEqual([2.9, 7.6]);
    expect([Math.min(...v), Math.max(...v)]).toEqual([0, 3.5]);
    // drzwi na taras z doświetlem: środek 6,40, szerokość 1,60
    expect(o.otwory).toEqual([{ od: [5.6, 0], do: [7.2, 2.3] }]);
  });

  it("pokrywa szczyt zachodni od 3,00 m, a wschodni od wierzchu dachu tarasu przy ścianie, do kalenicy, z oknami w szczycie", () => {
    const b = bryla(zPliku);

    // dach tarasu: spód 2,80 m przy ścianie + 0,12 m / cos 10°
    const odDachuTarasu = 2.8 + 0.12 / Math.cos(Math.PI / 18);
    for (const [sciana, od] of [
      ["wschodnia", odDachuTarasu],
      ["zachodnia", 3],
    ] as const) {
      const o = okladzina(b, sciana);
      const v = o.obrys.map(([, v]) => v);
      expect(Math.min(...v)).toBeCloseTo(od);
      expect(Math.max(...v)).toBeCloseTo(3.5 + 3.7);
      expect(Math.max(...o.obrys.map(([u]) => u))).toBeCloseTo(7.4);
    }
    expect(okladzina(b, "wschodnia").otwory).toHaveLength(2);
    expect(okladzina(b, "zachodnia").otwory).toHaveLength(1);
  });

  it("leży na licu zewnętrznym ściany i ma grubość deski", () => {
    const o = okladzina(bryla(zPliku), "poludniowa");

    expect(o.grubosc).toBe(0.025);
  });

  it("po zmianie zakresu w parametrach obejmuje inny fragment ściany", () => {
    const b = bryla({ ...zPliku, okladzina: { ...zPliku.okladzina, poludniowa: { od: 3, do: 5 } } });

    expect(okladzina(b, "poludniowa").otwory).toEqual([]);
  });

  it("odrzuca fragment okładziny, którego krawędź przecina otwór, i podaje jego nazwę", () => {
    const zla = { ...zPliku, okladzina: { ...zPliku.okladzina, poludniowa: { od: 2.9, do: 6.5 } } };

    expect(() => bryla(zla)).toThrow(/okladzina.*drzwi na taras z doświetlem/);
  });

  it("odrzuca okładzinę szczytu zachodniego, której dolna krawędź przecina okno", () => {
    const p = zmienOtwor(zPliku, "okno sypialni", { parapet: 3.2 });

    expect(() => bryla({ ...p, okladzina: { ...p.okladzina, szczytZachodniOd: 3.4 } })).toThrow(/okladzina.*okno sypialni/);
  });

  it("odrzuca fragment okładziny poza ścianą południową", () => {
    const zla = { ...zPliku, okladzina: { ...zPliku.okladzina, poludniowa: { od: 8, do: 12 } } };

    expect(() => bryla(zla)).toThrow("okladzina.poludniowa");
  });
});

describe("rynny i rury spustowe", () => {
  it("rynny biegną wzdłuż obu okapów na całej długości dachu (12,00 + 2 × 0,40 m), przed krawędzią połaci", () => {
    const b = bryla(zPliku);

    expect(b.rynny).toHaveLength(2);
    for (const r of b.rynny) {
      const [a, z] = r.punkty;
      expect(Math.abs(z![0] - a![0])).toBeCloseTo(12.8);
      expect(a![1]).toBeCloseTo(z![1]!);
      // krawędź okapu 3,70 + 0,50 m od osi domu
      expect(Math.abs(a![2])).toBeGreaterThan(4.2);
      // pod krawędzią połaci, która kończy się na 3,50 − 0,50 · tg 45° = 3,00 m
      expect(a![1]).toBeLessThan(3);
    }
    expect(b.rynny.map((r) => Math.sign(r.punkty[0]![2]))).toEqual([-1, 1]);
  });

  it("rury spustowe schodzą od rynny do wyrównanego terenu, przy licu ściany", () => {
    const b = bryla(zPliku);

    expect(b.rurySpustowe).toHaveLength(4);
    for (const r of b.rurySpustowe) {
      const poczatek = r.punkty[0]!;
      const koniec = r.punkty.at(-1)!;
      const rynna = b.rynny.find((g) => Math.sign(g.punkty[0]![2]) === Math.sign(poczatek[2]))!;
      expect(poczatek[1]).toBeCloseTo(rynna.punkty[0]![1]);
      expect(poczatek[2]).toBeCloseTo(rynna.punkty[0]![2]);
      expect(koniec[1]).toBeCloseTo(-0.3);
      expect(Math.abs(koniec[2]) - 3.7).toBeGreaterThan(0);
      expect(Math.abs(koniec[2]) - 3.7).toBeLessThan(0.15);
    }
  });

  it("rura spustowa stoi tam, gdzie wskazują parametry: 0,50 m od narożnika zachodniego ściany północnej", () => {
    const b = bryla(zPliku);

    const rura = b.rurySpustowe.find((r) => r.punkty[0]![2] < 0 && r.punkty[0]![0] < 0)!;
    for (const [x] of rura.punkty) expect(x).toBeCloseTo(-6 + 0.5);
  });

  it("odrzuca rurę spustową na otworze i podaje nazwę otworu", () => {
    const zla = { ...zPliku, rynny: { ...zPliku.rynny, rurySpustowe: [{ sciana: "polnocna" as const, srodek: 5.7 }] } };

    expect(() => bryla(zla)).toThrow(/rynny\.rurySpustowe\[0\].*wejście/);
  });

  it("odrzuca rurę spustową poza ścianą", () => {
    const zla = { ...zPliku, rynny: { ...zPliku.rynny, rurySpustowe: [{ sciana: "poludniowa" as const, srodek: 12.5 }] } };

    expect(() => bryla(zla)).toThrow("rynny.rurySpustowe[0]");
  });
});
