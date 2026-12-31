import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import plikParametrow from "../model/parametry.json";
import {
  bryla,
  type Belka,
  type Okladzina,
  type OknoDachoweBryly,
  type OtworBryly,
  type Pryzma,
  type Punkt3,
  type Rura,
  type ScianaBryly,
} from "./bryla";
import opisOkolicy from "../model/okolica/okolica.json";
import ortofotomapaUrl from "../model/okolica/ortofotomapa.jpg";
import terenUrl from "../model/okolica/teren.bin?url";
import plikDrzew from "../model/okolica/drzewa.json";
import plikBudynkow from "../model/okolica/budynki.json";
import type { Budynek } from "./budynki";
import { dojazd, type PasDojazdu } from "./dojazd";
import { drzewaPozaBudynkami, drzewaPozaDojazdem, drzewaPozaDomem, drzewaPozaPasemPrzyLesie, type Drzewo } from "./drzewa";
import { okolica, wysokoscTerenu, type Punkt2180 } from "./okolica";
import { SCIANY, wczytajParametry, type ElementDomu, type Sciana } from "./parametry";
import { posadowienie } from "./posadowienie";
import { scenaOkolicy } from "./scenaOkolicy";
import type { Taras } from "./tarasy";
import { parter, type CzescWnetrza, type Parter, type StopienSchodow } from "./parter";
import { poddasze, type Poddasze } from "./poddasze";
import { jakoscPoczatkowa, regulatorJakosci } from "./jakosc";
import { CZAS_RUCHU, drzwiWZasiegu, moznaPrzelozyc, przeszkodaSkrzydla, stanDrzwi, type SkrzydloDrzwi } from "./drzwi";
import { CZAS_PRZELOTU, przelot } from "./przelot";
import {
  celOrbity,
  poleWidzenia,
  przekrojZGory,
  SRODEK_DOMU,
  STEROWANIE_ORBITY,
  ujecieZGory,
  zdjete,
  type Przekroj,
  type Tryb,
} from "./tryby";
import {
  kierunekRuchu,
  krok,
  obrocWzrok,
  opisDomu,
  stopyNaStart,
  swiatSpaceru,
  WYSOKOSC_OCZU,
  wychylenieJoysticka,
  wzrokNaCel,
  type Stopy,
  type SwiatSpaceru,
  type Wzrok,
} from "./spacer";
import { widokStartowy, type Ujecie } from "./widok";
import {
  czasUrzedowy,
  dzienRoku,
  geografia,
  kierunekDoSlonca,
  opisDnia,
  opisGodziny,
  oswietlenie,
  polozenieSlonca,
  type Geografia,
} from "./slonce";
import { materialyElementow, metryczneUV } from "./wyglad";
import { KOLOR_LAMP, MOC_LAMP, oswietlWnetrza, uniformyWnetrz, type LampaWnetrza, type UniformyWnetrz } from "./oswietlenie";
import { wystroj, type ElementWystroju, type RozmiaryModeli } from "./wystroj";
import { PrzyciemnienieNaroznikow } from "./przyciemnienie";
import { swiatloWnetrz } from "./swiatloWnetrz";
import { ramaOkna, skrzydloDrzwi, skrzydloOkna, type Okucie, type Profil } from "./stolarka";

const canvas = document.querySelector<HTMLCanvasElement>("#scena")!;
// Na telefonie i tablecie jakość jest niższa od startu, a regulator obniża ją dalej, gdy obraz się tnie.
const dotyk = window.matchMedia("(pointer: coarse)").matches;
const jakosc = jakoscPoczatkowa({ dotyk, pikseleNaPunkt: window.devicePixelRatio });
const renderer = new THREE.WebGLRenderer({ canvas, antialias: jakosc.wygladzanie, powerPreference: "high-performance" });
renderer.setPixelRatio(jakosc.pikseleNaPunkt);
// Cienie rysuje się od nowa tylko po zmianie Słońca, bo scena poza kamerą jest nieruchoma.
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = jakosc.cienie.miekkie ? THREE.PCFShadowMap : THREE.BasicShadowMap;
renderer.shadowMap.autoUpdate = false;
const anizotropia = Math.min(jakosc.anizotropia, renderer.capabilities.getMaxAnisotropy());
const regulator = regulatorJakosci(jakosc);
// Barwy w zakresie światła słońca i nieba sprowadza do ekranu tone mapping, zamiast przycinać jasne miejsca do bieli.
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1;

const scena = new THREE.Scene();
scena.background = new THREE.Color(0xdfe8ef);

// Obraz powstaje w buforze z głębią: przyciemnienie narożników czyta z niej sąsiednie powierzchnie,
// a OutputPass dodaje tone mapping i przestrzeń barw ekranu.
const bufor = new THREE.WebGLRenderTarget(1, 1, {
  type: THREE.HalfFloatType,
  samples: jakosc.wygladzanie ? 4 : 0,
  depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType),
});
const kompozytor = new EffectComposer(renderer, bufor);
kompozytor.setPixelRatio(jakosc.pikseleNaPunkt);

// Kamera i cel orbity dostają Widok startowy, gdy jest już teren Okolicy; do tego czasu płótno jest ukryte.
const kamera = new THREE.PerspectiveCamera(poleWidzenia("orbita", 1), 1, 0.1, 1000);
kamera.position.set(16, 9, 18);

// Orbita działa myszą i dotykiem: jeden palec obraca, dwa przybliżają i przesuwają.
const przyciemnienie = new PrzyciemnienieNaroznikow(kamera, jakosc.przyciemnienie);
kompozytor.addPass(new RenderPass(scena, kamera));
kompozytor.addPass(przyciemnienie);
kompozytor.addPass(new OutputPass());

const orbita = new OrbitControls(kamera, canvas);
orbita.target.set(...SRODEK_DOMU);
orbita.enableDamping = true;
Object.assign(orbita, STEROWANIE_ORBITY);

const nawigacja = document.querySelector<HTMLElement>(".widoki")!;
const podpis = document.querySelector<HTMLElement>(".podpis")!;
const przyciskiTrybow = [...nawigacja.querySelectorAll<HTMLButtonElement>("button[data-tryb]")];
let tryb: Tryb = "orbita";
/** Widok startowy: narożnik wschodni Działki; jest, gdy Model jest zbudowany. */
let start: Ujecie | null = null;
/** Trwający przelot kamery: w jego trakcie sterowanie jest wyłączone. */
let lot: { z: Ujecie; na: Ujecie; tryb: Tryb; start: number; pole: number } | null = null;

/** Działka i Okolica do chodzenia w Spacerze; jest, gdy Model jest zbudowany. */
let swiat: SwiatSpaceru | null = null;
/** Stopy i wzrok oglądającego w Spacerze oraz wysokość oczu wygładzana na stopniach i podestach. */
let stopy: Stopy = { x: 0, y: 0, z: 0 };
let wzrok: Wzrok = { odchylenie: 0, pochylenie: 0 };
let oczy = 0;
/** Prędkość chodzenia i szybkiego chodzenia (z Shift) w m/s. */
const PREDKOSC = { chodu: 1.4, szybka: 3 };
/** Najdłuższy pojedynczy krok w metrach, żeby przy wolnej klatce nie przeskoczyć przez cienki słup. */
const NAJDLUZSZY_KROK = 0.1;
const joystick = document.querySelector<HTMLElement>(".joystick")!;
const galka = joystick.querySelector<HTMLElement>(".galka")!;
/** Wciśnięte klawisze chodzenia (KeyboardEvent.code) i wychylenie joysticka. */
const wcisniete = new Set<string>();
let wychylenie = { naprzod: 0, wBok: 0 };

