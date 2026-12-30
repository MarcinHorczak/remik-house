/**
 * Generuje gotowe modele okuć (klamkę i zawias) do public/wystroj/okucia jako pliki glTF z osadzonym buforem.
 * Okucia mają stały rozmiar, więc według ADR 0002 są gotowymi modelami, a nie częścią parametrów.
 * Uruchomienie: npm run okucia.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** Czarny, satynowy metal okuć jak czarne akcenty na Wizualizacji. */
const METAL = { kolor: [0.035, 0.035, 0.035, 1], metalicznosc: 0.85, szorstkosc: 0.35 };

/**
 * Klamka w metrach: rozeta na licu skrzydła w punkcie (0, 0, 0), szyjka wzdłuż +z (od lica) i dźwignia wzdłuż −x,
 * czyli w stronę zawiasów, gdy +x wskazuje krawędź skrzydła z zamkiem.
 */
function klamka(): THREE.BufferGeometry {
  const rozeta = new THREE.CylinderGeometry(0.026, 0.026, 0.008, 40).rotateX(Math.PI / 2).translate(0, 0, 0.004);
  const fazaRozety = new THREE.CylinderGeometry(0.022, 0.026, 0.003, 40).rotateX(Math.PI / 2).translate(0, 0, 0.0095);
  const szyjka = new THREE.CylinderGeometry(0.0085, 0.0085, 0.05, 24).rotateX(Math.PI / 2).translate(0, 0, 0.035);
  const kolanko = new THREE.SphereGeometry(0.0105, 24, 16).translate(0, 0, 0.06);
  const dzwignia = new THREE.CapsuleGeometry(0.0095, 0.115, 8, 24).rotateZ(Math.PI / 2).translate(-0.0575, 0, 0.06);
  return polacz([rozeta, fazaRozety, szyjka, kolanko, dzwignia]);
}

/** Zawias czopowy w metrach: pionowy walec ze środkiem w (0, 0, 0) i zaokrąglonymi końcami. */
function zawias(): THREE.BufferGeometry {
  const walec = new THREE.CylinderGeometry(0.0085, 0.0085, 0.1, 24);
  const gora = new THREE.SphereGeometry(0.0085, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 0.05, 0);
  const dol = new THREE.SphereGeometry(0.0085, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).translate(0, -0.05, 0);
  const przegub = new THREE.CylinderGeometry(0.0095, 0.0095, 0.004, 24);
  return polacz([walec, gora, dol, przegub]);
}

function polacz(czesci: THREE.BufferGeometry[]): THREE.BufferGeometry {
  for (const c of czesci) c.deleteAttribute("uv");
  return mergeGeometries(czesci.map((c) => (c.index ? c.toNonIndexed() : c)))!;
}

/** Plik glTF 2.0 z jedną siatką (pozycje i normalne) w osadzonym buforze i materiałem metalu. */
function gltf(nazwa: string, geometria: THREE.BufferGeometry): string {
  const pozycje = geometria.getAttribute("position").array as Float32Array;
  const normalne = geometria.getAttribute("normal").array as Float32Array;
  geometria.computeBoundingBox();
  const { min, max } = geometria.boundingBox!;
  const bufor = Buffer.concat([Buffer.from(pozycje.buffer, pozycje.byteOffset, pozycje.byteLength), Buffer.from(normalne.buffer, normalne.byteOffset, normalne.byteLength)]);
  const liczba = pozycje.length / 3;
  return JSON.stringify({
    asset: { version: "2.0", generator: "remek-house scripts/okucia.ts", copyright: "CC0 1.0" },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0, name: nazwa }],
    meshes: [{ name: nazwa, primitives: [{ attributes: { POSITION: 0, NORMAL: 1 }, material: 0 }] }],
    materials: [
      {
        name: "czarny metal",
        pbrMetallicRoughness: { baseColorFactor: METAL.kolor, metallicFactor: METAL.metalicznosc, roughnessFactor: METAL.szorstkosc },
      },
    ],
    accessors: [
      { bufferView: 0, componentType: 5126, count: liczba, type: "VEC3", min: min.toArray(), max: max.toArray() },
      { bufferView: 1, componentType: 5126, count: liczba, type: "VEC3" },
    ],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: pozycje.byteLength, target: 34962 },
      { buffer: 0, byteOffset: pozycje.byteLength, byteLength: normalne.byteLength, target: 34962 },
    ],
    buffers: [{ byteLength: bufor.byteLength, uri: `data:application/octet-stream;base64,${bufor.toString("base64")}` }],
  });
}

const katalog = new URL("../public/wystroj/okucia/", import.meta.url);
mkdirSync(katalog, { recursive: true });
writeFileSync(new URL("klamka.gltf", katalog), gltf("klamka", klamka()));
writeFileSync(new URL("zawias.gltf", katalog), gltf("zawias", zawias()));
console.log("Zapisano public/wystroj/okucia/klamka.gltf i zawias.gltf");
