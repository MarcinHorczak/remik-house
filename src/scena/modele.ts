import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { Parametry } from "../parametry";
import type { Okucie } from "../stolarka";
import type { RozmiaryModeli } from "../wystroj";

/** Gotowe modele okuć i Wystroju (ADR 0002) z rozmiarami modeli Wystroju po wczytaniu. */
export interface GotoweModele {
  okucia: Record<Okucie["model"], THREE.Object3D>;
  modeleWystroju: Map<string, THREE.Object3D>;
  rozmiaryModeli: RozmiaryModeli;
}

const MODELE_OKUC: readonly Okucie["model"][] = ["klamka", "zawias"];

/** Wczytuje okucia i modele Wystroju użyte w parametrach; rzuca błąd z nazwą modelu, którego nie da się wczytać. */
export async function wczytajModele(parametry: Parametry): Promise<GotoweModele> {
  const wczytywacz = new GLTFLoader();
  const okucia = {} as Record<Okucie["model"], THREE.Object3D>;
  const modeleOkuc = await Promise.all(
    MODELE_OKUC.map(async (nazwa) => {
      const plik = await wczytywacz.loadAsync(`${import.meta.env.BASE_URL}wystroj/okucia/${nazwa}.gltf`).catch(() => {
        throw new Error(`Nie udało się wczytać modelu okucia „${nazwa}”.`);
      });
      return [nazwa, plik.scene] as const;
    }),
  );
  for (const [nazwa, model] of modeleOkuc) okucia[nazwa] = model;
  // Modele Wystroju: każdy osadzony środkiem podstawy w początku układu, żeby stawiać go na podłodze albo meblu.
  const modeleWystroju = new Map<string, THREE.Object3D>();
  const rozmiaryModeli: RozmiaryModeli = {};
  await Promise.all(
    [...new Set([...parametry.wystroj.parter, ...parametry.wystroj.poddasze].flatMap((e) => (e.rodzaj === "model" ? [e.model] : [])))].map(async (nazwa) => {
      const plik = await wczytywacz.loadAsync(`${import.meta.env.BASE_URL}wystroj/${nazwa}/${nazwa}.gltf`).catch(() => {
        throw new Error(`Nie udało się wczytać modelu Wystroju „${nazwa}”.`);
      });
      const pudlo = new THREE.Box3().setFromObject(plik.scene);
      const [srodek, rozmiar] = [pudlo.getCenter(new THREE.Vector3()), pudlo.getSize(new THREE.Vector3())];
      plik.scene.position.sub(new THREE.Vector3(srodek.x, pudlo.min.y, srodek.z));
      modeleWystroju.set(nazwa, new THREE.Group().add(plik.scene));
      rozmiaryModeli[nazwa] = [rozmiar.x, rozmiar.y, rozmiar.z];
    }),
  );
  return { okucia, modeleWystroju, rozmiaryModeli };
}
