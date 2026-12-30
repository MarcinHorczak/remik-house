import * as THREE from "three";
import { wysokoscTerenu, type Okolica, type Punkt2180 } from "./okolica";
import type { Posadowienie } from "./posadowienie";

/** Punkt budynku w PL-1992: [wschód, północ] w metrach i wysokość w m n.p.m. */
export type PunktBudynku = [wschod: number, polnoc: number, wysokosc: number];

/**
 * Sąsiedni budynek z model/okolica/budynki.json. `zrodlo` mówi, skąd jest kształt: model LOD2 z GUGiK
 * albo bryła z obrysu BDOT10k z wysokością z NMPT.
 */
export interface Budynek {
  zrodlo: "lod2" | "bdot";
  /** Wysokość spodu ścian w danych, w m n.p.m. */
  grunt: number;
  /** Obrys przy gruncie, bez powtórzonego ostatniego punktu. */
  obrys: Punkt2180[];
  /** Ściany i dachy jako płaskie pierścienie bez powtórzonego ostatniego punktu. */
  powierzchnie: PunktBudynku[][];
}

/** O ile spód ścian schodzi pod najniższy teren przy budynku, w metrach: ściany nie wiszą nad terenem. */
const ZAGLEBIENIE = 0.3;
/** Punkty ścian najwyżej tyle nad gruntem z danych to spód ściany, w metrach. */
const TOLERANCJA_GRUNTU = 0.05;
/** Krok, co który sprawdza się teren wzdłuż obrysu, w metrach. */
const KROK_OBRYSU = 1;
/** Kolor budynków Okolicy: jasnoszary, żeby dom się wyróżniał. */
const KOLOR = 0xb4b4b4;

/**
 * Stawia budynki na terenie (z wyrównaniem pod domem): spód ścian, czyli punkty na gruncie z danych, schodzi
 * `ZAGLEBIENIE` m pod najniższy teren wzdłuż obrysu. Budynek nigdzie nie wisi nad terenem, na stoku ściana od strony
 * doliny sięga do gruntu, a różnica między gruntem z danych a NMT nie zmienia wyglądu. Dachy zostają na wysokości z danych.
 */
export function posadzBudynki(budynki: Budynek[], o: Okolica, teren = o.wysokosci): Budynek[] {
  return budynki.map((b) => {
    let najnizszy = Infinity;
    for (const [i, [e0, n0]] of b.obrys.entries()) {
      const [e1, n1] = b.obrys[(i + 1) % b.obrys.length]!;
      const kroki = Math.max(1, Math.ceil(Math.hypot(e1 - e0, n1 - n0) / KROK_OBRYSU));
      for (let s = 0; s < kroki; s++) {
        najnizszy = Math.min(najnizszy, wysokoscTerenu(o, [e0 + ((e1 - e0) * s) / kroki, n0 + ((n1 - n0) * s) / kroki], teren));
      }
    }
    const spod = najnizszy - ZAGLEBIENIE;
    return {
      ...b,
      grunt: spod,
      powierzchnie: b.powierzchnie.map((p) => p.map(([e, n, h]): PunktBudynku => [e, n, h <= b.grunt + TOLERANCJA_GRUNTU ? spod : h])),
    };
  });
}

/**
 * Wszystkie budynki jako jedna szara siatka bez tekstur, w układzie domu (y od ±0,00 parteru).
 * Każda powierzchnia jest płaskim wielokątem, dzielonym na trójkąty w rzucie na płaszczyznę, w której leży.
 */
export function siatkaBudynkow(budynki: Budynek[], d: Posadowienie): THREE.Mesh {
  const pozycje: number[] = [];
  for (const b of budynki) {
    for (const pierscien of b.powierzchnie) {
      const punkty = pierscien.map(([e, n, h]) => {
        const [x, z] = d.zeSwiata([e, n]);
        return new THREE.Vector3(x, h - d.poziomZero, z);
      });
      // Normalna Newella: pomija się oś, wzdłuż której wielokąt jest najmniej widoczny w rzucie.
      const normalna = new THREE.Vector3();
      for (const [i, a] of punkty.entries()) {
        const c = punkty[(i + 1) % punkty.length]!;
        normalna.x += (a.y - c.y) * (a.z + c.z);
        normalna.y += (a.z - c.z) * (a.x + c.x);
        normalna.z += (a.x - c.x) * (a.y + c.y);
      }
      const [ax, ay, az] = [Math.abs(normalna.x), Math.abs(normalna.y), Math.abs(normalna.z)];
      const rzut =
        ax >= ay && ax >= az
          ? (p: THREE.Vector3) => new THREE.Vector2(p.y, p.z)
          : ay >= az
            ? (p: THREE.Vector3) => new THREE.Vector2(p.z, p.x)
            : (p: THREE.Vector3) => new THREE.Vector2(p.x, p.y);
      for (const trojkat of THREE.ShapeUtils.triangulateShape(punkty.map(rzut), [])) {
        for (const i of trojkat) pozycje.push(punkty[i]!.x, punkty[i]!.y, punkty[i]!.z);
      }
    }
  }
  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute("position", new THREE.Float32BufferAttribute(pozycje, 3));
  geometria.computeVertexNormals();
  return new THREE.Mesh(geometria, new THREE.MeshLambertMaterial({ color: KOLOR, side: THREE.DoubleSide }));
}
