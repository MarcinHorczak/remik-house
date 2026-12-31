import type * as THREE from "three";
import {
  chodZKlawiszy,
  kierunekRuchu,
  krok,
  obrocWzrok,
  stopyNaStart,
  WYSOKOSC_OCZU,
  wychylenieJoysticka,
  wzrokNaCel,
  type Stopy,
  type SwiatSpaceru,
  type Wzrok,
} from "../spacer";
import { wSpacerze, type StanWidoku } from "../stanWidoku";
import type { Ujecie } from "../widok";

/** Prędkość chodzenia i szybkiego chodzenia (z Shift) w m/s. */
const PREDKOSC = { chodu: 1.4, szybka: 3 };
/** Najdłuższy pojedynczy krok w metrach, żeby przy wolnej klatce nie przeskoczyć przez cienki słup. */
const NAJDLUZSZY_KROK = 0.1;
/** Kliknięcie lub stuknięcie to puszczenie wskaźnika blisko miejsca wciśnięcia i krótko po nim; palec drży bardziej niż mysz. */
const KLIKNIECIE = { piksele: 6, pikseleDotyku: 16, ms: 500 };
const STRZALKI = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);
const KLAWISZE_CHODZENIA = new Set([...STRZALKI, "KeyW", "KeyA", "KeyS", "KeyD", "ShiftLeft", "ShiftRight"]);

/** Drzwi z punktu widzenia Spaceru: które są pod wskaźnikiem i jak je przełączyć. */
export interface DrzwiSpaceru {
  /** Indeks drzwi pod wskaźnikiem w (x, y) ekranu, w zasięgu ręki, albo −1. */
  podWskaznikiem(x: number, y: number): number;
  przelacz(i: number): void;
}

/**
 * Sterowanie Spacerem: chodzenie klawiszami W, S, A, D albo strzałkami (z Shift szybciej) i joystickiem na telefonie,
 * rozglądanie przeciągnięciem po płótnie, a kliknięcie albo stuknięcie otwiera drzwi.
 * Oczy podążają płynnie za podłożem, na stopniach i podestach.
 */
