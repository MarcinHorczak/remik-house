import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import plikParametrow from "../model/parametry.json";
import { bryla, type Pryzma } from "./bryla";
import { wczytajParametry } from "./parametry";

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

/** Wyciąga przekrój (z, y) wzdłuż osi x, z bryłą wyśrodkowaną w x = 0. */
function siatka(pryzma: Pryzma, material: THREE.Material): THREE.Mesh {
  const ksztalt = new THREE.Shape(pryzma.przekroj.map(([z, y]) => new THREE.Vector2(z, y)));
  const geometria = new THREE.ExtrudeGeometry(ksztalt, { depth: pryzma.dlugosc, bevelEnabled: false });
  geometria.translate(0, 0, -pryzma.dlugosc / 2);
  geometria.rotateY(-Math.PI / 2); // oś wyciągnięcia → x, oś przekroju → z
  return new THREE.Mesh(geometria, material);
}

try {
  const b = bryla(wczytajParametry(plikParametrow));
  scena.add(siatka(b.korpus, new THREE.MeshLambertMaterial({ color: 0xf4f2ee })));
  const blacha = new THREE.MeshLambertMaterial({ color: 0x3a3d40 });
  for (const polac of b.polacie) scena.add(siatka(polac, blacha));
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
