import type { Punkt3 } from "../bryla";
import type { Model } from "../budowa";
import type { DrzwiNaScenie } from "../drzwiNaScenie";
import { EKSPOZYCJA, type Obraz } from "../obraz";
import { wSpacerze } from "../stanWidoku";
import { poleWidzenia, ujecieZGory } from "../tryby";
import type { PanelSlonca } from "../ui/panelSlonca";
import type { SterowanieSpaceru } from "../ui/spacer";
import { ROZMIAR_ZRZUTU, UJECIA_KONTROLNE, type UjecieKontrolne } from "../ujeciaKontrolne";
import type { Widoki } from "../widoki";

/**
 * Furtka do zrzutów ujęć kontrolnych (ticket 26), tylko w `npm run dev`: `zrzutyKontrolne(zestaw)` w konsoli
 * przeglądarki zapisuje zrzuty wszystkich ujęć w `.zrzuty/<zestaw>/` przez serwer Vite i zwraca ich nazwy.
 * Dzień i godzina Słońca są z parametrów (godzinę może zmienić ujęcie), a drzwi muszą być zamknięte, żeby zrzuty
 * wychodziły takie same bez względu na to, co oglądający zrobił wcześniej. `dopasujRozmiar` przywraca rozmiar obrazu
 * i pole widzenia oglądającego po zrzucie.
 *
 * `staniWSpacerze(miejsce, cel)` stawia oglądającego w Spacerze w punkcie `miejsce` (x, y, z w układzie domu; y to oko,
 * stopy stają na podłożu pod nim) z wzrokiem na `cel`, np. przed drzwiami, żeby sprawdzić je kliknięciem albo klawiszem E.
 */
export function zainstalujZrzuty({
  obraz,
  canvas,
  widoki,
  panel,
  model,
  drzwi,
  spacer,
  dopasujRozmiar,
}: {
  obraz: Obraz;
  canvas: HTMLCanvasElement;
  widoki: Widoki;
  panel: PanelSlonca;
  model: Model;
  drzwi: DrzwiNaScenie;
  spacer: SterowanieSpaceru;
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
      dzien: panel.dzien,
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
    panel.dzien = panel.startowe.dzien;
    panel.minuty = u.minuty ?? panel.startowe.minuty;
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
    panel.dzien = zapis.dzien;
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
    staniWSpacerze: (miejsce: Punkt3, cel: Punkt3) => {
      if (!wSpacerze(widoki.stan)) throw new Error("Najpierw przejdź do Spaceru i poczekaj na koniec przelotu.");
      spacer.wyladuj({ miejsce, cel });
    },
    zrzutyKontrolne: async (zestaw: string) => {
      if (drzwi.jakiesOtwarte()) throw new Error("Zamknij wszystkie drzwi przed zrzutami ujęć kontrolnych: ujęcia pokazują dom z zamkniętymi drzwiami.");
      const zapisane: string[] = [];
      for (const u of UJECIA_KONTROLNE) {
        const odpowiedz = await fetch(`/__zrzut?zestaw=${encodeURIComponent(zestaw)}&nazwa=${encodeURIComponent(u.nazwa)}`, {
          method: "POST",
          body: await zrzut(u),
        });
        if (!odpowiedz.ok) throw new Error(`Nie udało się zapisać zrzutu „${u.nazwa}” (${odpowiedz.status}): ${await odpowiedz.text()}`);
        zapisane.push(u.nazwa);
      }
      return zapisane;
    },
  });
}
