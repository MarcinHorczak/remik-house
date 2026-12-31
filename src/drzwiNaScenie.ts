import * as THREE from "three";
import { CZAS_RUCHU, drzwiWZasiegu, moznaPrzelozyc, napisDrzwi, stanDrzwi, type SkrzydloDrzwi } from "./drzwi";
import type { Stopy } from "./spacer";
import { wSpacerze, type StanWidoku } from "./stanWidoku";

/** Z jakiej odległości (m) od oka da się kliknąć skrzydło. */
const ZASIEG_KLIKNIECIA = 2.5;

/** Drzwi w zbudowanym Modelu: skrzydła z Rzutu, obiekty, które się ruszają, i siatki do wskazywania kursorem. */
export interface DrzwiModelu {
  skrzydla: SkrzydloDrzwi[];
  obiekty: THREE.Object3D[];
  /** Skrzydło z okuciami w każdych drzwiach: to, co wskazuje się kursorem. */
  siatki: THREE.Object3D[];
  /** Dom, którego ściany zasłaniają drzwi przed kursorem; bez terenu i Okolicy, żeby wskazywanie było szybkie. */
  dom: THREE.Object3D;
}

/**
 * Otwierane drzwi w Spacerze: kliknięciem albo stuknięciem w skrzydło, klawiszem E albo przyciskiem drzwi (na telefonie
 * główny sposób otwierania, na komputerze napis dla klawisza E, który też da się kliknąć). Na starcie wszystkie drzwi
 * są zamknięte; stan nie jest zapamiętywany między wczytaniami strony.
 */
