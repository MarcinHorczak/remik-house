import { readFileSync } from "node:fs";
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import plikBudynkow from "../model/okolica/budynki.json";
import opis from "../model/okolica/okolica.json";
import plik from "../model/parametry.json";
import { bryla } from "./bryla";
import { posadzBudynki, siatkaBudynkow, type Budynek } from "./budynki";
import { odlegloscOdWielokata, okolica, wWielokacie, wysokoscTerenu, type Punkt2180 } from "./okolica";
import { wczytajParametry } from "./parametry";
import { posadowienie } from "./posadowienie";

const bajty = readFileSync(new URL("../model/okolica/teren.bin", import.meta.url));
const o = okolica(opis, new Float32Array(bajty.buffer.slice(bajty.byteOffset, bajty.byteOffset + bajty.byteLength)));
const parametry = wczytajParametry(plik);
const d = posadowienie(parametry, bryla(parametry), o);
const wszystkie = plikBudynkow as Budynek[];
const srodek = ({ obrys }: Budynek): Punkt2180 => [
  obrys.reduce((s, [e]) => s + e, 0) / obrys.length,
  obrys.reduce((s, [, n]) => s + n, 0) / obrys.length,
];
const wysokosci = (b: Budynek) => [...b.sciany, ...b.dachy].flat().map(([, , h]) => h);

describe("budynki Okolicy z danych", () => {
  it("są wszystkie budynki w obszarze Okolicy: modele LOD2 i bryły z obrysów BDOT10k", () => {
    const { zachod, poludnie, wschod, polnoc } = o.zasieg;

    expect(wszystkie.filter((b) => b.zrodlo === "lod2").length).toBeGreaterThan(100);
    expect(wszystkie.filter((b) => b.zrodlo === "bdot").length).toBeGreaterThan(5);
    for (const b of wszystkie) {
      const [e, n] = srodek(b);
      expect(e).toBeGreaterThanOrEqual(zachod);
      expect(e).toBeLessThanOrEqual(wschod);
      expect(n).toBeGreaterThanOrEqual(poludnie);
      expect(n).toBeLessThanOrEqual(polnoc);
    }
  });

  it("domy sąsiadów od północnego zachodu Działki są pokazane", () => {
    // Pas do 60 m od granicy Działki po jej północno-zachodniej stronie (azymut 305° od środka granicy).
    const [e0, n0] = [o.granica.reduce((s, [e]) => s + e, 0) / o.granica.length, o.granica.reduce((s, [, n]) => s + n, 0) / o.granica.length];
    const naPolnocnyZachod = wszystkie.filter((b) => {
      const [e, n] = srodek(b);
      const azymut = ((Math.atan2(e - e0, n - n0) * 180) / Math.PI + 360) % 360;
      return azymut > 270 && azymut < 340 && odlegloscOdWielokata([e, n], o.granica) < 60;
    });

    expect(naPolnocnyZachod.length).toBeGreaterThanOrEqual(3);
  });

  it("budynki z LOD2 mają kształty dachów, a bryły z BDOT10k płaski dach z wysokością z NMPT", () => {
    // Dach dwuspadowy albo wielospadowy: punkty dachu na różnych wysokościach.
    const lod2 = wszystkie.filter((b) => b.zrodlo === "lod2");
    const zeSpadem = lod2.filter((b) => new Set(wysokosci(b).filter((h) => h > b.grunt + 2)).size > 2);
    expect(zeSpadem.length / lod2.length).toBeGreaterThan(0.6);

    for (const b of wszystkie.filter((x) => x.zrodlo === "bdot")) {
      const nad = Math.max(...wysokosci(b)) - b.grunt;
      expect(nad).toBeGreaterThanOrEqual(3);
      expect(nad).toBeLessThanOrEqual(10);
    }
  });

  it("na Działce nie ma żadnego budynku, a przy domu i tarasach żaden budynek go nie zasłania", () => {
    for (const b of wszystkie) expect(wWielokacie(srodek(b), o.granica)).toBe(false);
    for (const b of wszystkie) {
      for (const obrys of d.obrysy) expect(odlegloscOdWielokata(srodek(b), obrys.punkty)).toBeGreaterThan(5);
    }
  });
});

