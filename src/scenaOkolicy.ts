import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { posadzBudynki, siatkaBudynkow, type Budynek, type BudynkiWKolorze } from "./budynki";
import type { Drzewo } from "./drzewa";
import { srodekKomorki, wysokoscTerenu, type Okolica, type Punkt2180 } from "./okolica";
import type { Posadowienie } from "./posadowienie";

/** Szerokość pasa granicy Działki na terenie i jego wzniesienie nad terenem, w metrach. */
const GRANICA = { szerokosc: 0.35, nadTerenem: 0.12, krok: 0.5, kolor: 0xffc61a };

/**
 * Uproszczone drzewa. `spodKorony` to wysokość spodu korony jako część wysokości drzewa,
 * `pien` to wysokość pnia (sięga w głąb korony), `cieniDol` to jasność spodu korony względem wierzchołka.
 */
const DRZEWO = {
  iglaste: { spodKorony: 0.18, pien: 0.4, pietra: 3, odcien: [0.36, 0.42], nasycenie: 0.35, jasnosc: [0.13, 0.2] },
  lisciaste: { spodKorony: 0.35, pien: 0.6, platy: 6, warianty: 3, odcien: [0.2, 0.28], nasycenie: 0.45, jasnosc: [0.22, 0.32] },
  minPromien: 0.8,
  cienDol: 0.55,
  kolorPnia: 0x4e3d30,
  zaglebienie: 0.3,
} as const;

/**
 * Teren Okolicy z ortofotomapą, granicą Działki, drzewami i sąsiednimi budynkami,
 * w układzie lokalnym domu: x i z jak w bryle, y w metrach od ±0,00 parteru.
 */
export function scenaOkolicy(
  o: Okolica,
  d: Posadowienie,
  ortofotomapa: THREE.Texture,
  drzewa: Drzewo[],
  budynki: Budynek[],
  wKolorze: BudynkiWKolorze,
): THREE.Group {
  const grupa = new THREE.Group();
  grupa.add(teren(o, d, ortofotomapa));
  grupa.add(granica(o, d));
  grupa.add(...lasy(o, d, drzewa));
  grupa.add(siatkaBudynkow(posadzBudynki(budynki, o, d.teren), d, o.granica, wKolorze));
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

/**
 * Drzewa w uproszczonej formie: iglaste jako piętrowe stożki, liściaste jako nieregularne korony z kilku brył,
 * w wysokości, promieniu korony i rodzaju z danych. Każdy kształt to jedna siatka instancji,
 * żeby tysiące drzew rysowały się płynnie na telefonie.
 */
function lasy(o: Okolica, d: Posadowienie, drzewa: Drzewo[]): THREE.InstancedMesh[] {
  const ksztalty = [koronaIglasta(), ...Array.from({ length: DRZEWO.lisciaste.warianty }, (_, i) => koronaLisciasta(i + 1))];
  const ktory = ([e, n, , , rodzaj]: Drzewo) =>
    rodzaj === "iglaste" ? 0 : 1 + Math.floor(losowe(e, n, 1) * DRZEWO.lisciaste.warianty);
  const liczby = ksztalty.map((_, k) => drzewa.filter((t) => ktory(t) === k).length);
  const materialKorony = new THREE.MeshLambertMaterial({ vertexColors: true });
  const korony = ksztalty.map((g, k) => new THREE.InstancedMesh(g, materialKorony, liczby[k]!));
  const pnie = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.6, 1, 1, 6, 1, true).translate(0, 0.5, 0),
    new THREE.MeshLambertMaterial({ color: DRZEWO.kolorPnia }),
    drzewa.length,
  );

  const macierz = new THREE.Matrix4();
  const kolor = new THREE.Color();
  const nastepny = korony.map(() => 0);
  for (const [i, t] of drzewa.entries()) {
    const [e, n, h, promien, rodzaj] = t;
    const styl = DRZEWO[rodzaj];
    const [x, z] = d.zeSwiata([e, n]);
    const y = wysokoscTerenu(o, [e, n], d.teren) - d.poziomZero - DRZEWO.zaglebienie;
    const grubosc = 0.08 + 0.012 * h;
    pnie.setMatrixAt(i, macierz.makeScale(grubosc, h * styl.pien + DRZEWO.zaglebienie, grubosc).setPosition(x, y, z));

    // Korona od spodu do wierzchołka drzewa, obrócona losowo wokół pionu, żeby jednakowe kształty się nie powtarzały.
    const k = ktory(t);
    const r = Math.max(promien, DRZEWO.minPromien);
    const spod = y + DRZEWO.zaglebienie + h * styl.spodKorony;
    macierz.makeRotationY(losowe(e, n, 2) * Math.PI * 2).scale(new THREE.Vector3(r, h * (1 - styl.spodKorony), r));
    korony[k]!.setMatrixAt(nastepny[k]!, macierz.setPosition(x, spod, z));
    const [l0, l1] = styl.jasnosc;
    const [o0, o1] = styl.odcien;
    korony[k]!.setColorAt(nastepny[k]!++, kolor.setHSL(o0 + losowe(e, n, 3) * (o1 - o0), styl.nasycenie, l0 + losowe(e, n, 4) * (l1 - l0)));
  }
  for (const siatka of [pnie, ...korony]) {
    siatka.instanceMatrix.needsUpdate = true;
    siatka.computeBoundingSphere();
  }
  return [pnie, ...korony];
}

