import * as THREE from "three";
import { srodekKomorki, wysokoscTerenu, type Okolica, type Punkt2180 } from "./okolica";
import type { Posadowienie } from "./posadowienie";

/** Szerokość pasa granicy Działki na terenie i jego wzniesienie nad terenem, w metrach. */
const GRANICA = { szerokosc: 0.35, nadTerenem: 0.12, krok: 0.5, kolor: 0xffc61a };

/**
 * Teren Okolicy z ortofotomapą i granicą Działki w układzie lokalnym domu:
 * x i z jak w bryle, y w metrach od ±0,00 parteru.
 */
export function scenaOkolicy(o: Okolica, d: Posadowienie, ortofotomapa: THREE.Texture): THREE.Group {
  const grupa = new THREE.Group();
  grupa.add(teren(o, d, ortofotomapa));
  grupa.add(granica(o, d));
  return grupa;
}

function teren(o: Okolica, d: Posadowienie, ortofotomapa: THREE.Texture): THREE.Mesh {
  const { kolumny, wiersze, zasieg } = o;
  const pozycje = new Float32Array(kolumny * wiersze * 3);
  const uv = new Float32Array(kolumny * wiersze * 2);
  for (let w = 0; w < wiersze; w++) {
    for (let k = 0; k < kolumny; k++) {
      const i = w * kolumny + k;
      const punkt = srodekKomorki(o, w, k);
      const [x, z] = d.zeSwiata(punkt);
      pozycje.set([x, d.teren[i]! - d.poziomZero, z], i * 3);
      uv.set([(punkt[0] - zasieg.zachod) / (zasieg.wschod - zasieg.zachod), (punkt[1] - zasieg.poludnie) / (zasieg.polnoc - zasieg.poludnie)], i * 2);
    }
  }
  const indeksy: number[] = [];
  for (let w = 0; w < wiersze - 1; w++) {
    for (let k = 0; k < kolumny - 1; k++) {
      const a = w * kolumny + k;
      const [b, c, e] = [a + 1, a + kolumny, a + kolumny + 1];
      // Wiersze biegną na południe, kolumny na wschód: trójkąty a–c–b i b–c–e patrzą w górę.
      indeksy.push(a, c, b, b, c, e);
    }
  }
  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute("position", new THREE.BufferAttribute(pozycje, 3));
  geometria.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geometria.setIndex(indeksy);
  geometria.computeVertexNormals();
  ortofotomapa.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(geometria, new THREE.MeshLambertMaterial({ map: ortofotomapa }));
}

/** Pas wzdłuż granicy Działki, położony na wyrównanym terenie. */
function granica(o: Okolica, d: Posadowienie): THREE.Mesh {
  const punkty: Punkt2180[] = [];
  for (const [i, a] of o.granica.entries()) {
    const b = o.granica[(i + 1) % o.granica.length]!;
    const odcinki = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / GRANICA.krok));
    for (let s = 0; s < odcinki; s++) {
      punkty.push([a[0] + ((b[0] - a[0]) * s) / odcinki, a[1] + ((b[1] - a[1]) * s) / odcinki]);
    }
  }

  const pozycje: number[] = [];
  const pol = GRANICA.szerokosc / 2;
  // Pierścień zamknięty: ostatni wierzchołek pasa powtarza pierwszy, żeby pas nie miał szwu.
  for (let j = 0; j <= punkty.length; j++) {
    const i = j % punkty.length;
    const punkt = punkty[i]!;
    // Kierunek prostopadły do granicy: średnia z sąsiednich odcinków.
    const poprzedni = punkty[(i - 1 + punkty.length) % punkty.length]!;
    const nastepny = punkty[(i + 1) % punkty.length]!;
    const [x0, z0] = d.zeSwiata(poprzedni);
    const [x1, z1] = d.zeSwiata(nastepny);
    const dlugosc = Math.hypot(x1 - x0, z1 - z0);
    const [nx, nz] = [(-(z1 - z0) / dlugosc) * pol, ((x1 - x0) / dlugosc) * pol];
    const [x, z] = d.zeSwiata(punkt);
    const y = wysokoscTerenu(o, punkt, d.teren) - d.poziomZero + GRANICA.nadTerenem;
    pozycje.push(x - nx, y, z - nz, x + nx, y, z + nz);
  }
  const indeksy: number[] = [];
  for (let i = 0; i < punkty.length; i++) {
    const a = i * 2;
    indeksy.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute("position", new THREE.Float32BufferAttribute(pozycje, 3));
  geometria.setIndex(indeksy);
  return new THREE.Mesh(
    geometria,
    new THREE.MeshBasicMaterial({ color: GRANICA.kolor, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }),
  );
}