describe("budynki na terenie", () => {
  const posadzone = posadzBudynki(wszystkie, o, d.teren);

  /** Najniższy teren wzdłuż ścian budynku, sprawdzany co 0,25 m. */
  const najnizszyTeren = ({ obrys }: Budynek) => {
    let min = Infinity;
    for (const [i, [e0, n0]] of obrys.entries()) {
      const [e1, n1] = obrys[(i + 1) % obrys.length]!;
      const kroki = Math.ceil(Math.hypot(e1 - e0, n1 - n0) / 0.25) + 1;
      for (let s = 0; s <= kroki; s++) min = Math.min(min, wysokoscTerenu(o, [e0 + ((e1 - e0) * s) / kroki, n0 + ((n1 - n0) * s) / kroki], d.teren));
    }
    return min;
  };

  it("stoją na terenie: spód ścian przy każdym narożniku jest pod terenem, ale nie głębiej niż 1 m pod najniższym punktem przy ścianach", () => {
    for (const b of posadzone) {
      const dolina = najnizszyTeren(b);
      for (const [e, n] of b.obrys) {
        const teren = wysokoscTerenu(o, [e, n], d.teren);
        const przyNarozniku = [...b.sciany, ...b.dachy].flat().filter(([x, y]) => Math.hypot(x - e, y - n) < 0.05);
        const spod = Math.min(...przyNarozniku.map(([, , h]) => h));
        expect(przyNarozniku.length).toBeGreaterThan(0);
        expect(spod).toBeLessThanOrEqual(teren);
        // Na stoku ściana od strony doliny sięga do najniższego terenu przy budynku.
        expect(spod).toBeGreaterThan(dolina - 1);
      }
    }
  });

  it("dachy zostają na wysokości z danych", () => {
    for (const [i, b] of posadzone.entries()) expect(Math.max(...wysokosci(b))).toBe(Math.max(...wysokosci(wszystkie[i]!)));
  });
});

describe("siatka budynków", () => {
  const posadzone = posadzBudynki(wszystkie, o, d.teren);
  const wKolorze = parametry.budynkiWKolorze;
  const siatka = siatkaBudynkow(posadzone, d, o.granica, wKolorze);
  const odDzialki = (b: Budynek) => Math.min(...b.obrys.map((p) => odlegloscOdWielokata(p, o.granica)));
  /** Kolory (#rrggbb) wszystkich wierzchołków siatki w punkcie PL-1992 na wysokości h; w narożniku spotyka się kilka powierzchni. */
  const koloryW = ([e, n, h]: [number, number, number]) => {
    const [x, z] = d.zeSwiata([e, n]);
    const [pozycje, kolory] = [siatka.geometry.getAttribute("position"), siatka.geometry.getAttribute("color")];
    const wynik = new Set<string>();
    for (let i = 0; i < pozycje.count; i++) {
      if (Math.hypot(pozycje.getX(i) - x, pozycje.getY(i) - (h - d.poziomZero), pozycje.getZ(i) - z) > 0.01) continue;
      wynik.add(`#${new THREE.Color(kolory.getX(i), kolory.getY(i), kolory.getZ(i)).getHexString()}`);
    }
    return wynik;
  };
  const najwyzszyPunktDachu = (b: Budynek) => b.dachy.flat().reduce((a, p) => (p[2] > a[2] ? p : a));
  const spodSciany = (b: Budynek) => b.sciany[0]![0]!;

  it("budynki najbliższego sąsiedztwa mają dach w kolorze z ortofotomapy i jasne ściany", () => {
    const bliskie = posadzone.filter((b) => odDzialki(b) <= wKolorze.scianyOdDzialki);

    expect(wKolorze.scianyOdDzialki).toBe(60);
    expect(bliskie.length).toBeGreaterThanOrEqual(5);
    // Wśród dachów sąsiadów są czerwone dachówki, a nie tylko szare blachy.
    expect(bliskie.some((b) => new THREE.Color(b.kolorDachu).getHSL({ h: 0, s: 0, l: 0 }).s > 0.3)).toBe(true);
    for (const b of bliskie) {
      expect(koloryW(najwyzszyPunktDachu(b))).toContain(b.kolorDachu);
      // Spód ściany leży pod dachem, więc w tym punkcie są tylko ściany.
      expect([...koloryW(spodSciany(b))]).toEqual([wKolorze.sciany]);
    }
  });

  it("dalsze budynki też mają dach w kolorze z ortofotomapy, a ściany szare, żeby dom się wyróżniał", () => {
    const dalekie = posadzone.filter((b) => odDzialki(b) > wKolorze.scianyOdDzialki + 20);

    expect(dalekie.length).toBeGreaterThan(50);
    for (const b of dalekie) {
      expect(koloryW(najwyzszyPunktDachu(b))).toContain(b.kolorDachu);
      expect([...koloryW(spodSciany(b))]).toEqual(["#b4b4b4"]);
    }
  });

  it("nie ma tekstur", () => {
    expect((siatka.material as THREE.MeshLambertMaterial).map).toBeNull();
  });

  it("wszystkie budynki to jedna siatka, żeby na telefonie rysowały się jednym wywołaniem", () => {
    const pozycje = siatka.geometry.getAttribute("position");
    expect(siatka.isMesh).toBe(true);
    expect(pozycje.count / 3).toBeGreaterThan(wszystkie.length * 4);
    expect(pozycje.count / 3).toBeLessThan(20000);
  });

  it("leży w układzie domu: najwyższy punkt to najwyższy dach względem ±0,00", () => {
    siatka.geometry.computeBoundingBox();
    const najwyzszy = Math.max(...wszystkie.flatMap(wysokosci));
    expect(siatka.geometry.boundingBox!.max.y).toBeCloseTo(najwyzszy - d.poziomZero, 2);
  });
});
