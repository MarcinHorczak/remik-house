import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import opis from "../model/okolica/okolica.json";
import plik from "../model/parametry.json";
import { bryla } from "./bryla";
import { okolica, srodekKomorki, wWielokacie, wysokoscTerenu, type Punkt2180 } from "./okolica";
import { wczytajParametry, type Parametry } from "./parametry";
import { posadowienie } from "./posadowienie";

const bajty = readFileSync(new URL("../model/okolica/teren.bin", import.meta.url));
const zPlikow = okolica(opis, new Float32Array(bajty.buffer.slice(bajty.byteOffset, bajty.byteOffset + bajty.byteLength)));

const parametry = wczytajParametry(plik);
const posadowionyDom = (p: Parametry = parametry) => posadowienie(p, bryla(p), zPlikow);

/** Azymut odcinka od `a` do `b` w stopniach, od północy zgodnie z ruchem wskazówek zegara. */
const azymut = ([ea, na]: Punkt2180, [eb, nb]: Punkt2180) => ((Math.atan2(eb - ea, nb - na) * 180) / Math.PI + 360) % 360;
const srodekCiezkosci = (punkty: Punkt2180[]): Punkt2180 => [
  punkty.reduce((s, [e]) => s + e, 0) / punkty.length,
  punkty.reduce((s, [, n]) => s + n, 0) / punkty.length,
];

/** Narożniki Działki 247001_1.0003.1448 z ULDK (PL-1992). */
const NAROZNIK = {
  poludniowy: [516135.395, 256089.486],
  zachodni: [516106.274, 256109.674],
  polnocny: [516143.768, 256162.498],
  wschodni: [516170.757, 256138.241],
  koniecKlina: [516189.937, 256169.724],
} satisfies Record<string, Punkt2180>;

describe("teren Okolicy", () => {
  it("obejmuje obszar w promieniu 200 m od granic Działki, czyli ok. 470 × 500 m", () => {
    const e = zPlikow.granica.map(([x]) => x);
    const n = zPlikow.granica.map(([, y]) => y);

    expect(Math.min(...e) - zPlikow.zasieg.zachod).toBeGreaterThanOrEqual(200);
    expect(zPlikow.zasieg.wschod - Math.max(...e)).toBeGreaterThanOrEqual(200);
    expect(Math.min(...n) - zPlikow.zasieg.poludnie).toBeGreaterThanOrEqual(200);
    expect(zPlikow.zasieg.polnoc - Math.max(...n)).toBeGreaterThanOrEqual(200);
    expect(zPlikow.zasieg.wschod - zPlikow.zasieg.zachod).toBeLessThan(520);
    expect(zPlikow.zasieg.polnoc - zPlikow.zasieg.poludnie).toBeLessThan(520);
  });

  it("ma wysokości z NMT: narożnik południowy ok. 252,9 m, północny ok. 244,4 m, koniec klina ok. 242,9 m", () => {
    expect(wysokoscTerenu(zPlikow, NAROZNIK.poludniowy)).toBeCloseTo(252.9, 0);
    expect(wysokoscTerenu(zPlikow, NAROZNIK.zachodni)).toBeCloseTo(246.6, 0);
    expect(wysokoscTerenu(zPlikow, NAROZNIK.polnocny)).toBeCloseTo(244.4, 0);
    expect(wysokoscTerenu(zPlikow, NAROZNIK.wschodni)).toBeCloseTo(245.6, 0);
    expect(wysokoscTerenu(zPlikow, NAROZNIK.koniecKlina)).toBeCloseTo(242.9, 0);
  });

  it("odrzuca dane terenu, które nie pasują do rozmiaru siatki", () => {
    expect(() => okolica(opis, new Float32Array(10))).toThrow("teren.bin");
  });
});

