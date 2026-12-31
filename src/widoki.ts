import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type { Sciana } from "./parametry";
import { klatkaLotu, lec as zacznijLot, POCZATEK, wyladuj as skonczLot, zmienPrzekroj, type StanWidoku } from "./stanWidoku";
import { celOrbity, poleWidzenia, przekrojZGory, SRODEK_DOMU, STEROWANIE_ORBITY, ujecieZGory, type Przekroj, type Tryb } from "./tryby";
import type { Ujecie } from "./widok";

/** Co widoki wiedzą o zbudowanym Modelu. */
export interface ModelWidokow {
  /** Widok startowy: narożnik wschodni Działki. */
  start: Ujecie;
  /** Obrys domu i ściana z wejściem do Widoku z góry. */
  obrysZWejsciem: { obrys: { dlugosc: number; szerokosc: number }; wejscie: Sciana };
  /** Wysokość podłogi poddasza nad ±0,00. */
  poziomPoddasza: number;
}

/** Spacer z punktu widzenia kamery: skąd się go zaczyna i jak się w nim ląduje. */
export interface SpacerWidokow {
  /** Ujęcie, od którego zaczyna się Spacer z Widoku startowego `start`. */
  ujecieStartu(start: Ujecie): Ujecie;
  /** Przelot do Spaceru się skończył w ujęciu `na`: od teraz kamerą steruje Spacer. */
  wyladuj(na: Ujecie): void;
  /** Tryb się zmienił: Spacer pokazuje albo chowa swoje sterowanie. */
  pokaz(wSpacerze: boolean): void;
}

/**
 * Kamera i sposób oglądania Modelu: Orbita (myszą i dotykiem: jeden palec obraca, dwa przybliżają i przesuwają),
 * przeloty między trybami, Widok z góry i Przekrój, z przełącznikami na stronie.
 * `naPrzekroj` zdejmuje części domu według Przekroju, gdy Model jest zbudowany.
 */
