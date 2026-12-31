import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { Belka, Okladzina, Pryzma, Punkt3, Rura } from "../bryla";
import type { PasDojazdu } from "../dojazd";
import type { CzescWnetrza, StopienSchodow } from "../parter";
import type { Profil } from "../stolarka";
import { metryczneUV } from "../wyglad";

/** Siatki three.js z danych geometrii Modelu, z materiałem podanym wprost. */

/** Wyciąga przekrój (z, y) wzdłuż osi x, z bryłą wyśrodkowaną w x = srodekX. */
export function siatka(pryzma: Pryzma, mat: THREE.Material): THREE.Mesh {
  const ksztalt = new THREE.Shape(pryzma.przekroj.map(([z, y]) => new THREE.Vector2(z, y)));
  const geometria = new THREE.ExtrudeGeometry(ksztalt, { depth: pryzma.dlugosc, bevelEnabled: false });
  geometria.translate(0, 0, -pryzma.dlugosc / 2);
  geometria.rotateY(-Math.PI / 2); // oś wyciągnięcia → x, oś przekroju → z
  geometria.translate(pryzma.srodekX ?? 0, 0, 0);
  return new THREE.Mesh(geometria, mat);
}

export function prostopadloscian(od: Punkt3, d: Punkt3, mat: THREE.Material, deskiWzdluz?: "x" | "z"): THREE.Mesh {
  const [x, y, z] = [d[0] - od[0], d[1] - od[1], d[2] - od[2]];
  const mesh = new THREE.Mesh(metryczneUV(new THREE.BoxGeometry(x, y, z), x, y, z, deskiWzdluz), mat);
  mesh.position.set((od[0] + d[0]) / 2, (od[1] + d[1]) / 2, (od[2] + d[2]) / 2);
  return mesh;
}

export function belka({ od, do: d, przekroj }: Belka, mat: THREE.Material): THREE.Mesh {
  const a = new THREE.Vector3(...od);
  const kierunek = new THREE.Vector3(...d).sub(a);
  const dlugosc = kierunek.length();
  const mesh = new THREE.Mesh(metryczneUV(new THREE.BoxGeometry(przekroj, przekroj, dlugosc), przekroj, przekroj, dlugosc), mat);
  mesh.position.copy(a).addScaledVector(kierunek, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), kierunek.normalize());
  return mesh;
}

/** Płyta z wielokąta (u, v) z prostokątnymi otworami, wyciągnięta o `grubosc` wzdłuż w. */
export function plyta(obrys: Okladzina["obrys"], otwory: Okladzina["otwory"], grubosc: number, mat: THREE.Material): THREE.Mesh {
  const ksztalt = new THREE.Shape(obrys.map(([u, v]) => new THREE.Vector2(u, v)));
  for (const { od, do: d } of otwory) {
    ksztalt.holes.push(
      new THREE.Path([
        new THREE.Vector2(od[0], od[1]),
        new THREE.Vector2(d[0], od[1]),
        new THREE.Vector2(d[0], d[1]),
        new THREE.Vector2(od[0], d[1]),
      ]),
    );
  }
  return new THREE.Mesh(new THREE.ExtrudeGeometry(ksztalt, { depth: grubosc, bevelEnabled: false }), mat);
}

export const przesunProfil = (p: Profil, dx: number): Profil => ({ ...p, od: [p.od[0] + dx, p.od[1], p.od[2]], do: [p.do[0] + dx, p.do[1], p.do[2]] });

/** Profil stolarki z fazą na krawędziach; z ostrymi krawędziami (np. szyba) jako zwykły prostopadłościan. */
export function siatkaProfilu({ od, do: d, faza }: Profil, mat: THREE.Material): THREE.Mesh {
  if (faza <= 0) return prostopadloscian(od, d, mat);
  const [x, y, z] = [d[0] - od[0], d[1] - od[1], d[2] - od[2]];
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(x, y, z, 1, Math.min(faza, x / 2, y / 2, z / 2)), mat);
  mesh.position.set((od[0] + d[0]) / 2, (od[1] + d[1]) / 2, (od[2] + d[2]) / 2);
  return mesh;
}

/**
 * Geometria części mebla albo posadzki w miejscu części; zaokrąglona, gdy ma promień zaokrąglenia (np. poduszki,
 * materac), a przy drobnej fazie (fronty, listwy) z jednym segmentem łuku. Płytki i podłoga mają deski wzdłuż x,
 * a blat i dębowe listwy kuchni usłojenie wzdłuż dłuższego boku.
 */
