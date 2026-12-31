import type { Model } from "../budowa";
import { EKSPOZYCJA, type Obraz } from "../obraz";
import { poleWidzenia, ujecieZGory } from "../tryby";
import type { PanelSlonca } from "../ui/panelSlonca";
import { ROZMIAR_ZRZUTU, UJECIA_KONTROLNE, type UjecieKontrolne } from "../ujeciaKontrolne";
import type { Widoki } from "../widoki";

/**
 * Furtka do zrzutów ujęć kontrolnych (ticket 26), tylko w `npm run dev`: `zrzutyKontrolne(zestaw)` w konsoli
 * przeglądarki zapisuje zrzuty wszystkich ujęć w `.zrzuty/<zestaw>/` przez serwer Vite i zwraca ich nazwy.
 * `dopasujRozmiar` przywraca rozmiar obrazu i pole widzenia oglądającego po zrzucie.
 */
export function zainstalujZrzuty({
  obraz,
  canvas,
  widoki,
  panel,
  model,
  minutyStartowe,
  dopasujRozmiar,
}: {
  obraz: Obraz;
  canvas: HTMLCanvasElement;
  widoki: Widoki;
  panel: PanelSlonca;
  model: Model;
  minutyStartowe: number;
  dopasujRozmiar: () => void;
}) {
  const { renderer, kompozytor, kamera, przyciemnienie, jakosc } = obraz;

  /** Rysuje ujęcie kontrolne w stałym rozmiarze i jakości i zwraca obraz PNG; potem przywraca widok oglądającego. */
  async function zrzut(u: UjecieKontrolne): Promise<Blob> {
    const zapis = {
      miejsce: kamera.position.clone(),
      obrot: kamera.quaternion.clone(),
      pole: kamera.fov,
      przekroj: widoki.stan.przekroj,
      minuty: panel.minuty,
      pikseleNaPunkt: renderer.getPixelRatio(),
      przyciemnienie: przyciemnienie.ustawione,
      ekspozycja: renderer.toneMappingExposure,
    };
    const { szerokosc, wysokosc } = ROZMIAR_ZRZUTU;
    renderer.setPixelRatio(1);
    kompozytor.setPixelRatio(1);
    przyciemnienie.ustaw(jakosc.przyciemnienie);
    obraz.ustawRozmiar(szerokosc, wysokosc);
    kamera.fov = poleWidzenia(u.tryb, kamera.aspect);
    kamera.updateProjectionMatrix();
    widoki.ustawPrzekroj(u.przekroj);
    panel.minuty = u.minuty ?? minutyStartowe;
    panel.ustaw();
    const ujecie =
      u.kamera === "start"
        ? model.start
        : u.kamera === "zGory"
          ? ujecieZGory({ ...model.obrysZWejsciem, podloga: widoki.podlogaPrzekroju(), proporcja: kamera.aspect })
          : u.kamera;
    kamera.position.set(...ujecie.miejsce);
    kamera.lookAt(...ujecie.cel);
    kamera.updateMatrixWorld();
    const wPomieszczeniu = u.tryb === "spacer" && model.pomieszczenieW(ujecie.miejsce) >= 0;
    renderer.toneMappingExposure = wPomieszczeniu ? EKSPOZYCJA.wnetrze : EKSPOZYCJA.zewnatrz;
    kompozytor.render();
    // Bufor płótna WebGL jest czytelny tylko zaraz po rysowaniu, w tym samym zadaniu.
    const adres = canvas.toDataURL("image/png");
    kamera.position.copy(zapis.miejsce);
    kamera.quaternion.copy(zapis.obrot);
    widoki.ustawPrzekroj(zapis.przekroj);
    panel.minuty = zapis.minuty;
    panel.ustaw();
    renderer.setPixelRatio(zapis.pikseleNaPunkt);
    kompozytor.setPixelRatio(zapis.pikseleNaPunkt);
    przyciemnienie.ustaw(zapis.przyciemnienie);
    renderer.toneMappingExposure = zapis.ekspozycja;
    dopasujRozmiar();
    kamera.fov = zapis.pole;
    kamera.updateProjectionMatrix();
    return (await fetch(adres)).blob();
  }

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