export function utworzWidoki({
  kamera,
  canvas,
  spacer,
  naPrzekroj,
}: {
  kamera: THREE.PerspectiveCamera;
  canvas: HTMLCanvasElement;
  spacer: () => SpacerWidokow;
  naPrzekroj: (p: Przekroj) => void;
}) {
  const orbita = new OrbitControls(kamera, canvas);
  orbita.target.set(...SRODEK_DOMU);
  orbita.enableDamping = true;
  Object.assign(orbita, STEROWANIE_ORBITY);

  const nawigacja = document.querySelector<HTMLElement>(".widoki")!;
  const podpis = document.querySelector<HTMLElement>(".podpis")!;
  const przyciskiTrybow = [...nawigacja.querySelectorAll<HTMLButtonElement>("button[data-tryb]")];
  const przyciskiPrzekroju = [...nawigacja.querySelectorAll<HTMLButtonElement>("button[data-przekroj]")];
  let stan: StanWidoku = POCZATEK;
  let model: ModelWidokow | null = null;

  /** Zdejmuje dach i poddasze według Przekroju i zaznacza go w przełączniku. */
  function ustawPrzekroj(p: Przekroj) {
    stan = zmienPrzekroj(stan, p);
    naPrzekroj(p);
    for (const przycisk of przyciskiPrzekroju) przycisk.setAttribute("aria-pressed", String(przycisk.dataset.przekroj === p));
  }

  /** Zaznacza tryb w przełączniku i pokazuje podpowiedź sterowania dla trybu. */
  function pokazTryb(t: Tryb) {
    nawigacja.dataset.tryb = t;
    podpis.dataset.tryb = t;
    for (const przycisk of przyciskiTrybow) przycisk.setAttribute("aria-pressed", String(przycisk.dataset.tryb === t));
    spacer().pokaz(t === "spacer");
  }

  /** Płynnie przenosi kamerę do ujęcia `na` i po przylocie przełącza sterowanie na tryb `t`. */
  function lec(na: Ujecie, t: Tryb) {
    // Cel na starcie leży w obecnym kierunku patrzenia, tak daleko jak cel docelowy, żeby kamera obracała się równo.
    const odleglosc = new THREE.Vector3(...na.cel).distanceTo(new THREE.Vector3(...na.miejsce));
    // Kierunek z kamery, a nie z celu Orbity, bo w trakcie innego przelotu kamera patrzy już gdzie indziej.
    const kierunek = kamera.getWorldDirection(new THREE.Vector3());
    const z: Ujecie = {
      miejsce: kamera.position.toArray(),
      cel: kamera.position.clone().addScaledVector(kierunek, odleglosc).toArray(),
    };
    const przed = stan;
    stan = zacznijLot(stan, { z, na, tryb: t, start: performance.now(), pole: kamera.fov });
    orbita.enabled = false;
    pokazTryb(t);
    // Spacer pokazuje cały dom; Przekrój jest tylko w Orbicie.
    if (stan.przekroj !== przed.przekroj || t === "spacer") ustawPrzekroj(stan.przekroj);
  }

  function wyladuj(na: Ujecie, t: Tryb) {
    stan = skonczLot(stan);
    if (t === "spacer") {
      orbita.enabled = false;
      spacer().wyladuj(na);
      return;
    }
    // Bez wygaszania jeden krok sterowania zeruje bezwładność sprzed przelotu, żeby kamera nie odjechała po przylocie.
    orbita.enableDamping = false;
    orbita.update();
    orbita.enableDamping = true;
    Object.assign(orbita, STEROWANIE_ORBITY);
    kamera.position.set(...na.miejsce);
    orbita.target.set(...na.cel);
    orbita.enabled = true;
    orbita.update();
  }

  for (const przycisk of przyciskiPrzekroju) {
    przycisk.addEventListener("click", () => ustawPrzekroj(przycisk.dataset.przekroj as Przekroj));
  }

  // „Z góry” to przelot, a nie tryb: kamera staje nad oglądaną kondygnacją, a dalej steruje się jak w Orbicie.
  document.querySelector<HTMLButtonElement>(".z-gory")!.addEventListener("click", () => {
    if (!model) return;
    ustawPrzekroj(przekrojZGory(stan.przekroj));
    lec(ujecieZGory({ ...model.obrysZWejsciem, podloga: podlogaPrzekroju(), proporcja: kamera.aspect }), "orbita");
  });

  for (const przycisk of przyciskiTrybow) {
    przycisk.addEventListener("click", () => {
      const t = przycisk.dataset.tryb as Tryb;
      // Także w trakcie przelotu: ponowne kliknięcie nie zmienia celu, np. Spacer nie przeskakuje do miejsca zdjęcia.
      if (t === stan.tryb || !model) return;
      if (t === "orbita") lec({ miejsce: kamera.position.toArray(), cel: celOrbity(kamera.position.toArray()) }, "orbita");
      else lec(spacer().ujecieStartu(model.start), "spacer");
    });
  }

  /** Podłoga kondygnacji, którą pokazuje Przekrój: parteru albo poddasza. */
  const podlogaPrzekroju = () => (stan.przekroj === "parter" ? 0 : model!.poziomPoddasza);

  return {
    get stan() {
      return stan;
    },
    ustawPrzekroj,
    podlogaPrzekroju,
    /** Model jest zbudowany: strona otwiera się w Orbicie z Widoku startowego, z przełącznikami na ekranie. */
    podlacz(m: ModelWidokow) {
      model = m;
      kamera.position.set(...m.start.miejsce);
      orbita.target.set(...m.start.cel);
      pokazTryb(stan.tryb);
      nawigacja.hidden = false;
    },
    /** Pole widzenia trybu przy obecnej proporcji ekranu; w trakcie przelotu zmienia je przelot. */
    dopasujPole() {
      if (!stan.lot) kamera.fov = poleWidzenia(stan.tryb, kamera.aspect);
    },
    /** Klatka przelotu albo Orbity w chwili `teraz` (ms); `false`, gdy kamerą steruje Spacer. */
    klatka(teraz: number): boolean {
      const lot = stan.lot;
      if (lot) {
        const { ujecie, pole, koniec } = klatkaLotu(lot, teraz, kamera.aspect);
        kamera.position.set(...ujecie.miejsce);
        kamera.lookAt(...ujecie.cel);
        kamera.fov = pole;
        kamera.updateProjectionMatrix();
        if (koniec) wyladuj(lot.na, lot.tryb);
        return true;
      }
      if (stan.tryb === "spacer") return false;
      orbita.update();
      return true;
    },
  };
}

export type Widoki = ReturnType<typeof utworzWidoki>;