/** Deterministyczna liczba z [0, 1) dla położenia drzewa, żeby wygląd był ten sam przy każdym wczytaniu. */
function losowe(e: number, n: number, ziarno: number): number {
  const x = Math.sin(e * 12.9898 + n * 78.233 + ziarno * 37.719) * 43758.5453;
  return x - Math.floor(x);
}

/** Przyciemnia spód korony: jasność rośnie liniowo od `DRZEWO.cienDol` przy y = 0 do 1 przy y = 1. */
function cienKorony(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const pozycje = g.getAttribute("position");
  const kolory = new Float32Array(pozycje.count * 3);
  for (let i = 0; i < pozycje.count; i++) {
    const j = DRZEWO.cienDol + (1 - DRZEWO.cienDol) * Math.min(1, Math.max(0, pozycje.getY(i)));
    kolory.set([j, j, j], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(kolory, 3));
  return g;
}

/** Korona iglasta: piętra stożków w jednostkowym walcu (promień 1, od y = 0 do 1), szersze u dołu. */
function koronaIglasta(): THREE.BufferGeometry {
  const { pietra } = DRZEWO.iglaste;
  const czesci = Array.from({ length: pietra }, (_, i) => {
    const wysokosc = 0.55 - i * 0.08;
    const dol = (i / pietra) * 0.62;
    const promien = 1 - i * 0.24;
    return new THREE.ConeGeometry(promien, wysokosc, 9, 1, true).translate(0, dol + wysokosc / 2, 0);
  });
  // Ostatnie piętro kończy się w wierzchołku drzewa.
  const gora = czesci.at(-1)!;
  gora.computeBoundingBox();
  gora.translate(0, 1 - gora.boundingBox!.max.y, 0);
  return cienKorony(mergeGeometries(czesci.map((c) => c.toNonIndexed()))!);
}

/** Korona liściasta: kilka spłaszczonych brył w różnych miejscach, razem w jednostkowym walcu (promień 1, y od 0 do 1). */
function koronaLisciasta(ziarno: number): THREE.BufferGeometry {
  const { platy } = DRZEWO.lisciaste;
  const czesci = Array.from({ length: platy }, (_, i) => {
    const kat = (i / platy) * Math.PI * 2 + losowe(ziarno, i, 5);
    const odSrodka = i === 0 ? 0 : 0.5 + 0.2 * losowe(ziarno, i, 6);
    const promien = i === 0 ? 0.65 : 0.38 + 0.12 * losowe(ziarno, i, 7);
    const wysokosc = i === 0 ? 0.7 : 0.25 + 0.55 * losowe(ziarno, i, 8);
    return new THREE.IcosahedronGeometry(promien, 1)
      .scale(1, 0.85, 1)
      .translate(Math.cos(kat) * odSrodka, wysokosc, Math.sin(kat) * odSrodka);
  });
  const korona = mergeGeometries(czesci.map((c) => c.toNonIndexed()))!;
  // Dopasowanie do jednostkowego walca: spód w 0, wierzchołek w 1, najdalszy punkt w promieniu 1.
  korona.computeBoundingBox();
  const { min, max } = korona.boundingBox!;
  const pozycje = korona.getAttribute("position");
  let zasieg = 0;
  for (let i = 0; i < pozycje.count; i++) zasieg = Math.max(zasieg, Math.hypot(pozycje.getX(i), pozycje.getZ(i)));
  korona.translate(0, -min.y, 0).scale(1 / zasieg, 1 / (max.y - min.y), 1 / zasieg);
  korona.computeVertexNormals();
  return cienKorony(korona);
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
