import plikParametrow from "../model/parametry.json";
import { zbudujModel, type Model } from "./budowa";
import { drzwiNaScenie } from "./drzwiNaScenie";
import { utworzObraz } from "./obraz";
import { wczytajParametry } from "./parametry";
import { wSpacerze } from "./stanWidoku";
import { panelSlonca } from "./ui/panelSlonca";
import { sterowanieSpaceru } from "./ui/spacer";
import { utworzWidoki } from "./widoki";

/**
 * Punkt składania strony: obraz, sterowanie (Orbita, Spacer, drzwi, Słońce), budowa Modelu z parametrów
 * i pętla klatek. Szczegóły są w modułach; tu tylko łączy się je ze sobą.
 */
const canvas = document.querySelector<HTMLCanvasElement>("#scena")!;
const dotyk = window.matchMedia("(pointer: coarse)").matches;
const obraz = utworzObraz(canvas, dotyk);
const { kamera, renderer } = obraz;

/** Zbudowany Model; do tego czasu płótno jest ukryte, a regulator jakości nie mierzy płynności. */
let model: Model | null = null;
const widoki = utworzWidoki({ kamera, canvas, spacer: () => spacer, naPrzekroj: (p) => model?.pokazPrzekroj(p) });
const drzwi = drzwiNaScenie({
  kamera,
  canvas,
  dotyk,
  stan: () => widoki.stan,
  stopy: () => spacer.stopy,
  odswiezCienie: obraz.odswiezCienie,
});
const spacer = sterowanieSpaceru({ kamera, canvas, stan: () => widoki.stan, drzwi: () => drzwi });
const panel = panelSlonca(obraz, canvas);

function dopasujRozmiar() {
  obraz.ustawRozmiar(canvas.clientWidth, canvas.clientHeight);
  widoki.dopasujPole();
  kamera.updateProjectionMatrix();
}

try {
  const parametry = wczytajParametry(plikParametrow);
  const zbudowany = await zbudujModel(obraz, parametry, (i) => drzwi.otwarcie(i));
  drzwi.podlacz(zbudowany.drzwi);
  spacer.podlacz(zbudowany.swiat);
  widoki.podlacz(zbudowany);
  panel.podlacz(zbudowany, parametry.slonce);
  model = zbudowany;
  canvas.classList.remove("wczytywanie");
  // Ujęcia kontrolne do zrzutów (ticket 26): tylko w `npm run dev`, w zbudowanej stronie tego kodu nie ma.
  if (import.meta.env.DEV) {
    const { zainstalujZrzuty } = await import("./dev/zrzuty");
    zainstalujZrzuty({ obraz, canvas, widoki, panel, model, minutyStartowe: parametry.slonce.minuty, dopasujRozmiar });
  }
} catch (blad) {
  canvas.classList.remove("wczytywanie");
  const komunikat = document.createElement("p");
  komunikat.className = "blad";
  komunikat.textContent = `Nie udało się zbudować Modelu. ${blad instanceof Error ? blad.message : String(blad)}`;
  document.querySelector(".podpis")!.append(komunikat);
  throw blad;
}

window.addEventListener("resize", dopasujRozmiar);
dopasujRozmiar();

let poprzedniaKlatka: number | undefined;
renderer.setAnimationLoop((czas) => {
  const odstep = poprzedniaKlatka === undefined ? 0 : czas - poprzedniaKlatka;
  if (model && poprzedniaKlatka !== undefined && obraz.regulujJakosc(odstep)) dopasujRozmiar();
  poprzedniaKlatka = czas;
  const teraz = performance.now();
  drzwi.klatka(czas, teraz);
  // Po dłuższej przerwie (np. karta w tle) oglądający nie przeskakuje dalej niż o jedną krótką klatkę.
  if (!widoki.klatka(teraz)) spacer.idz(Math.min(odstep, 100) / 1000);
  const wPomieszczeniu = model !== null && wSpacerze(widoki.stan) && model.pomieszczenieW(kamera.position.toArray()) >= 0;
  obraz.rysuj(odstep, wPomieszczeniu);
});
