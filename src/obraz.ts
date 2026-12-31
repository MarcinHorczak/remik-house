import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { jakoscPoczatkowa, regulatorJakosci } from "./jakosc";
import { PrzyciemnienieNaroznikow } from "./przyciemnienie";
import { poleWidzenia } from "./tryby";

/**
 * Ekspozycja obrazu na zewnątrz i w pomieszczeniu: wnętrze dostaje przez okna dużo mniej światła niż teren,
 * więc w Spacerze w pomieszczeniu obraz rozjaśnia się płynnie, jak oko, które przyzwyczaja się do wnętrza.
 */
export const EKSPOZYCJA = { zewnatrz: 1, wnetrze: 2.4, czas: 0.6 };

/** Renderer, scena, kamera i przetwarzanie obrazu (przyciemnienie narożników, tone mapping) na płótnie `canvas`. */
export function utworzObraz(canvas: HTMLCanvasElement, dotyk: boolean) {
  // Na telefonie i tablecie jakość jest niższa od startu, a regulator obniża ją dalej, gdy obraz się tnie.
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

  // Kamera dostaje Widok startowy, gdy jest już teren Okolicy; do tego czasu płótno jest ukryte.
  const kamera = new THREE.PerspectiveCamera(poleWidzenia("orbita", 1), 1, 0.1, 1000);
  kamera.position.set(16, 9, 18);

  const przyciemnienie = new PrzyciemnienieNaroznikow(kamera, jakosc.przyciemnienie);
  kompozytor.addPass(new RenderPass(scena, kamera));
  kompozytor.addPass(przyciemnienie);
  kompozytor.addPass(new OutputPass());

  return {
    jakosc,
    renderer,
    kompozytor,
    scena,
    kamera,
    przyciemnienie,
    anizotropia,
    /** Cienie narysują się od nowa w najbliższej klatce, np. po zmianie Słońca albo Przekroju. */
    odswiezCienie() {
      renderer.shadowMap.needsUpdate = true;
    },
    /** Rozmiar obrazu w punktach ekranu i proporcja kamery; pole widzenia ustawia ten, kto steruje kamerą. */
    ustawRozmiar(szerokosc: number, wysokosc: number) {
      renderer.setSize(szerokosc, wysokosc, false);
      kompozytor.setSize(szerokosc, wysokosc);
      kamera.aspect = szerokosc / wysokosc;
    },
    /** Podaje regulatorowi czas klatki; zwraca `true`, gdy zmienił jakość i trzeba dopasować rozmiar obrazu. */
    regulujJakosc(odstep: number): boolean {
      const zmiana = regulator.klatka(odstep);
      if (zmiana === null) return false;
      renderer.setPixelRatio(zmiana.pikseleNaPunkt);
      kompozytor.setPixelRatio(zmiana.pikseleNaPunkt);
      przyciemnienie.ustaw(zmiana.przyciemnienie);
      return true;
    },
    /** Rysuje klatkę po `odstep` ms od poprzedniej; ekspozycja płynnie dąży do tej dla wnętrza albo zewnątrz. */
    rysuj(odstep: number, wPomieszczeniu: boolean) {
      const ekspozycja = wPomieszczeniu ? EKSPOZYCJA.wnetrze : EKSPOZYCJA.zewnatrz;
      renderer.toneMappingExposure += (ekspozycja - renderer.toneMappingExposure) * Math.min(1, odstep / 1000 / EKSPOZYCJA.czas);
      kompozytor.render();
    },
  };
}

export type Obraz = ReturnType<typeof utworzObraz>;
