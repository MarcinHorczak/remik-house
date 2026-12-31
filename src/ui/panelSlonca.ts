import * as THREE from "three";
import type { Obraz } from "../obraz";
import { KOLOR_LAMP, MOC_LAMP, type UniformyWnetrz } from "../oswietlenie";
import type { ElementDomu } from "../parametry";
import { czasUrzedowy, dzienRoku, kierunekDoSlonca, opisDnia, opisGodziny, oswietlenie, polozenieSlonca, type Geografia } from "../slonce";

/**
 * Słońce rzuca cienie w kwadracie o boku 2 × `zasieg` m wokół domu: Działka, las od południowego wschodu,
 * stok od południowego zachodu i najbliższe domy. Światło stoi `odleglosc` m od domu w stronę słońca.
 */
const CIENIE = { zasieg: 130, odleglosc: 400 };

/** Co oświetla Słońce w zbudowanym Modelu. */
export interface OswietlanyModel {
  /** Położenie geograficzne środka domu i obrót domu względem północy w stopniach. */
  geo: Geografia;
  obrot: number;
  material: Record<ElementDomu, THREE.Material>;
  wnetrza: UniformyWnetrz;
}

/**
 * Światło nieba i słońca w scenie oraz suwaki dnia i godziny, które je ustawiają. Na telefonie suwaki są w menu:
 * przycisk je otwiera i zamyka, a dotknięcie Modelu zamyka.
 */
export function panelSlonca(obraz: Obraz, canvas: HTMLCanvasElement) {
  const { scena, jakosc } = obraz;
  const niebo = new THREE.HemisphereLight(0xffffff, 0x94958c, 1.2);
  scena.add(niebo);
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

  const formularz = document.querySelector<HTMLFormElement>(".slonce")!;
  const menu = document.querySelector<HTMLButtonElement>(".menu-slonca")!;
  const pokaz = (otwarte: boolean) => {
    formularz.classList.toggle("otwarte", otwarte);
    menu.setAttribute("aria-expanded", String(otwarte));
  };
  menu.addEventListener("click", () => pokaz(!formularz.classList.contains("otwarte")));
  canvas.addEventListener("pointerdown", () => pokaz(false));
  const suwakDnia = formularz.elements.namedItem("dzien") as HTMLInputElement;
  const suwakGodziny = formularz.elements.namedItem("godzina") as HTMLInputElement;
  const opisDniaSuwaka = formularz.elements.namedItem("opisDnia") as HTMLOutputElement;
  const opisGodzinySuwaka = formularz.elements.namedItem("opisGodziny") as HTMLOutputElement;
  /** Rok suwaka dnia: bieżący, żeby daty i zmiana czasu zgadzały się z kalendarzem oglądającego. */
  const ROK = new Date().getFullYear();
  suwakDnia.max = String(dzienRoku(ROK, 12, 31));

  let model: OswietlanyModel | null = null;
  /** Dzień roku i minuty suwaków na start, z parametrów. */
  let startowe = { dzien: Number(suwakDnia.value), minuty: Number(suwakGodziny.value) };

  /** Ustawia słońce, światło nieba, lampy i tło według suwaków dnia i godziny. */
  function ustaw() {
    if (!model) return;
    const [dzien, minuty] = [Number(suwakDnia.value), Number(suwakGodziny.value)];
    opisDniaSuwaka.value = opisDnia(ROK, dzien);
    opisGodzinySuwaka.value = opisGodziny(minuty);
    const polozenie = polozenieSlonca(czasUrzedowy(ROK, dzien, minuty), model.geo);
    const swiatlo = oswietlenie(polozenie.wysokosc);
    slonce.position.set(...kierunekDoSlonca(polozenie, model.geo.zbieznosc, model.obrot)).multiplyScalar(CIENIE.odleglosc);
    slonce.intensity = swiatlo.slonce;
    slonce.color.setRGB(...swiatlo.kolorSlonca);
    niebo.intensity = swiatlo.niebo;
    model.wnetrza.uNiebo.value.copy(niebo.color).multiplyScalar(swiatlo.niebo);
    model.wnetrza.uSwiatloLamp.value.copy(KOLOR_LAMP).multiplyScalar(MOC_LAMP * swiatlo.lampy);
    // Abażury i listwy LED w kuchni świecą razem z lampami.
    for (const [element, jasnosc] of [["abazur", 0.9], ["led", 2]] as const) {
      const m = model.material[element] as THREE.MeshStandardMaterial;
      m.emissive.copy(KOLOR_LAMP);
      m.emissiveIntensity = jasnosc * swiatlo.lampy;
    }
    (scena.background as THREE.Color).setRGB(...swiatlo.tlo, THREE.SRGBColorSpace);
    obraz.odswiezCienie();
  }

  return {
    /** Model jest zbudowany: suwaki startują od dnia i godziny z parametrów i pojawiają się na stronie. */
    podlacz(m: OswietlanyModel, start: { miesiac: number; dzien: number; minuty: number }) {
      model = m;
      startowe = { dzien: dzienRoku(ROK, start.miesiac, start.dzien), minuty: start.minuty };
      suwakDnia.value = String(startowe.dzien);
      suwakGodziny.value = String(startowe.minuty);
      formularz.addEventListener("input", ustaw);
      ustaw();
      formularz.hidden = false;
    },
    /** Dzień roku i minuty, od których suwaki startują (z parametrów). */
    get startowe() {
      return startowe;
    },
    /** Dzień roku suwaka; po zmianie trzeba wywołać `ustaw`. */
    get dzien() {
      return Number(suwakDnia.value);
    },
    set dzien(d: number) {
      suwakDnia.value = String(d);
    },
    /** Godzina suwaka w minutach od północy; po zmianie trzeba wywołać `ustaw`. */
    get minuty() {
      return Number(suwakGodziny.value);
    },
    set minuty(m: number) {
      suwakGodziny.value = String(m);
    },
    ustaw,
  };
}

export type PanelSlonca = ReturnType<typeof panelSlonca>;