/** Zaznacza tryb w przełączniku i pokazuje podpowiedź sterowania dla trybu. */
function pokazTryb(t: Tryb) {
  tryb = t;
  nawigacja.dataset.tryb = t;
  podpis.dataset.tryb = t;
  for (const przycisk of przyciskiTrybow) przycisk.setAttribute("aria-pressed", String(przycisk.dataset.tryb === t));
  joystick.hidden = t !== "spacer";
  // Spacer pokazuje cały dom; Przekrój jest tylko w Orbicie.
  if (t === "spacer") ustawPrzekroj("calosc");
  if (t !== "spacer") puscJoystick();
}

const przyciskiPrzekroju = [...nawigacja.querySelectorAll<HTMLButtonElement>("button[data-przekroj]")];
/** Części domu, które zdejmuje Przekrój; są, gdy Model jest zbudowany. */
const zdejmowane = { dach: new THREE.Group(), poddasze: new THREE.Group() };
/** Płaszczyzna, nad którą Przekrój „Parter” ścina ściany domu; bez cięcia leży wysoko nad nim. */
const ciecie = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e5);
let poziomPoddasza = Infinity;
/** Wybrany Przekrój. */
let przekroj: Przekroj = "calosc";
/** Część światła nieba sceny, która dociera do zamkniętych pomieszczeń (zobacz `uniformyWnetrz`). */
let otoczenieWnetrz = 0;

/** Zdejmuje dach i poddasze według Przekroju; zdjęte części nie rzucają cieni. */
function ustawPrzekroj(p: Przekroj) {
  przekroj = p;
  const z = zdjete(p, poziomPoddasza);
  zdejmowane.dach.visible = !z.dach;
  zdejmowane.poddasze.visible = !z.poddasze;
  ciecie.constant = Math.min(z.ponad, 1e5);
  // Bez dachu pomieszczenia są otwarte od góry, więc oświetla je całe niebo, a nie tylko okna.
  if (wnetrzaSwiatlo) wnetrzaSwiatlo.uOtoczenieWnetrz.value = z.dach ? 1 : otoczenieWnetrz;
  for (const przycisk of przyciskiPrzekroju) przycisk.setAttribute("aria-pressed", String(przycisk.dataset.przekroj === p));
  renderer.shadowMap.needsUpdate = true;
}
for (const przycisk of przyciskiPrzekroju) {
  przycisk.addEventListener("click", () => ustawPrzekroj(przycisk.dataset.przekroj as Przekroj));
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
  lot = { z, na, tryb: t, start: performance.now(), pole: kamera.fov };
  orbita.enabled = false;
  pokazTryb(t);
}