export function geometriaCzesci(c: CzescWnetrza): THREE.BufferGeometry {
  const [x, y, z] = [c.do[0] - c.od[0], c.do[1] - c.od[1], c.do[2] - c.od[2]];
  const geometria = c.zaokraglenie
    ? new RoundedBoxGeometry(x, y, z, c.zaokraglenie <= 0.005 ? 1 : 3, Math.min(c.zaokraglenie, x / 2, y / 2, z / 2))
    : metryczneUV(
        new THREE.BoxGeometry(x, y, z),
        x,
        y,
        z,
        c.element === "plytki" || c.element === "podloga" || c.element === "posadzkaKuchni" ? "x" : c.element === "blat" ? (x >= z ? "x" : "z") : undefined,
      );
  return geometria.translate((c.od[0] + c.do[0]) / 2, (c.od[1] + c.do[1]) / 2, (c.od[2] + c.do[2]) / 2);
}

/** Stopień schodów: obrys w rzucie wyciągnięty od ±0,00 do wierzchu. */
export function stopien({ obrys, wierzch }: StopienSchodow, mat: THREE.Material): THREE.Mesh {
  const ksztalt = new THREE.Shape(obrys.map(([x, z]) => new THREE.Vector2(x, -z)));
  const geometria = new THREE.ExtrudeGeometry(ksztalt, { depth: wierzch, bevelEnabled: false });
  // Oś wyciągnięcia → y, a (x, −z) kształtu → (x, z) rzutu.
  geometria.rotateX(-Math.PI / 2);
  return new THREE.Mesh(geometria, mat);
}

/** Rura jako walce między kolejnymi punktami łamanej, z kulami w załamaniach. */
export function rura({ punkty, srednica }: Rura, mat: THREE.Material): THREE.Group {
  const grupa = new THREE.Group();
  const r = srednica / 2;
  for (const [i, p] of punkty.entries()) {
    if (i === 0) continue;
    const a = new THREE.Vector3(...punkty[i - 1]!);
    const kierunek = new THREE.Vector3(...p).sub(a);
    const walec = new THREE.Mesh(new THREE.CylinderGeometry(r, r, kierunek.length(), 12), mat);
    walec.position.copy(a).addScaledVector(kierunek, 0.5);
    walec.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), kierunek.normalize());
    grupa.add(walec);
    if (i < punkty.length - 1) {
      const kolano = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), mat);
      kolano.position.set(...p);
      grupa.add(kolano);
    }
  }
  return grupa;
}

/** Nawierzchnia Dojazdu: siatka z przekrojów pasa, z teksturą w metrach wzdłuż i w poprzek drogi. */
export function nawierzchnia({ przekroje }: PasDojazdu, mat: THREE.Material): THREE.Mesh {
  const naPrzekroj = przekroje[0]!.length;
  const pozycje = new Float32Array(przekroje.length * naPrzekroj * 3);
  const uv = new Float32Array(przekroje.length * naPrzekroj * 2);
  let wzdluz = 0;
  for (const [i, przekroj] of przekroje.entries()) {
    if (i > 0) {
      const [a, b] = [przekroje[i - 1]![naPrzekroj >> 1]!, przekroj[naPrzekroj >> 1]!];
      wzdluz += Math.hypot(b[0] - a[0], b[2] - a[2]);
    }
    for (const [j, punkt] of przekroj.entries()) {
      const k = i * naPrzekroj + j;
      pozycje.set(punkt, k * 3);
      uv.set([Math.hypot(punkt[0] - przekroj[0]![0], punkt[2] - przekroj[0]![2]), wzdluz], k * 2);
    }
  }
  const indeksy: number[] = [];
  for (let i = 0; i < przekroje.length - 1; i++) {
    for (let j = 0; j < naPrzekroj - 1; j++) {
      const a = i * naPrzekroj + j;
      const [b, c, e] = [a + 1, a + naPrzekroj, a + naPrzekroj + 1];
      indeksy.push(a, b, c, b, e, c);
    }
  }
  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute("position", new THREE.BufferAttribute(pozycje, 3));
  geometria.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geometria.setIndex(indeksy);
  geometria.computeVertexNormals();
  // Nawierzchnia leży tuż nad terenem; przesunięcie głębi chroni przed migotaniem z nim.
  // Na kopii, bo ten sam materiał mogą mieć elementy domu.
  const naTerenie = Object.assign(mat.clone(), { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  return new THREE.Mesh(geometria, naTerenie);
}
