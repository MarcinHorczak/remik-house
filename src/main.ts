import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import plikParametrow from "../model/parametry.json";
import {
  bryla,
  type Belka,
  type OknoDachoweBryly,
  type OtworBryly,
  type Pryzma,
  type Punkt3,
  type ScianaBryly,
} from "./bryla";
import { SCIANY, wczytajParametry } from "./parametry";
import type { Taras } from "./tarasy";

const canvas = document.querySelector<HTMLCanvasElement>("#scena")!;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const scena = new THREE.Scene();
scena.background = new THREE.Color(0xdfe8ef);

const kamera = new THREE.PerspectiveCamera(45, 1, 0.1, 1000);
kamera.position.set(16, 9, 18);

const orbita = new OrbitControls(kamera, canvas);
orbita.target.set(0, 3, 0);
orbita.enableDamping = true;
orbita.maxPolarAngle = Math.PI / 2 - 0.02;
orbita.minDistance = 3;
orbita.maxDistance = 120;

scena.add(new THREE.HemisphereLight(0xffffff, 0x8a9a7a, 1.2));
const slonce = new THREE.DirectionalLight(0xffffff, 1.6);
slonce.position.set(10, 20, 15);
scena.add(slonce);

const grunt = new THREE.Mesh(
  new THREE.CircleGeometry(60, 64),
  new THREE.MeshLambertMaterial({ color: 0x9fb48a }),
);
grunt.rotation.x = -Math.PI / 2;
scena.add(grunt);

const material = {
  tynk: new THREE.MeshLambertMaterial({ color: 0xf4f2ee }),
  blacha: new THREE.MeshLambertMaterial({ color: 0x3a3d40 }),
  drewno: new THREE.MeshLambertMaterial({ color: 0xb98a5a }),
  stolarka: new THREE.MeshLambertMaterial({ color: 0x33363a }),
  szyba: new THREE.MeshLambertMaterial({ color: 0x4a5b68 }),
  cegla: new THREE.MeshLambertMaterial({ color: 0x4a3b36 }),
  deska: new THREE.MeshLambertMaterial({ color: 0xa87a4c }),
  cokol: new THREE.MeshLambertMaterial({ color: 0x8c8c88 }),
};

/** Wyciąga przekrój (z, y) wzdłuż osi x, z bryłą wyśrodkowaną w x = srodekX. */
function siatka(pryzma: Pryzma, mat: THREE.Material): THREE.Mesh {
  const ksztalt = new THREE.Shape(pryzma.przekroj.map(([z, y]) => new THREE.Vector2(z, y)));
  const geometria = new THREE.ExtrudeGeometry(ksztalt, { depth: pryzma.dlugosc, bevelEnabled: false });
  geometria.translate(0, 0, -pryzma.dlugosc / 2);
  geometria.rotateY(-Math.PI / 2); // oś wyciągnięcia → x, oś przekroju → z
  geometria.translate(pryzma.srodekX ?? 0, 0, 0);
  return new THREE.Mesh(geometria, mat);
}

function prostopadloscian(od: Punkt3, d: Punkt3, mat: THREE.Material): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(d[0] - od[0], d[1] - od[1], d[2] - od[2]), mat);
  mesh.position.set((od[0] + d[0]) / 2, (od[1] + d[1]) / 2, (od[2] + d[2]) / 2);
  return mesh;
}

/** Podest, stopnie i zadaszenie tarasu. */
function taras(t: Taras): THREE.Group {
  const grupa = new THREE.Group();
  grupa.add(prostopadloscian(t.podest.od, t.podest.do, material.deska));
  for (const s of t.stopnie) grupa.add(prostopadloscian(s.od, s.do, material.deska));
  const z = t.zadaszenie;
  if (z) {
    const ksztalt = new THREE.Shape(z.dach.przekroj.map(([x, y]) => new THREE.Vector2(x, y)));
    const dach = new THREE.Mesh(
      new THREE.ExtrudeGeometry(ksztalt, { depth: z.dach.doZ - z.dach.odZ, bevelEnabled: false }),
      material.blacha,
    );
    dach.position.z = z.dach.odZ;
    grupa.add(dach);
    for (const s of z.slupy) grupa.add(prostopadloscian(s.od, s.do, material.drewno));
    for (const element of [z.oczep, ...z.zastrzaly]) grupa.add(belka(element));
  }
  return grupa;
}

function belka({ od, do: d, przekroj }: Belka): THREE.Mesh {
  const a = new THREE.Vector3(...od);
  const kierunek = new THREE.Vector3(...d).sub(a);
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(przekroj, przekroj, kierunek.length()), material.drewno);
  mesh.position.copy(a).addScaledVector(kierunek, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), kierunek.normalize());
  return mesh;
}