function wyladuj(na: Ujecie, t: Tryb) {
  lot = null;
  if (t === "spacer") {
    // Ujęcie Spaceru ma oko nad stopami, na których można stanąć (zobacz ujecieSpaceru).
    stopy = stopyNaStart(swiat!, na.miejsce[0], na.miejsce[2])!;
    wzrok = wzrokNaCel(na.miejsce, na.cel);
    oczy = stopy.y + WYSOKOSC_OCZU;
    orbita.enabled = false;
    ustawKamereSpaceru();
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

/** Obrys domu i ściana z wejściem do Widoku z góry; są, gdy Model jest zbudowany. */
let obrysZWejsciem: { obrys: { dlugosc: number; szerokosc: number }; wejscie: Sciana } | null = null;

// „Z góry” to przelot, a nie tryb: kamera staje nad oglądaną kondygnacją, a dalej steruje się jak w Orbicie.
document.querySelector<HTMLButtonElement>(".z-gory")!.addEventListener("click", () => {
  if (!obrysZWejsciem) return;
  ustawPrzekroj(przekrojZGory(przekroj));
  const podloga = przekroj === "parter" ? 0 : poziomPoddasza;
  lec(ujecieZGory({ ...obrysZWejsciem, podloga, proporcja: kamera.aspect }), "orbita");
});

/** Ujęcie, od którego zaczyna się Spacer: z narożnika wschodniego Działki, oczy na wysokości oczu nad podłożem, wzrok na cel. */
function ujecieSpaceru(): Ujecie {
  // Widok startowy jest sprawdzany przy budowie Modelu: da się w nim stanąć.
  const stopyStartu = stopyNaStart(swiat!, start!.miejsce[0], start!.miejsce[2])!;
  return { miejsce: [stopyStartu.x, stopyStartu.y + WYSOKOSC_OCZU, stopyStartu.z], cel: start!.cel };
}

function ustawKamereSpaceru() {
  kamera.position.set(stopy.x, oczy, stopy.z);
  kamera.rotation.set(wzrok.pochylenie, wzrok.odchylenie, 0, "YXZ");
}

/** Krok Spaceru po `dt` sekundach: ruch z klawiatury i joysticka, oczy podążają za podłożem. */
function idz(dt: number) {
  const klawisz = (...kody: string[]) => (kody.some((k) => wcisniete.has(k)) ? 1 : 0);
  const naprzod = klawisz("KeyW", "ArrowUp") - klawisz("KeyS", "ArrowDown") + wychylenie.naprzod;
  const wBok = klawisz("KeyD", "ArrowRight") - klawisz("KeyA", "ArrowLeft") + wychylenie.wBok;
  const predkosc = wcisniete.has("ShiftLeft") || wcisniete.has("ShiftRight") ? PREDKOSC.szybka : PREDKOSC.chodu;
  const [dx, dz] = kierunekRuchu(wzrok.odchylenie, naprzod, wBok, predkosc * dt);
  const kroki = Math.ceil(Math.hypot(dx, dz) / NAJDLUZSZY_KROK);
  for (let i = 0; i < kroki; i++) stopy = krok(swiat!, stopy, [dx / kroki, dz / kroki]);
  oczy += (stopy.y + WYSOKOSC_OCZU - oczy) * Math.min(1, dt * 10);
  ustawKamereSpaceru();
}

/**
 * Drzwi w Spacerze: skrzydła z Rzutu z ich stanem, siatki do wskazywania kursorem i obiekty, które się obracają
 * albo przesuwają. Są, gdy Model jest zbudowany.
 */
let drzwi: {
  skrzydla: SkrzydloDrzwi[];
  stan: ReturnType<typeof stanDrzwi>;
  obiekty: THREE.Object3D[];
  /** Skrzydło z okuciami w każdych drzwiach: to, co wskazuje się kursorem. */
  siatki: THREE.Object3D[];
  /** Dom, którego ściany zasłaniają drzwi przed kursorem; bez terenu i Okolicy, żeby wskazywanie było szybkie. */
  dom: THREE.Object3D;
} | null = null;
/** Do kiedy (ms) jakieś skrzydło jest w ruchu: do tego czasu skrzydła i cienie ustawia się w każdej klatce. */
let ruchDrzwiDo = -Infinity;
const podpowiedzDrzwi = document.querySelector<HTMLButtonElement>(".podpowiedz-drzwi")!;
// Przycisk drzwi: na telefonie to główny sposób otwierania, na komputerze napis dla klawisza E, który też da się kliknąć.
podpowiedzDrzwi.addEventListener("click", () => {
  const i = drzwiNaWprost();
  if (i >= 0) przelaczDrzwi(i);
});
/** Kliknięcie lub stuknięcie to puszczenie wskaźnika blisko miejsca wciśnięcia i krótko po nim; palec drży bardziej niż mysz. */
const KLIKNIECIE = { piksele: 6, pikseleDotyku: 16, ms: 500 };
/** Do kiedy (ms) przycisk drzwi mówi, że trzeba się odsunąć, bo skrzydło zahaczyłoby o oglądającego. */
let odsunSieDo = -Infinity;
/** Z jakiej odległości (m) od oka da się kliknąć skrzydło. */
const ZASIEG_KLIKNIECIA = 2.5;
const promien = new THREE.Raycaster();

const otwarcia = (czas: number) => drzwi!.skrzydla.map((_, i) => drzwi!.stan.otwarcie(i, czas));

/** Otwiera albo zamyka drzwi `i`, chyba że skrzydło zahaczyłoby o oglądającego. */
function przelaczDrzwi(i: number) {
  if (!drzwi) return;
  const czas = performance.now();
  const teraz = drzwi.stan.otwarcie(i, czas);
  if (!moznaPrzelozyc(drzwi.skrzydla[i]!, stopy, teraz, drzwi.stan.otwarte(i) ? 0 : 1)) {
    odsunSieDo = czas + 1500;
    return;
  }
  drzwi.stan.przelacz(i, czas);
  ruchDrzwiDo = czas + CZAS_RUCHU;
}

/** Indeks drzwi pod wskaźnikiem w (x, y) ekranu, w zasięgu ręki, albo −1. */
function drzwiPodWskaznikiem(x: number, y: number): number {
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

// W Spacerze przeciągnięcie po płótnie rozgląda się, a kliknięcie albo stuknięcie otwiera drzwi; śledzony jest jeden wskaźnik naraz.
let rozgladanie: { id: number; x: number; y: number; startX: number; startY: number; czas: number } | null = null;
canvas.addEventListener("pointerdown", (e) => {
  if (tryb !== "spacer" || lot || rozgladanie) return;
  rozgladanie = { id: e.pointerId, x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY, czas: performance.now() };
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener("pointermove", (e) => {
  if (rozgladanie?.id !== e.pointerId) {
    // Nad drzwiami w zasięgu kursor zmienia się w rączkę.
    if (tryb === "spacer" && !lot && e.pointerType === "mouse") canvas.style.cursor = drzwiPodWskaznikiem(e.clientX, e.clientY) >= 0 ? "pointer" : "";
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
    const i = drzwiPodWskaznikiem(e.clientX, e.clientY);
    if (i >= 0) przelaczDrzwi(i);
  }
});
for (const zdarzenie of ["pointerup", "pointercancel", "lostpointercapture"] as const) {
  canvas.addEventListener(zdarzenie, (e) => {
    if (rozgladanie?.id === e.pointerId) rozgladanie = null;
  });
}

/** Drzwi, które otwiera klawisz E: te, na które patrzy oglądający, w zasięgu ręki; −1, gdy takich nie ma. */
function drzwiNaWprost(): number {
  if (!drzwi || tryb !== "spacer" || lot) return -1;
  const kierunek = kamera.getWorldDirection(new THREE.Vector3()).toArray();
  return drzwiWZasiegu(drzwi.skrzydla, otwarcia(performance.now()), kamera.position.toArray(), kierunek);
}

window.addEventListener("keydown", (e) => {
  if (e.code !== "KeyE" || e.repeat || e.target instanceof HTMLInputElement) return;
  const i = drzwiNaWprost();
  if (i >= 0) przelaczDrzwi(i);
});

const STRZALKI = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);
const KLAWISZE_CHODZENIA = new Set([...STRZALKI, "KeyW", "KeyA", "KeyS", "KeyD", "ShiftLeft", "ShiftRight"]);
window.addEventListener("keydown", (e) => {
  if (tryb !== "spacer" || !KLAWISZE_CHODZENIA.has(e.code)) return;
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

for (const przycisk of przyciskiTrybow) {
  przycisk.addEventListener("click", () => {
    const t = przycisk.dataset.tryb as Tryb;
    // Także w trakcie przelotu: ponowne kliknięcie nie zmienia celu, np. Spacer nie przeskakuje do miejsca zdjęcia.
    if (t === tryb) return;
    if (t === "orbita") lec({ miejsce: kamera.position.toArray(), cel: celOrbity(kamera.position.toArray()) }, "orbita");
    else lec(ujecieSpaceru(), "spacer");
  });
}

const niebo = new THREE.HemisphereLight(0xffffff, 0x94958c, 1.2);
scena.add(niebo);

/**
 * Słońce rzuca cienie w kwadracie o boku 2 × `zasieg` m wokół domu: Działka, las od południowego wschodu,
 * stok od południowego zachodu i najbliższe domy. Światło stoi `odleglosc` m od domu w stronę słońca.
 */
const CIENIE = { zasieg: 130, odleglosc: 400 };
const slonce = new THREE.DirectionalLight(0xffffff, 1.6);
slonce.castShadow = true;
slonce.shadow.mapSize.set(jakosc.cienie.mapa, jakosc.cienie.mapa);
Object.assign(slonce.shadow.camera, {
  left: -CIENIE.zasieg,
  right: CIENIE.zasieg,
  top: CIENIE.zasieg,
  bottom: -CIENIE.zasieg,
  near: 1,
  far: CIENIE.odleglosc + 2 * CIENIE.zasieg,
});
slonce.shadow.camera.updateProjectionMatrix();
// Przesunięcia chronią teren i ściany przed paskami własnego cienia; normalBias w metrach, ok. jednego piksela mapy.
slonce.shadow.bias = -0.0004;
slonce.shadow.normalBias = (2 * CIENIE.zasieg) / jakosc.cienie.mapa;
slonce.shadow.radius = 2;
scena.add(slonce, slonce.target);

const formularzSlonca = document.querySelector<HTMLFormElement>(".slonce")!;
// Na telefonie suwaki Słońca są w menu: przycisk je otwiera i zamyka, a dotknięcie Modelu zamyka.
const menuSlonca = document.querySelector<HTMLButtonElement>(".menu-slonca")!;
function pokazSlonce(otwarte: boolean) {
  formularzSlonca.classList.toggle("otwarte", otwarte);
  menuSlonca.setAttribute("aria-expanded", String(otwarte));
}
menuSlonca.addEventListener("click", () => pokazSlonce(!formularzSlonca.classList.contains("otwarte")));
canvas.addEventListener("pointerdown", () => pokazSlonce(false));
const suwakDnia = formularzSlonca.elements.namedItem("dzien") as HTMLInputElement;
const suwakGodziny = formularzSlonca.elements.namedItem("godzina") as HTMLInputElement;
const opisDniaSuwaka = formularzSlonca.elements.namedItem("opisDnia") as HTMLOutputElement;
const opisGodzinySuwaka = formularzSlonca.elements.namedItem("opisGodziny") as HTMLOutputElement;
/** Rok suwaka dnia: bieżący, żeby daty i zmiana czasu zgadzały się z kalendarzem oglądającego. */
const ROK = new Date().getFullYear();
suwakDnia.max = String(dzienRoku(ROK, 12, 31));

/** Ustawia słońce, światło nieba i tło według suwaków dnia i godziny dla Działki w miejscu `geo`, z domem obróconym o `obrot`. */
function ustawSlonce(geo: Geografia, obrot: number) {
  const [dzien, minuty] = [Number(suwakDnia.value), Number(suwakGodziny.value)];
  opisDniaSuwaka.value = opisDnia(ROK, dzien);
  opisGodzinySuwaka.value = opisGodziny(minuty);
  const polozenie = polozenieSlonca(czasUrzedowy(ROK, dzien, minuty), geo);
  const swiatlo = oswietlenie(polozenie.wysokosc);
  slonce.position.set(...kierunekDoSlonca(polozenie, geo.zbieznosc, obrot)).multiplyScalar(CIENIE.odleglosc);
  slonce.intensity = swiatlo.slonce;
  slonce.color.setRGB(...swiatlo.kolorSlonca);
  niebo.intensity = swiatlo.niebo;
  wnetrzaSwiatlo?.uNiebo.value.copy(niebo.color).multiplyScalar(swiatlo.niebo);
  wnetrzaSwiatlo?.uSwiatloLamp.value.copy(KOLOR_LAMP).multiplyScalar(MOC_LAMP * swiatlo.lampy);
  // Abażury i listwy LED w kuchni świecą razem z lampami.
  for (const [element, jasnosc] of [["abazur", 0.9], ["led", 2]] as const) {
    const m = material[element] as THREE.MeshStandardMaterial;
    m.emissive.copy(KOLOR_LAMP);
    m.emissiveIntensity = jasnosc * swiatlo.lampy;
  }
  (scena.background as THREE.Color).setRGB(...swiatlo.tlo, THREE.SRGBColorSpace);
  renderer.shadowMap.needsUpdate = true;
}

/** Światło okien we wnętrzach; jest, gdy Model jest zbudowany. */
let wnetrzaSwiatlo: UniformyWnetrz | null = null;
/** Pomieszczenie, w którym są oczy (−1 poza wnętrzem); jest, gdy Model jest zbudowany. */
let pomieszczenieOczu: ((punkt: Punkt3) => number) | null = null;
/**
 * Ekspozycja obrazu na zewnątrz i w pomieszczeniu: wnętrze dostaje przez okna dużo mniej światła niż teren,
 * więc w Spacerze w pomieszczeniu obraz rozjaśnia się płynnie, jak oko, które przyzwyczaja się do wnętrza.
 */
const EKSPOZYCJA = { zewnatrz: 1, wnetrze: 2.4, czas: 0.6 };

/** Materiał każdego elementu domu; ustawiany z parametrów przed budową Modelu. */
let material: Record<ElementDomu, THREE.Material>;

/** Wyciąga przekrój (z, y) wzdłuż osi x, z bryłą wyśrodkowaną w x = srodekX. */
function siatka(pryzma: Pryzma, mat: THREE.Material): THREE.Mesh {
  const ksztalt = new THREE.Shape(pryzma.przekroj.map(([z, y]) => new THREE.Vector2(z, y)));
  const geometria = new THREE.ExtrudeGeometry(ksztalt, { depth: pryzma.dlugosc, bevelEnabled: false });
  geometria.translate(0, 0, -pryzma.dlugosc / 2);
  geometria.rotateY(-Math.PI / 2); // oś wyciągnięcia → x, oś przekroju → z
  geometria.translate(pryzma.srodekX ?? 0, 0, 0);
  return new THREE.Mesh(geometria, mat);
}

function prostopadloscian(od: Punkt3, d: Punkt3, mat: THREE.Material, deskiWzdluz?: "x" | "z"): THREE.Mesh {
  const [x, y, z] = [d[0] - od[0], d[1] - od[1], d[2] - od[2]];
  const mesh = new THREE.Mesh(metryczneUV(new THREE.BoxGeometry(x, y, z), x, y, z, deskiWzdluz), mat);
  mesh.position.set((od[0] + d[0]) / 2, (od[1] + d[1]) / 2, (od[2] + d[2]) / 2);
  return mesh;
}

/** Podest, stopnie i zadaszenie tarasu. */
function taras(t: Taras): THREE.Group {
  const grupa = new THREE.Group();
  grupa.add(prostopadloscian(t.podest.od, t.podest.do, material.podesty, t.deskiWzdluz));
  for (const s of t.stopnie) grupa.add(prostopadloscian(s.od, s.do, material.podesty, t.deskiWzdluz));
  const z = t.zadaszenie;
  if (z) {
    for (const [przekroj, mat] of [
      [z.dach.blacha, material.dachTarasu],
      [z.dach.deskowanie, material.podbitka],
    ] as const) {
      const ksztalt = new THREE.Shape(przekroj.map(([x, y]) => new THREE.Vector2(x, y)));
      const warstwa = new THREE.Mesh(
        new THREE.ExtrudeGeometry(ksztalt, { depth: z.dach.doZ - z.dach.odZ, bevelEnabled: false }),
        mat,
      );
      warstwa.position.z = z.dach.odZ;
      grupa.add(warstwa);
    }
    for (const s of z.slupy) grupa.add(prostopadloscian(s.od, s.do, material.slupy));
    for (const element of [z.belkaPrzyScianie, ...z.krokwie, z.oczep, ...z.zastrzaly]) grupa.add(belka(element, material.slupy));
    for (const r of [z.rynna, z.ruraSpustowa]) grupa.add(rura(r, material.rynny));
  }
  return grupa;
}

function belka({ od, do: d, przekroj }: Belka, mat: THREE.Material): THREE.Mesh {
  const a = new THREE.Vector3(...od);
  const kierunek = new THREE.Vector3(...d).sub(a);
  const dlugosc = kierunek.length();
  const mesh = new THREE.Mesh(metryczneUV(new THREE.BoxGeometry(przekroj, przekroj, dlugosc), przekroj, przekroj, dlugosc), mat);
  mesh.position.copy(a).addScaledVector(kierunek, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), kierunek.normalize());
  return mesh;
}

/** Płyta z wielokąta (u, v) z prostokątnymi otworami, wyciągnięta o `grubosc` wzdłuż w. */
function plyta(obrys: Okladzina["obrys"], otwory: Okladzina["otwory"], grubosc: number, mat: THREE.Material): THREE.Mesh {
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

/** Ściana z otworami jako grupa w układzie (u, v, w) lica; w niej też okładzina i stolarka otworów. */
function sciana(s: ScianaBryly, otwory: OtworBryly[], okladziny: Okladzina[]): THREE.Group {
  const grupa = new THREE.Group();
  grupa.add(plyta(s.obrys, s.otwory, s.grubosc, material.sciany));
  for (const o of okladziny) {
    // Deska na licu zewnętrznym, od strony na zewnątrz ściany.
    const deska = plyta(o.obrys, o.otwory, o.grubosc, material.okladzina);
    deska.position.z = s.licoZewnetrzne === 0 ? -o.grubosc : s.licoZewnetrzne;
    grupa.add(deska);
  }

  const [kx, kz] = s.kierunek;
  grupa.matrixAutoUpdate = false;
  grupa.matrix.makeBasis(new THREE.Vector3(kx, 0, kz), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-kz, 0, kx));
  grupa.matrix.setPosition(...s.poczatek);

  // Stolarka osadzona 12 cm za licem zewnętrznym; jej układ ma z w stronę wnętrza.
  const doWnetrza = s.licoZewnetrzne === 0 ? 1 : -1;
  const w = s.licoZewnetrzne + doWnetrza * 0.12;
  for (const o of otwory) {
    const [u0, v0] = o.prostokat.od;
    const [u1, v1] = o.prostokat.do;
    const stolarka = new THREE.Group();
    stolarka.position.set(u0, v0, w);
    stolarka.scale.z = doWnetrza;
    const czesci: Profil[] = ramaOkna(u1 - u0, v1 - v0);
    const okuciaOkna: Okucie[] = [];
    // W przejściu stoi skrzydło albo tafla przesuwna, które rysuje się osobno, bo się ruszają (zobacz `obiektDrzwi`).
    const [p0, p1] = o.przejscie?.zakres ?? [u1, u1];
    for (const [a, b] of ([[u0, p0], [p1, u1]] as const).filter(([a, b]) => b - a > 1e-6)) {
      // Część stała przeszklenia albo okno: skrzydło z szybą, w części stałej obok przejścia bez klamki.
      const skrzydlo = skrzydloOkna(b - a, v1 - v0);
      czesci.push(...skrzydlo.czesci.map((c) => przesunProfil(c, a - u0)));
      if (!o.przejscie) okuciaOkna.push(...skrzydlo.okucia);
    }
    // Słupek między częścią stałą a przejściem.
    for (const u of [p0, p1].filter((u) => u > u0 + 1e-6 && u < u1 - 1e-6)) {
      czesci.push(...ramaOkna(0.07, v1 - v0).slice(0, 1).map((c) => przesunProfil(c, u - u0 - 0.035)));
    }
    for (const c of czesci) stolarka.add(siatkaProfilu(c, c.element === "szyby" ? material.szyby : material.stolarka));
    // Klamka okienna: dźwignia w dół.
    for (const k of okuciaOkna) stolarka.add(okucie(k, Math.PI / 2));
    grupa.add(stolarka);
  }
  return grupa;
}

const przesunProfil = (p: Profil, dx: number): Profil => ({ ...p, od: [p.od[0] + dx, p.od[1], p.od[2]], do: [p.do[0] + dx, p.do[1], p.do[2]] });

/** Profil stolarki z fazą na krawędziach; z ostrymi krawędziami (np. szyba) jako zwykły prostopadłościan. */
function siatkaProfilu({ od, do: d, faza }: Profil, mat: THREE.Material): THREE.Mesh {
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
function geometriaCzesci(c: CzescWnetrza): THREE.BufferGeometry {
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

function czescWnetrza(c: CzescWnetrza): THREE.Mesh {
  return new THREE.Mesh(geometriaCzesci(c), material[c.element]);
}

/** Części wnętrza scalone w jedną siatkę na materiał: meble z setek części (kuchnia) rysują się kilkoma wywołaniami. */
function scaloneCzesci(czesci: CzescWnetrza[]): THREE.Group {
  const wedlugElementu = new Map<ElementDomu, THREE.BufferGeometry[]>();
  for (const c of czesci) {
    const lista = wedlugElementu.get(c.element) ?? [];
    // Zaokrąglone części nie mają indeksu wierzchołków, a scala się tylko geometrie jednego rodzaju.
    const g = geometriaCzesci(c);
    lista.push(g.index ? g.toNonIndexed() : g);
    wedlugElementu.set(c.element, lista);
  }
  const grupa = new THREE.Group();
  for (const [element, geometrie] of wedlugElementu) {
    grupa.add(new THREE.Mesh(mergeGeometries(geometrie), material[element]));
    for (const g of geometrie) g.dispose();
  }
  return grupa;
}

/** Gotowe modele okuć (ADR 0002): wczytywane przed budową Modelu, skalowane tylko proporcjonalnie. */
const okucia: Record<Okucie["model"], THREE.Object3D> = { klamka: new THREE.Group(), zawias: new THREE.Group() };

/**
 * Okucie w układzie elementu stolarki: klamka z rozetą na licu `strona`, dźwignią obróconą o `obrot` (0 to w stronę
 * zawiasów, czyli −x); zawias z osią pionową.
 */
function okucie(o: Okucie, obrot = 0): THREE.Object3D {
  const model = okucia[o.model].clone();
  model.position.set(...o.polozenie);
  if (o.model === "klamka") {
    // Model klamki odchodzi od lica wzdłuż +z; na licu −z obraca się o 180° wokół osi y (dźwignia dalej ku zawiasom: lustro w x).
    if (o.strona < 0) model.scale.set(1, 1, -1);
    model.rotation.z = obrot;
  }
  return model;
}

/** Gotowe modele Wystroju (ADR 0002), ze środkiem podstawy w początku układu; wczytywane przed budową Modelu. */
const modeleWystroju = new Map<string, THREE.Object3D>();

/**
 * Wystrój kondygnacji: bryły z kodu, książki jako jedna siatka z kopiami (każda z kolorem grzbietu)
 * i kopie gotowych modeli przeskalowane proporcjonalnie.
 */
function wystrojKondygnacji(elementy: ElementWystroju[]): THREE.Group {
  const grupa = new THREE.Group();
  for (const e of elementy) {
    for (const c of e.czesci) grupa.add(czescWnetrza(c));
    if (e.model) {
      const model = modeleWystroju.get(e.model.nazwa)!.clone();
      model.position.set(...e.model.polozenie);
      model.scale.setScalar(e.model.skala);
      model.rotation.y = e.model.obrot;
      grupa.add(model);
    }
  }
  const ksiazki = elementy.flatMap((e) => e.ksiazki);
  if (ksiazki.length) {
    const siatka = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.7 }), ksiazki.length);
    const macierz = new THREE.Matrix4();
    const kolor = new THREE.Color();
    for (const [i, { od, do: d, kolor: grzbiet }] of ksiazki.entries()) {
      macierz.makeScale(d[0] - od[0], d[1] - od[1], d[2] - od[2]).setPosition((od[0] + d[0]) / 2, (od[1] + d[1]) / 2, (od[2] + d[2]) / 2);
      siatka.setMatrixAt(i, macierz);
      siatka.setColorAt(i, kolor.set(grzbiet));
    }
    grupa.add(siatka);
  }
  return grupa;
}

/** Okno dachowe: ościeżnica i skrzydło z szybą, przez którą (z otworem w połaci) wpada światło na poddasze. */
function oknoDachowe(o: OknoDachoweBryly): THREE.Group {
  const grupa = new THREE.Group();
  // Układ stolarki: x wzdłuż szerokości, y wzdłuż spadku (z grupy), z w dół połaci, w stronę wnętrza.
  const stolarka = new THREE.Group();
  stolarka.matrixAutoUpdate = false;
  stolarka.matrix.makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, -1, 0));
  stolarka.matrix.setPosition(-o.szerokosc / 2, 0.04, -o.dlugosc / 2);
  for (const c of [...ramaOkna(o.szerokosc, o.dlugosc), ...skrzydloOkna(o.szerokosc, o.dlugosc).czesci]) {
    stolarka.add(siatkaProfilu(c, c.element === "szyby" ? material.szyby : material.stolarka));
  }
  grupa.add(stolarka);
  grupa.position.set(...o.srodek);
  // Na połaci północnej spadek opada ku −z, na południowej ku +z.
  grupa.rotation.x = (o.strona * o.nachylenie * Math.PI) / 180;
  return grupa;
}

/** Stopień schodów: obrys w rzucie wyciągnięty od ±0,00 do wierzchu. */
function stopien({ obrys, wierzch }: StopienSchodow, mat: THREE.Material): THREE.Mesh {
  const ksztalt = new THREE.Shape(obrys.map(([x, z]) => new THREE.Vector2(x, -z)));
  const geometria = new THREE.ExtrudeGeometry(ksztalt, { depth: wierzch, bevelEnabled: false });
  // Oś wyciągnięcia → y, a (x, −z) kształtu → (x, z) rzutu.
  geometria.rotateX(-Math.PI / 2);
  return new THREE.Mesh(geometria, mat);
}

/** Wnętrza parteru: ściany działowe z ościeżnicami i skrzydłami drzwi, podłoga, strop, schody, meble i schodek przed wejściem. */
function wnetrza(w: Parter): THREE.Group {
  const grupa = new THREE.Group();
  for (const s of w.scianyDzialowe) grupa.add(sciana(s, [], []));
  for (const o of w.oscieznice) grupa.add(siatkaProfilu({ ...o, faza: 0.004, element: "stolarka" }, material.meble));
  grupa.add(prostopadloscian(w.podloga.od, w.podloga.do, material.podloga, "x"));
  for (const s of w.schody) grupa.add(stopien(s, material.podloga));
  grupa.add(scaloneCzesci(w.meble.flatMap((m) => m.czesci)));
  for (const p of w.posadzki) for (const c of p.czesci) grupa.add(czescWnetrza(c));
  for (const s of w.przedWejsciem) grupa.add(prostopadloscian(s.od, s.do, material.cokol));
  for (const r of w.rury) grupa.add(rura(r, material.akcenty));
  return grupa;
}

/** Wnętrza poddasza: ściany działowe pod skosy, drzwi, podłoga, meble i barierka przy schodach. */
function wnetrzaPoddasza(w: Poddasze): THREE.Group {
  const grupa = new THREE.Group();
  for (const s of w.scianyDzialowe) grupa.add(sciana(s, [], []));
  for (const o of w.oscieznice) grupa.add(siatkaProfilu({ ...o, faza: 0.004, element: "stolarka" }, material.meble));
  for (const s of w.podloga) grupa.add(prostopadloscian(s.od, s.do, material.podloga, "x"));
  grupa.add(scaloneCzesci(w.meble.flatMap((m) => m.czesci)));
  for (const p of w.posadzki) for (const c of p.czesci) grupa.add(czescWnetrza(c));
  for (const b of w.barierki) grupa.add(prostopadloscian(b.od, b.do, material.meble));
  return grupa;
}

/** Skosy poddasza od spodu dachu: obicie z desek, krokwie, jętki i tynk nad ściankami kolankowymi. */
function skosy(w: Poddasze): THREE.Group {
  const grupa = new THREE.Group();
  for (const k of w.kliny) grupa.add(siatka(k, material.sciany));
  for (const pas of w.obicie) grupa.add(siatka(pas, material.obicieSkosow));
  for (const belkaDachu of [...w.krokwie, ...w.jetki]) grupa.add(belka(belkaDachu, material.krokwie));
  return grupa;
}

/**
 * Skrzydło drzwi jako obiekt, który się rusza: obrotowe obraca się wokół osi zawiasu, a przesuwne przesuwa.
 * Zwraca obiekt do ruszania i siatkę do wskazywania kursorem.
 */
function obiektDrzwi(s: SkrzydloDrzwi): { obiekt: THREE.Object3D; siatka: THREE.Object3D } {
  const obiekt = new THREE.Group();
  const { od, do: d } = s.zamkniete;
  const [dx, dz] = [d[0] - od[0], d[2] - od[2]];
  const wzdluzX = dx >= dz;
  // Skrzydło w układzie stolarki: x od krawędzi z zawiasami (u drzwi przesuwnych: od strony, w którą odjeżdża),
  // y w górę, z przez grubość skrzydła.
  const [poczatekX, poczatekZ] =
    s.ruch.rodzaj === "obrot" ? s.ruch.zawias : wzdluzX ? [s.ruch.przesuniecie[0] > 0 ? d[0] : od[0], od[2]] : [od[0], s.ruch.przesuniecie[1] > 0 ? d[2] : od[2]];
  const srodek = [(od[0] + d[0]) / 2, (od[2] + d[2]) / 2];
  const znak = (a: number) => (a >= 0 ? 1 : -1);
  const osX = wzdluzX ? new THREE.Vector3(znak(srodek[0]! - poczatekX), 0, 0) : new THREE.Vector3(0, 0, znak(srodek[1]! - poczatekZ));
  const osZ = wzdluzX ? new THREE.Vector3(0, 0, znak(srodek[1]! - poczatekZ)) : new THREE.Vector3(znak(srodek[0]! - poczatekX), 0, 0);
  const siatka = new THREE.Group();
  siatka.matrixAutoUpdate = false;
  siatka.matrix.makeBasis(osX, new THREE.Vector3(0, 1, 0), osZ);
  siatka.matrix.setPosition(poczatekX, od[1], poczatekZ);
  const [szerokosc, grubosc] = wzdluzX ? [dx, dz] : [dz, dx];
  const szklane = s.element === "szyby";
  const { czesci, okucia: okuciaSkrzydla } = skrzydloDrzwi(szerokosc, d[1] - od[1], grubosc, szklane ? "szklane" : "pelne");
  const rama = szklane ? material.stolarka : material[s.element];
  for (const c of czesci) siatka.add(siatkaProfilu(c, c.element === "szyby" ? material.szyby : rama));
  for (const o of okuciaSkrzydla) if (o.model === "klamka" || s.ruch.rodzaj === "obrot") siatka.add(okucie(o));
  if (s.ruch.rodzaj === "obrot") {
    const [x, z] = s.ruch.zawias;
    obiekt.position.set(x, 0, z);
    siatka.matrix.setPosition(0, od[1], 0);
  }
  obiekt.add(siatka);
  return { obiekt, siatka };
}

/** Ustawia skrzydła według otwarcia od 0 (zamknięte) do 1 (otwarte). */
function ustawDrzwi(czas: number) {
  if (!drzwi) return;
  for (const [i, s] of drzwi.skrzydla.entries()) {
    const otwarcie = drzwi.stan.otwarcie(i, czas);
    const obiekt = drzwi.obiekty[i]!;
    if (s.ruch.rodzaj === "obrot") obiekt.rotation.y = s.ruch.kat * otwarcie;
    else obiekt.position.set(s.ruch.przesuniecie[0] * otwarcie, 0, s.ruch.przesuniecie[1] * otwarcie);
  }
}

/** Rura jako walce między kolejnymi punktami łamanej, z kulami w załamaniach. */
function rura({ punkty, srednica }: Rura, mat: THREE.Material): THREE.Group {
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
function nawierzchnia({ przekroje }: PasDojazdu, mat: THREE.Material): THREE.Mesh {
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

/** Czy Model z Okolicą jest zbudowany: dopiero wtedy płótno jest widoczne, a regulator mierzy płynność. */
let modelGotowy = false;
try {
  const parametry = wczytajParametry(plikParametrow);
  material = materialyElementow(parametry.wyglad, Math.min(4, anizotropia));
  // Abażury świecą po zmroku: mają własną kopię materiału, żeby nie świeciło nic, co dzieli z nimi wygląd.
  material.abazur = material.abazur.clone();
  material.led = material.led.clone();
  const wczytywacz = new GLTFLoader();
  const modeleOkuc = await Promise.all(
    (Object.keys(okucia) as Okucie["model"][]).map(async (nazwa) => {
      const plik = await wczytywacz.loadAsync(`${import.meta.env.BASE_URL}wystroj/okucia/${nazwa}.gltf`).catch(() => {
        throw new Error(`Nie udało się wczytać modelu okucia „${nazwa}”.`);
      });
      return [nazwa, plik.scene] as const;
    }),
  );
  for (const [nazwa, model] of modeleOkuc) okucia[nazwa] = model;
  // Modele Wystroju: każdy osadzony środkiem podstawy w początku układu, żeby stawiać go na podłodze albo meblu.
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
  const b = bryla(parametry);
  const dom = new THREE.Group();
  scena.add(dom);
  for (const nazwa of SCIANY) {
    dom.add(
      sciana(
        b.sciany[nazwa],
        b.otwory.filter((o) => o.sciana === nazwa),
        b.okladziny.filter((o) => o.sciana === nazwa),
      ),
    );
  }
  for (const pas of b.polacieZOtworami) zdejmowane.dach.add(siatka(pas, material.dach));
  for (const podbitka of b.podbitki) zdejmowane.dach.add(siatka(podbitka, material.podbitka));
  for (const r of [...b.rynny, ...b.rurySpustowe]) zdejmowane.dach.add(rura(r, material.rynny));
  for (const o of b.oknaDachowe) zdejmowane.dach.add(oknoDachowe(o));
  // Komin: ceglany nad spodem połaci, a we wnętrzach otynkowany trzon należy do swojej kondygnacji w Przekroju.
  zdejmowane.dach.add(siatka(b.trzonKomina.nadDachem, material.komin));
  dom.add(prostopadloscian(b.trzonKomina.parter.od, b.trzonKomina.parter.do, material.sciany));
  zdejmowane.poddasze.add(siatka(b.trzonKomina.poddasze, material.sciany));
  for (const element of b.wiazary) zdejmowane.dach.add(belka(element, material.wiazar));
  for (const t of b.tarasy) dom.add(taras(t));
  const wn = parter(parametry, b);
  dom.add(wnetrza(wn));
  const pd = poddasze(parametry, b);
  zdejmowane.poddasze.add(wnetrzaPoddasza(pd));
  const ws = wystroj(parametry, rozmiaryModeli);
  dom.add(wystrojKondygnacji(ws.parter));
  zdejmowane.poddasze.add(wystrojKondygnacji(ws.poddasze));
  for (const s of wn.strop) zdejmowane.poddasze.add(prostopadloscian(s.od, s.do, material.sciany));
  // Ścianka między biegami schodów sięga od parteru do wierzchu barierki na poddaszu; ścina ją Przekrój „Parter”.
  dom.add(prostopadloscian(pd.sciankaSchodow.od, pd.sciankaSchodow.do, material.sciany));
  zdejmowane.dach.add(skosy(pd));
  dom.add(zdejmowane.dach, zdejmowane.poddasze);
  poziomPoddasza = pd.poziom;
  // Na starcie wszystkie drzwi są zamknięte; stan nie jest zapamiętywany między wczytaniami strony.
  const skrzydlaDrzwi = [...wn.drzwi, ...pd.drzwi];
  const obiektyDrzwi = skrzydlaDrzwi.map(obiektDrzwi);
  for (const [i, { obiekt }] of obiektyDrzwi.entries()) (i < wn.drzwi.length ? dom : zdejmowane.poddasze).add(obiekt);
  drzwi = {
    skrzydla: skrzydlaDrzwi,
    stan: stanDrzwi(skrzydlaDrzwi.length),
    obiekty: obiektyDrzwi.map((d) => d.obiekt),
    siatki: obiektyDrzwi.map((d) => d.siatka),
    dom,
  };
  // Teren Okolicy ze statycznych plików skryptu danych, w układzie domu.
  const [terenBin, ortofotomapa] = await Promise.all([
    fetch(terenUrl).then((odpowiedz) => {
      if (!odpowiedz.ok) throw new Error(`Brak pliku terenu (${odpowiedz.status}).`);
      return odpowiedz.arrayBuffer();
    }),
    new THREE.TextureLoader().loadAsync(ortofotomapaUrl).catch(() => {
      throw new Error("Nie udało się wczytać ortofotomapy.");
    }),
  ]);
  ortofotomapa.anisotropy = anizotropia;
  const o = okolica(opisOkolicy, new Float32Array(terenBin));
  const d = posadowienie(parametry, b, o);
  const budynki = plikBudynkow as Budynek[];
  const drzewa = drzewaPozaPasemPrzyLesie(
    drzewaPozaDojazdem(
      drzewaPozaDomem(drzewaPozaBudynkami(plikDrzew as Drzewo[], budynki), d.obrysy, parametry.posadowienie.buforDrzew),
      parametry.dojazd,
    ),
    o.granica,
    parametry.drzewaPrzyLesie,
  );
  scena.add(scenaOkolicy(o, d, ortofotomapa, drzewa, budynki, parametry.budynkiWKolorze));
  scena.add(nawierzchnia(dojazd(parametry.dojazd, o, d), material.dojazd));
  // W Spacerze chodzi się po terenie z wyrównaniem pod domem, po tarasach, po parterze (wchodzi się przez otwory z przejściem), schodami na poddasze i w granicach Okolicy, ale nie przez ściany i budynki.
  const domSpaceru = opisDomu(parametry, b, wn, pd, ws);
  const { zachod, poludnie, wschod, polnoc } = o.zasieg;
  swiat = swiatSpaceru({
    teren: (x, z) => wysokoscTerenu(o, d.doSwiata([x, z]), d.teren) - d.poziomZero,
    obszar: ([[zachod, poludnie], [wschod, poludnie], [wschod, polnoc], [zachod, polnoc]] as Punkt2180[]).map(d.zeSwiata),
    przeszkody: [...domSpaceru.przeszkody, ...budynki.map((budynek) => budynek.obrys.map(d.zeSwiata))],
    podesty: domSpaceru.podesty,
    stropy: domSpaceru.stropy,
    skosy: domSpaceru.skosy,
    // Skrzydło zasłania przejście tylko w swoim obecnym położeniu.
    ruchome: () => domSpaceru.drzwi.map((s, i) => przeszkodaSkrzydla(s, drzwi!.stan.otwarcie(i, performance.now()))),
  });
  // Strona otwiera się w Orbicie z Widoku startowego, czyli z narożnika wschodniego Działki.
  start = widokStartowy(parametry.widokStartowy, o, d);
  const wejscie = parametry.otwory.find((otwor) => otwor.nazwa === parametry.parter.przedWejsciem.otwor)!;
  obrysZWejsciem = { obrys: parametry.obrys, wejscie: wejscie.sciana };
  if (!stopyNaStart(swiat, start.miejsce[0], start.miejsce[2])) {
    throw new Error("W Widoku startowym nie da się stanąć w Spacerze; przesuń go w parametrach widokStartowy.");
  }
  kamera.position.set(...start.miejsce);
  orbita.target.set(...start.cel);
  pokazTryb(tryb);
  nawigacja.hidden = false;
  // Cokół od wyrównanego terenu do ±0,00 pod całym obrysem domu.
  const { dlugosc, szerokosc } = parametry.obrys;
  dom.add(prostopadloscian([-dlugosc / 2, b.teren, -szerokosc / 2], [dlugosc / 2, 0, szerokosc / 2], material.cokol));
  // Wnętrza oświetla światło nieba z okien ich pomieszczeń, a nie równe światło nieba sceny.
  const sw = swiatloWnetrz(parametry, b);
  // Lampy z Wystroju oświetlają po zmroku tylko swoje pomieszczenie, bez cieni.
  const lampy = [
    ...[...ws.parter, ...ws.poddasze].flatMap((e): LampaWnetrza[] => (e.swiatlo ? [{ punkt: e.swiatlo, pomieszczenie: sw.pomieszczenieW(e.swiatlo) }] : [])),
    ...wn.swiatla.map((punkt): LampaWnetrza => ({ punkt, pomieszczenie: sw.pomieszczenieW(punkt) })),
  ];
  wnetrzaSwiatlo = uniformyWnetrz(sw, lampy.filter((l) => l.pomieszczenie >= 0));
  otoczenieWnetrz = wnetrzaSwiatlo.uOtoczenieWnetrz.value;
  pomieszczenieOczu = sw.pomieszczenieW;
  const materialyDomu = new Set<THREE.MeshStandardMaterial>();
  dom.traverse((obiekt) => {
    if (obiekt instanceof THREE.Mesh && obiekt.material instanceof THREE.MeshStandardMaterial) materialyDomu.add(obiekt.material);
  });
  for (const m of materialyDomu) oswietlWnetrza(m, wnetrzaSwiatlo);
  // Przekrój „Parter” ścina ściany domu nad podłogą poddasza, także w cieniach; teren i Okolica zostają.
  renderer.localClippingEnabled = true;
  dom.traverse((obiekt) => {
    if (obiekt instanceof THREE.Mesh) Object.assign(obiekt.material as THREE.Material, { clippingPlanes: [ciecie], clipShadows: true });
  });
  // Cienie rzuca i przyjmuje wszystko poza pasem granicy Działki, który jest tylko oznaczeniem.
  // Szyby ich nie rzucają, żeby słońce wpadało przez okna do wnętrz.
  scena.traverse((obiekt) => {
    if (obiekt instanceof THREE.Mesh && !(obiekt.material instanceof THREE.MeshBasicMaterial)) {
      obiekt.receiveShadow = true;
      obiekt.castShadow = !(obiekt.material as THREE.Material).transparent;
    }
  });
  // Suwaki Słońca startują od dnia i godziny z parametrów; położenie geograficzne to środek domu.
  const geo = geografia(d.doSwiata([0, 0]));
  const { obrot } = parametry.posadowienie;
  suwakDnia.value = String(dzienRoku(ROK, parametry.slonce.miesiac, parametry.slonce.dzien));
  suwakGodziny.value = String(parametry.slonce.minuty);
  formularzSlonca.addEventListener("input", () => ustawSlonce(geo, obrot));
  ustawSlonce(geo, obrot);
  formularzSlonca.hidden = false;
  modelGotowy = true;
  canvas.classList.remove("wczytywanie");
  // Ujęcia kontrolne do zrzutów (ticket 26): tylko w `npm run dev`, w zbudowanej stronie tego kodu nie ma.
  if (import.meta.env.DEV) {
    const { ROZMIAR_ZRZUTU, UJECIA_KONTROLNE } = await import("./ujeciaKontrolne");
    /** Rysuje ujęcie kontrolne w stałym rozmiarze i jakości i zwraca obraz PNG; potem przywraca widok oglądającego. */
    const zrzut = async (u: (typeof UJECIA_KONTROLNE)[number]): Promise<Blob> => {
      const zapis = {
        miejsce: kamera.position.clone(),
        obrot: kamera.quaternion.clone(),
        pole: kamera.fov,
        przekroj,
        minuty: suwakGodziny.value,
        pikseleNaPunkt: renderer.getPixelRatio(),
        przyciemnienie: przyciemnienie.ustawione,
        ekspozycja: renderer.toneMappingExposure,
      };
      const { szerokosc, wysokosc } = ROZMIAR_ZRZUTU;
      renderer.setPixelRatio(1);
      kompozytor.setPixelRatio(1);
      przyciemnienie.ustaw(jakosc.przyciemnienie);
      renderer.setSize(szerokosc, wysokosc, false);
      kompozytor.setSize(szerokosc, wysokosc);
      kamera.aspect = szerokosc / wysokosc;
      kamera.fov = poleWidzenia(u.tryb, kamera.aspect);
      kamera.updateProjectionMatrix();
      ustawPrzekroj(u.przekroj);
      suwakGodziny.value = String(u.minuty ?? parametry.slonce.minuty);
      ustawSlonce(geo, obrot);
      const ujecie =
        u.kamera === "start"
          ? start!
          : u.kamera === "zGory"
            ? ujecieZGory({ ...obrysZWejsciem!, podloga: przekroj === "parter" ? 0 : poziomPoddasza, proporcja: kamera.aspect })
            : u.kamera;
      kamera.position.set(...ujecie.miejsce);
      kamera.lookAt(...ujecie.cel);
      kamera.updateMatrixWorld();
      const wPomieszczeniu = u.tryb === "spacer" && pomieszczenieOczu!(ujecie.miejsce) >= 0;
      renderer.toneMappingExposure = wPomieszczeniu ? EKSPOZYCJA.wnetrze : EKSPOZYCJA.zewnatrz;
      kompozytor.render();
      // Bufor płótna WebGL jest czytelny tylko zaraz po rysowaniu, w tym samym zadaniu.
      const adres = canvas.toDataURL("image/png");
      kamera.position.copy(zapis.miejsce);
      kamera.quaternion.copy(zapis.obrot);
      ustawPrzekroj(zapis.przekroj);
      suwakGodziny.value = zapis.minuty;
      ustawSlonce(geo, obrot);
      renderer.setPixelRatio(zapis.pikseleNaPunkt);
      kompozytor.setPixelRatio(zapis.pikseleNaPunkt);
      przyciemnienie.ustaw(zapis.przyciemnienie);
      renderer.toneMappingExposure = zapis.ekspozycja;
      dopasujRozmiar();
      kamera.fov = zapis.pole;
      kamera.updateProjectionMatrix();
      return (await fetch(adres)).blob();
    };
    /** Zapisuje zrzuty wszystkich ujęć kontrolnych w `.zrzuty/<zestaw>/` (przez serwer Vite) i zwraca ich nazwy. */
    Object.assign(window, {
      zrzutyKontrolne: async (zestaw: string) => {
        const zapisane: string[] = [];
        for (const u of UJECIA_KONTROLNE) {
          const odpowiedz = await fetch(`/__zrzut?zestaw=${encodeURIComponent(zestaw)}&nazwa=${encodeURIComponent(u.nazwa)}`, {
            method: "POST",
            body: await zrzut(u),
          });
          if (!odpowiedz.ok) throw new Error(`Nie udało się zapisać zrzutu „${u.nazwa}” (${odpowiedz.status}).`);
          zapisane.push(u.nazwa);
        }
        return zapisane;
      },
    });
  }
} catch (blad) {
  canvas.classList.remove("wczytywanie");
  const komunikat = document.createElement("p");
  komunikat.className = "blad";
  komunikat.textContent = `Nie udało się zbudować Modelu. ${blad instanceof Error ? blad.message : String(blad)}`;
  document.querySelector(".podpis")!.append(komunikat);
  throw blad;
}

function dopasujRozmiar() {
  const { clientWidth: w, clientHeight: h } = canvas;
  renderer.setSize(w, h, false);
  kompozytor.setSize(w, h);
  kamera.aspect = w / h;
  if (!lot) kamera.fov = poleWidzenia(tryb, kamera.aspect);
  kamera.updateProjectionMatrix();
}
window.addEventListener("resize", dopasujRozmiar);
dopasujRozmiar();

let poprzedniaKlatka: number | undefined;
renderer.setAnimationLoop((czas) => {
  const odstep = poprzedniaKlatka === undefined ? 0 : czas - poprzedniaKlatka;
  if (modelGotowy && poprzedniaKlatka !== undefined) {
    const zmiana = regulator.klatka(odstep);
    if (zmiana !== null) {
      renderer.setPixelRatio(zmiana.pikseleNaPunkt);
      kompozytor.setPixelRatio(zmiana.pikseleNaPunkt);
      przyciemnienie.ustaw(zmiana.przyciemnienie);
      dopasujRozmiar();
    }
  }
  poprzedniaKlatka = czas;
  const terazMs = performance.now();
  if (ruchDrzwiDo > -Infinity) {
    ustawDrzwi(terazMs);
    renderer.shadowMap.needsUpdate = true;
    // Ostatnie ustawienie przypada na pierwszą klatkę po końcu ruchu, także gdy karta była w tle.
    if (terazMs >= ruchDrzwiDo) ruchDrzwiDo = -Infinity;
  }
  if (tryb !== "spacer" || lot) podpowiedzDrzwi.hidden = true;
  if (lot) {
    const postep = (performance.now() - lot.start) / CZAS_PRZELOTU;
    const { miejsce, cel } = przelot(lot.z, lot.na, postep);
    kamera.position.set(...miejsce);
    kamera.lookAt(...cel);
    // Pole widzenia zmienia się płynnie razem z przelotem, np. z wąskiej Orbity na szerszy Spacer.
    kamera.fov = lot.pole + (poleWidzenia(lot.tryb, kamera.aspect) - lot.pole) * Math.min(1, postep);
    kamera.updateProjectionMatrix();
    if (postep >= 1) wyladuj(lot.na, lot.tryb);
  } else if (tryb === "spacer") {
    // Przycisk drzwi, gdy przed oglądającym są drzwi w zasięgu ręki.
    const i = drzwiNaWprost();
    podpowiedzDrzwi.hidden = i < 0;
    if (i >= 0) {
      const otwarte = drzwi!.stan.otwarte(i);
      const napis =
        czas < odsunSieDo ? "Odsuń się od skrzydła" : dotyk ? (otwarte ? "Zamknij drzwi" : "Otwórz drzwi") : otwarte ? "E – zamknij" : "E – otwórz";
      if (podpowiedzDrzwi.textContent !== napis) podpowiedzDrzwi.textContent = napis;
    }
    // Po dłuższej przerwie (np. karta w tle) oglądający nie przeskakuje dalej niż o jedną krótką klatkę.
    idz(Math.min(odstep, 100) / 1000);
  } else {
    orbita.update();
  }
  const wPomieszczeniu = tryb === "spacer" && !lot && pomieszczenieOczu !== null && pomieszczenieOczu(kamera.position.toArray()) >= 0;
  const ekspozycja = wPomieszczeniu ? EKSPOZYCJA.wnetrze : EKSPOZYCJA.zewnatrz;
  renderer.toneMappingExposure += (ekspozycja - renderer.toneMappingExposure) * Math.min(1, odstep / 1000 / EKSPOZYCJA.czas);
  kompozytor.render();
});