export function drzwiNaScenie({
  kamera,
  canvas,
  dotyk,
  stan,
  stopy,
  odswiezCienie,
}: {
  kamera: THREE.PerspectiveCamera;
  canvas: HTMLCanvasElement;
  dotyk: boolean;
  stan: () => StanWidoku;
  stopy: () => Stopy;
  odswiezCienie: () => void;
}) {
  let drzwi: (DrzwiModelu & { stan: ReturnType<typeof stanDrzwi> }) | null = null;
  /** Do kiedy (ms) jakieś skrzydło jest w ruchu: do tego czasu skrzydła i cienie ustawia się w każdej klatce. */
  let ruchDo = -Infinity;
  /** Do kiedy (ms) przycisk drzwi mówi, że trzeba się odsunąć, bo skrzydło zahaczyłoby o oglądającego. */
  let odsunSieDo = -Infinity;
  const przycisk = document.querySelector<HTMLButtonElement>(".podpowiedz-drzwi")!;
  const promien = new THREE.Raycaster();

  const otwarcia = (czas: number) => drzwi!.skrzydla.map((_, i) => drzwi!.stan.otwarcie(i, czas));

  /** Otwiera albo zamyka drzwi `i`, chyba że skrzydło zahaczyłoby o oglądającego. */
  function przelacz(i: number) {
    if (!drzwi) return;
    const czas = performance.now();
    const teraz = drzwi.stan.otwarcie(i, czas);
    if (!moznaPrzelozyc(drzwi.skrzydla[i]!, stopy(), teraz, drzwi.stan.otwarte(i) ? 0 : 1)) {
      odsunSieDo = czas + 1500;
      return;
    }
    drzwi.stan.przelacz(i, czas);
    ruchDo = czas + CZAS_RUCHU;
  }

  /** Indeks drzwi pod wskaźnikiem w (x, y) ekranu, w zasięgu ręki, albo −1. */
  function podWskaznikiem(x: number, y: number): number {
    if (!drzwi) return -1;
    const { left, top, width, height } = canvas.getBoundingClientRect();
    promien.setFromCamera(new THREE.Vector2(((x - left) / width) * 2 - 1, -((y - top) / height) * 2 + 1), kamera);
    promien.far = ZASIEG_KLIKNIECIA;
    // Najbliższa ściana albo mebel, które zasłaniają drzwi.
    const wSkrzydle = (obiekt: THREE.Object3D) => drzwi!.siatki.some((s) => s === obiekt || s.getObjectById(obiekt.id));
    const zaslona = promien.intersectObject(drzwi.dom, true).find((t) => !wSkrzydle(t.object))?.distance ?? Infinity;
    // Skrzydło w obecnym położeniu albo przejście, które zamyka: stuknięcie w puste przejście też je zamyka.
    let najblizsze = -1;
    let odleglosc = Math.min(zaslona, ZASIEG_KLIKNIECIA);
    for (const [i, s] of drzwi.skrzydla.entries()) {
      const wSkrzydlo = promien.intersectObject(drzwi.siatki[i]!, true)[0]?.distance ?? Infinity;
      const punkt = promien.ray.intersectBox(new THREE.Box3(new THREE.Vector3(...s.zamkniete.od), new THREE.Vector3(...s.zamkniete.do)), new THREE.Vector3());
      const wPrzejscie = punkt ? punkt.distanceTo(promien.ray.origin) : Infinity;
      const t = Math.min(wSkrzydlo, wPrzejscie);
      if (t <= odleglosc) [najblizsze, odleglosc] = [i, t];
    }
    return najblizsze;
  }

  /** Drzwi, które otwiera klawisz E: te, na które patrzy oglądający, w zasięgu ręki; −1, gdy takich nie ma. */
  function naWprost(): number {
    if (!drzwi || !wSpacerze(stan())) return -1;
    const kierunek = kamera.getWorldDirection(new THREE.Vector3()).toArray();
    return drzwiWZasiegu(drzwi.skrzydla, otwarcia(performance.now()), kamera.position.toArray(), kierunek);
  }

  /** Ustawia skrzydła według otwarcia od 0 (zamknięte) do 1 (otwarte). */
  function ustawSkrzydla(czas: number) {
    if (!drzwi) return;
    for (const [i, s] of drzwi.skrzydla.entries()) {
      const otwarcie = drzwi.stan.otwarcie(i, czas);
      const obiekt = drzwi.obiekty[i]!;
      if (s.ruch.rodzaj === "obrot") obiekt.rotation.y = s.ruch.kat * otwarcie;
      else obiekt.position.set(s.ruch.przesuniecie[0] * otwarcie, 0, s.ruch.przesuniecie[1] * otwarcie);
    }
  }

  przycisk.addEventListener("click", () => {
    const i = naWprost();
    if (i >= 0) przelacz(i);
  });
  window.addEventListener("keydown", (e) => {
    if (e.code !== "KeyE" || e.repeat || e.target instanceof HTMLInputElement) return;
    const i = naWprost();
    if (i >= 0) przelacz(i);
  });

  return {
    /** Model jest zbudowany: wszystkie drzwi są zamknięte. */
    podlacz(d: DrzwiModelu) {
      drzwi = { ...d, stan: stanDrzwi(d.skrzydla.length) };
    },
    /** Czy jakieś drzwi są otwarte albo w ruchu. */
    jakiesOtwarte(): boolean {
      return drzwi !== null && drzwi.skrzydla.some((_, i) => drzwi!.stan.otwarcie(i, performance.now()) > 0);
    },
    /** Obecne otwarcie drzwi `i` od 0 (zamknięte) do 1 (otwarte). */
    otwarcie(i: number): number {
      return drzwi ? drzwi.stan.otwarcie(i, performance.now()) : 0;
    },
    podWskaznikiem,
    przelacz,
    /**
     * Klatka w chwili `czas` (zegar klatek) i `teraz` (performance.now): ruch skrzydeł i ich cieni, a w Spacerze
     * przycisk drzwi, gdy przed oglądającym są drzwi w zasięgu ręki.
     */
    klatka(czas: number, teraz: number) {
      if (ruchDo > -Infinity) {
        ustawSkrzydla(teraz);
        odswiezCienie();
        // Ostatnie ustawienie przypada na pierwszą klatkę po końcu ruchu, także gdy karta była w tle.
        if (teraz >= ruchDo) ruchDo = -Infinity;
      }
      if (!wSpacerze(stan())) {
        przycisk.hidden = true;
        return;
      }
      const i = naWprost();
      przycisk.hidden = i < 0;
      if (i >= 0) {
        const napis = napisDrzwi({ otwarte: drzwi!.stan.otwarte(i), dotyk, odsunSie: czas < odsunSieDo });
        if (przycisk.textContent !== napis) przycisk.textContent = napis;
      }
    },
  };
}

export type DrzwiNaScenie = ReturnType<typeof drzwiNaScenie>;