describe("dom na Działce", () => {
  /** Główna część Działki: granica bez wąskiego klina do ul. Długiej, który kończy się w jej pierwszym punkcie. */
  const glownaCzesc = zPlikow.granica.slice(1);

  it("stoi z tarasami w głównej części Działki, w jej północno-wschodniej połowie", () => {
    const d = posadowionyDom();

    for (const { punkty } of d.obrysy) {
      for (const punkt of punkty) expect(wWielokacie(punkt, glownaCzesc)).toBe(true);
    }
    // Rzut środka domu na dłuższą oś Działki (pd.-zach. → pn.-wsch.) leży za środkiem głównej części.
    const os = azymut(NAROZNIK.poludniowy, NAROZNIK.polnocny);
    const [e0, n0] = srodekCiezkosci([NAROZNIK.poludniowy, NAROZNIK.zachodni, NAROZNIK.polnocny, NAROZNIK.wschodni]);
    const [e, n] = d.doSwiata([0, 0]);
    const wzdluzOsi = (e - e0) * Math.sin((os * Math.PI) / 180) + (n - n0) * Math.cos((os * Math.PI) / 180);
    expect(wzdluzOsi).toBeGreaterThan(5);
  });

  it("ma kalenicę równoległą do granic Działki (ok. 125°/305°) i taras od południowego zachodu", () => {
    const d = posadowionyDom();

    const kalenica = azymut(d.doSwiata([-6, 0]), d.doSwiata([6, 0]));
    expect(kalenica).toBeCloseTo(125, 0);
    const granicaPdZach = azymut(NAROZNIK.zachodni, NAROZNIK.poludniowy);
    expect(Math.abs(((kalenica - granicaPdZach + 360) % 180) - 0)).toBeLessThan(3);
    // Ściana południowa z Rzutu patrzy na pd.-zach., a taras południowy leży przed nią.
    const fasada = azymut(d.doSwiata([0, 0]), d.doSwiata([0, 1]));
    expect(fasada).toBeCloseTo(215, 0);
    const [e0, n0] = d.doSwiata([0, 0]);
    const [e, n] = srodekCiezkosci(d.obrysy.find((o) => o.nazwa === "poludniowy")!.punkty);
    const przedFasada = (e - e0) * Math.sin((fasada * Math.PI) / 180) + (n - n0) * Math.cos((fasada * Math.PI) / 180);
    expect(przedFasada).toBeGreaterThan(parametry.obrys.szerokosc / 2);
  });

  it("przesuwa się i obraca razem z parametrami położenia i obrotu", () => {
    const przed = posadowionyDom();
    const p = structuredClone(parametry);
    p.posadowienie.wschod += 3;
    p.posadowienie.polnoc -= 2;
    p.posadowienie.obrot = 135;
    const po = posadowionyDom(p);

    const [[e0, n0], [e1, n1]] = [przed.doSwiata([0, 0]), po.doSwiata([0, 0])];
    expect(e1 - e0).toBeCloseTo(3);
    expect(n1 - n0).toBeCloseTo(-2);
    expect(azymut(po.doSwiata([-6, 0]), po.doSwiata([6, 0]))).toBeCloseTo(135);
  });

  it("przelicza punkty Okolicy z powrotem do układu domu, w którym rysowany jest teren", () => {
    const d = posadowionyDom();

    const [x, z] = d.zeSwiata(d.doSwiata([4.5, -2]));
    expect(x).toBeCloseTo(4.5);
    expect(z).toBeCloseTo(-2);
    // Narożnik zachodni Działki leży przed ścianą południową z Rzutu (z > 0) i za szczytem zachodnim (x < 0).
    const [xs, zs] = d.zeSwiata(NAROZNIK.zachodni);
    expect(zs).toBeGreaterThan(parametry.obrys.szerokosc / 2);
    expect(xs).toBeLessThan(-parametry.obrys.dlugosc / 2);
  });

  it("odrzuca obrót spoza zakresu 0–360°", () => {
    const p = structuredClone(plik) as Record<string, any>;
    p.posadowienie.obrot = 400;

    expect(() => wczytajParametry(p)).toThrow("posadowienie.obrot");
  });

  it("odrzuca położenie, w którym dom z tarasami wychodzi poza Działkę", () => {
    const p = structuredClone(parametry);
    p.posadowienie.wschod += 15;

    expect(() => posadowionyDom(p)).toThrow("posadowienie");
  });
});

describe("teren pod domem", () => {
  /** Komórki NMT, których środki leżą w obrysie. */
  const komorkiW = (punkty: Punkt2180[]) => {
    const wynik: number[] = [];
    for (let w = 0; w < zPlikow.wiersze; w++) {
      for (let k = 0; k < zPlikow.kolumny; k++) {
        if (wWielokacie(srodekKomorki(zPlikow, w, k), punkty)) wynik.push(w * zPlikow.kolumny + k);
      }
    }
    return wynik;
  };

  it("±0,00 parteru to średnia wysokość terenu z NMT pod obrysem domu + 0,30 m", () => {
    const d = posadowionyDom();

    const podDomem = komorkiW(d.obrysy.find((o) => o.nazwa === "dom")!.punkty);
    expect(podDomem.length).toBeGreaterThan(80);
    const srednia = podDomem.reduce((s, i) => s + zPlikow.wysokosci[i]!, 0) / podDomem.length;
    expect(d.poziomZero).toBeCloseTo(srednia + 0.3, 1);
    expect(d.poziomTerenu).toBeCloseTo(d.poziomZero - 0.3);
  });

  it("jest wyrównany pod domem i tarasami, a dalej od domu zostaje taki jak w NMT", () => {
    const d = posadowionyDom();

    for (const { punkty } of d.obrysy) {
      // Teren jest zapisany w float32: przy ~245 m krok zapisu to ok. 0,015 mm, więc tolerancja 0,05 mm.
      for (const i of komorkiW(punkty)) expect(d.teren[i]).toBeCloseTo(d.poziomTerenu, 4);
    }
    const srodek = d.doSwiata([0, 0]);
    let daleko = 0;
    for (let w = 0; w < zPlikow.wiersze; w++) {
      for (let k = 0; k < zPlikow.kolumny; k++) {
        const [e, n] = srodekKomorki(zPlikow, w, k);
        if (Math.hypot(e - srodek[0], n - srodek[1]) < 20) continue;
        expect(d.teren[w * zPlikow.kolumny + k]).toBe(zPlikow.wysokosci[w * zPlikow.kolumny + k]);
        daleko++;
      }
    }
    expect(daleko).toBeGreaterThan(80_000);
  });

  it("po przesunięciu domu o 6 m w górę stoku (na pd.-zach.) ±0,00 jest wyżej", () => {
    const p = structuredClone(parametry);
    p.posadowienie.wschod -= 6 * Math.sin((35 * Math.PI) / 180);
    p.posadowienie.polnoc -= 6 * Math.cos((35 * Math.PI) / 180);

    expect(posadowionyDom(p).poziomZero).toBeGreaterThan(posadowionyDom().poziomZero + 0.25);
  });
});