/** Ściana z otworami jako grupa w układzie (u, v, w) lica; w niej też stolarka otworów. */
function sciana(s: ScianaBryly, otwory: OtworBryly[]): THREE.Group {
  const ksztalt = new THREE.Shape(s.obrys.map(([u, v]) => new THREE.Vector2(u, v)));
  for (const { od, do: d } of s.otwory) {
    ksztalt.holes.push(
      new THREE.Path([
        new THREE.Vector2(od[0], od[1]),
        new THREE.Vector2(d[0], od[1]),
        new THREE.Vector2(d[0], d[1]),
        new THREE.Vector2(od[0], d[1]),
      ]),
    );
  }
  const grupa = new THREE.Group();
  grupa.add(new THREE.Mesh(new THREE.ExtrudeGeometry(ksztalt, { depth: s.grubosc, bevelEnabled: false }), material.tynk));

  const [kx, kz] = s.kierunek;
  grupa.matrixAutoUpdate = false;
  grupa.matrix.makeBasis(new THREE.Vector3(kx, 0, kz), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-kz, 0, kx));
  grupa.matrix.setPosition(...s.poczatek);

  // Stolarka osadzona 12 cm za licem zewnętrznym.
  const doWnetrza = s.licoZewnetrzne === 0 ? 1 : -1;
  const w = s.licoZewnetrzne + doWnetrza * 0.12;
  const rama = 0.06;
  for (const o of otwory) {
    const [u0, v0] = o.prostokat.od;
    const [u1, v1] = o.prostokat.do;
    const wypelnienie = o.rodzaj === "drzwi" ? material.stolarka : material.szyba;
    grupa.add(prostopadloscian([u0, v0, w - 0.01], [u1, v1, w + 0.01], wypelnienie));
    for (const [od, d] of [
      [[u0, v0], [u0 + rama, v1]],
      [[u1 - rama, v0], [u1, v1]],
      [[u0, v1 - rama], [u1, v1]],
      [[u0, v0], [u1, v0 + rama]],
    ] as const) {
      grupa.add(prostopadloscian([od[0], od[1], w - 0.04], [d[0], d[1], w + 0.04], material.stolarka));
    }
  }
  return grupa;
}

function oknoDachowe(o: OknoDachoweBryly): THREE.Group {
  const grupa = new THREE.Group();
  grupa.add(prostopadloscian([-o.szerokosc / 2, 0, -o.dlugosc / 2], [o.szerokosc / 2, 0.08, o.dlugosc / 2], material.stolarka));
  grupa.add(
    prostopadloscian([-o.szerokosc / 2 + 0.06, 0.08, -o.dlugosc / 2 + 0.06], [o.szerokosc / 2 - 0.06, 0.09, o.dlugosc / 2 - 0.06], material.szyba),
  );
  grupa.position.set(...o.srodek);
  // Na połaci północnej spadek opada ku −z, na południowej ku +z.
  grupa.rotation.x = (o.strona * o.nachylenie * Math.PI) / 180;
  return grupa;
}

try {
  const parametry = wczytajParametry(plikParametrow);
  const b = bryla(parametry);
  for (const nazwa of SCIANY) {
    scena.add(sciana(b.sciany[nazwa], b.otwory.filter((o) => o.sciana === nazwa)));
  }
  for (const polac of b.polacie) scena.add(siatka(polac, material.blacha));
  for (const podbitka of b.podbitki) scena.add(siatka(podbitka, material.drewno));
  for (const o of b.oknaDachowe) scena.add(oknoDachowe(o));
  scena.add(prostopadloscian(b.komin.od, b.komin.do, material.cegla));
  for (const element of b.wiazary) scena.add(belka(element));
  for (const t of b.tarasy) scena.add(taras(t));
  grunt.position.y = b.teren;
  // Cokół od wyrównanego terenu do ±0,00 pod całym obrysem domu.
  const { dlugosc, szerokosc } = parametry.obrys;
  scena.add(prostopadloscian([-dlugosc / 2, b.teren, -szerokosc / 2], [dlugosc / 2, 0, szerokosc / 2], material.cokol));
} catch (blad) {
  const komunikat = document.createElement("p");
  komunikat.className = "blad";
  komunikat.textContent = `Nie udało się zbudować Modelu. ${blad instanceof Error ? blad.message : String(blad)}`;
  document.querySelector(".podpis")!.append(komunikat);
  throw blad;
}

function dopasujRozmiar() {
  const { clientWidth: w, clientHeight: h } = canvas;
  renderer.setSize(w, h, false);
  kamera.aspect = w / h;
  kamera.updateProjectionMatrix();
}
window.addEventListener("resize", dopasujRozmiar);
dopasujRozmiar();

renderer.setAnimationLoop(() => {
  orbita.update();
  renderer.render(scena, kamera);
});