export function sterowanieSpaceru({
  kamera,
  canvas,
  stan,
  drzwi,
}: {
  kamera: THREE.PerspectiveCamera;
  canvas: HTMLCanvasElement;
  stan: () => StanWidoku;
  drzwi: () => DrzwiSpaceru;
}) {
  /** Działka i Okolica do chodzenia; są, gdy Model jest zbudowany. */
  let swiat: SwiatSpaceru | null = null;
  let stopy: Stopy = { x: 0, y: 0, z: 0 };
  let wzrok: Wzrok = { odchylenie: 0, pochylenie: 0 };
  /** Wysokość oczu wygładzana na stopniach i podestach. */
  let oczy = 0;
  const joystick = document.querySelector<HTMLElement>(".joystick")!;
  const galka = joystick.querySelector<HTMLElement>(".galka")!;
  const wcisniete = new Set<string>();
  let wychylenie = { naprzod: 0, wBok: 0 };

  function ustawKamere() {
    kamera.position.set(stopy.x, oczy, stopy.z);
    kamera.rotation.set(wzrok.pochylenie, wzrok.odchylenie, 0, "YXZ");
  }

  // Przeciągnięcie po płótnie rozgląda się, a kliknięcie albo stuknięcie otwiera drzwi; śledzony jest jeden wskaźnik naraz.
  let rozgladanie: { id: number; x: number; y: number; startX: number; startY: number; czas: number } | null = null;
  canvas.addEventListener("pointerdown", (e) => {
    if (!wSpacerze(stan()) || rozgladanie) return;
    rozgladanie = { id: e.pointerId, x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY, czas: performance.now() };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (rozgladanie?.id !== e.pointerId) {
      // Nad drzwiami w zasięgu kursor zmienia się w rączkę.
      if (wSpacerze(stan()) && e.pointerType === "mouse") canvas.style.cursor = drzwi().podWskaznikiem(e.clientX, e.clientY) >= 0 ? "pointer" : "";
      return;
    }
    wzrok = obrocWzrok(wzrok, e.clientX - rozgladanie.x, e.clientY - rozgladanie.y);
    rozgladanie = { ...rozgladanie, x: e.clientX, y: e.clientY };
  });
  canvas.addEventListener("pointerup", (e) => {
    if (rozgladanie?.id !== e.pointerId) return;
    const przesuniecie = Math.hypot(e.clientX - rozgladanie.startX, e.clientY - rozgladanie.startY);
    const prog = e.pointerType === "mouse" ? KLIKNIECIE.piksele : KLIKNIECIE.pikseleDotyku;
    if (przesuniecie < prog && performance.now() - rozgladanie.czas < KLIKNIECIE.ms) {
      const i = drzwi().podWskaznikiem(e.clientX, e.clientY);
      if (i >= 0) drzwi().przelacz(i);
    }
  });
  for (const zdarzenie of ["pointerup", "pointercancel", "lostpointercapture"] as const) {
    canvas.addEventListener(zdarzenie, (e) => {
      if (rozgladanie?.id === e.pointerId) rozgladanie = null;
    });
  }

  window.addEventListener("keydown", (e) => {
    if (stan().tryb !== "spacer" || !KLAWISZE_CHODZENIA.has(e.code)) return;
    // Strzałki na suwaku Słońca zmieniają dzień albo godzinę, a nie chodzą.
    if (STRZALKI.has(e.code) && e.target instanceof HTMLInputElement) return;
    wcisniete.add(e.code);
    e.preventDefault();
  });
  window.addEventListener("keyup", (e) => wcisniete.delete(e.code));
  window.addEventListener("blur", () => wcisniete.clear());

  // Joystick: gałka idzie za palcem najwyżej do krawędzi, a wychylenie od środka to kierunek i szybkość chodu.
  let palecJoysticka: number | null = null;
  function wychylJoystick(e: PointerEvent) {
    const { left, top, width } = joystick.getBoundingClientRect();
    const promien = width / 2;
    const [dx, dy] = [e.clientX - (left + promien), e.clientY - (top + promien)];
    const skala = Math.min(1, promien / Math.max(Math.hypot(dx, dy), 1e-6));
    galka.style.transform = `translate(${dx * skala}px, ${dy * skala}px)`;
    wychylenie = wychylenieJoysticka(dx, dy, promien);
  }
  joystick.addEventListener("pointerdown", (e) => {
    if (palecJoysticka !== null) return;
    palecJoysticka = e.pointerId;
    joystick.setPointerCapture(e.pointerId);
    wychylJoystick(e);
  });
  joystick.addEventListener("pointermove", (e) => {
    if (e.pointerId === palecJoysticka) wychylJoystick(e);
  });
  /** Gałka wraca na środek i oglądający staje, także gdy joystick znika z ekranu pod palcem. */
  function puscJoystick() {
    palecJoysticka = null;
    wychylenie = { naprzod: 0, wBok: 0 };
    galka.style.transform = "";
  }
  for (const zdarzenie of ["pointerup", "pointercancel", "lostpointercapture"] as const) {
    joystick.addEventListener(zdarzenie, (e) => {
      if (e.pointerId === palecJoysticka) puscJoystick();
    });
  }

  return {
    /** Model jest zbudowany: od teraz można chodzić po Działce, Okolicy i wnętrzach. */
    podlacz(s: SwiatSpaceru) {
      swiat = s;
    },
    get stopy() {
      return stopy;
    },
    /** Joystick jest tylko w Spacerze. */
    pokaz(wSpacerze: boolean) {
      joystick.hidden = !wSpacerze;
      if (!wSpacerze) puscJoystick();
    },
    /** Ujęcie, od którego zaczyna się Spacer: z Widoku startowego, oczy na wysokości oczu nad podłożem, wzrok na cel. */
    ujecieStartu(start: Ujecie): Ujecie {
      // Widok startowy jest sprawdzany przy budowie Modelu: da się w nim stanąć.
      const stopyStartu = stopyNaStart(swiat!, start.miejsce[0], start.miejsce[2])!;
      return { miejsce: [stopyStartu.x, stopyStartu.y + WYSOKOSC_OCZU, stopyStartu.z], cel: start.cel };
    },
    /** Przelot do Spaceru się skończył: oko nad stopami, na których można stanąć (zobacz `ujecieStartu`). */
    wyladuj(na: Ujecie) {
      const nowe = stopyNaStart(swiat!, na.miejsce[0], na.miejsce[2]);
      if (!nowe) throw new Error(`W miejscu [${na.miejsce[0]}, ${na.miejsce[2]}] nie da się stanąć w Spacerze.`);
      stopy = nowe;
      wzrok = wzrokNaCel(na.miejsce, na.cel);
      oczy = stopy.y + WYSOKOSC_OCZU;
      ustawKamere();
    },
    /** Krok Spaceru po `dt` sekundach: ruch z klawiatury i joysticka, oczy podążają za podłożem. */
    idz(dt: number) {
      const { naprzod, wBok, szybko } = chodZKlawiszy(wcisniete, wychylenie);
      const [dx, dz] = kierunekRuchu(wzrok.odchylenie, naprzod, wBok, (szybko ? PREDKOSC.szybka : PREDKOSC.chodu) * dt);
      const kroki = Math.ceil(Math.hypot(dx, dz) / NAJDLUZSZY_KROK);
      for (let i = 0; i < kroki; i++) stopy = krok(swiat!, stopy, [dx / kroki, dz / kroki]);
      oczy += (stopy.y + WYSOKOSC_OCZU - oczy) * Math.min(1, dt * 10);
      ustawKamere();
    },
  };
}

export type SterowanieSpaceru = ReturnType<typeof sterowanieSpaceru>;
