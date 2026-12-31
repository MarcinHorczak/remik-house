import { wczytajKolor, wczytajLamana, wczytajPunkt, type Czytnik } from "./czytnik";

/**
 * Dom na Działce: środek obrysu domu w układzie PL-1992 (EPSG:2180), `wschod` i `polnoc` w metrach,
 * oraz `obrot`, czyli azymut kalenicy od szczytu zachodniego do wschodniego (90° to kalenica wschód–zachód jak na Rzucie).
 * Teren pod domem i tarasami jest wyrównany z `wyrownanie.margines` m zapasu, a dalej łagodnie przechodzi
 * w teren z NMT na szerokości `wyrownanie.skarpa` m. Drzew nie ma w obrysie domu i tarasów ani bliżej niż
 * `buforDrzew` m od niego.
 */
export function wczytajPosadowienie(c: Czytnik) {
  const obrot = c.liczba("posadowienie.obrot", "nieujemna");
  if (obrot >= 360) {
    throw new Error(`Parametr posadowienie.obrot musi być mniejszy niż 360°, a jest: ${obrot}`);
  }
  return {
    wschod: c.liczba("posadowienie.wschod"),
    polnoc: c.liczba("posadowienie.polnoc"),
    obrot,
    wyrownanie: {
      margines: c.liczba("posadowienie.wyrownanie.margines", "nieujemna"),
      skarpa: c.liczba("posadowienie.wyrownanie.skarpa"),
    },
    buforDrzew: c.liczba("posadowienie.buforDrzew", "nieujemna"),
  };
}

/**
 * Planowany Dojazd z kruszywa: pas szerokości `szerokosc` m wzdłuż łamanej `przebieg`, której punkty są
 * w PL-1992 (EPSG:2180) jak `posadowienie`. Przebieg zaczyna się na ul. Długiej, biegnie klinem Działki
 * od północnego wschodu i kończy się przed wejściem do domu. W wierzchołkach łamanej droga skręca łukiem
 * o promieniu `promienLuku` m (mniejszym, gdy odcinek jest za krótki).
 */
export function wczytajDojazd(c: Czytnik) {
  const przebieg = wczytajLamana(c, "dojazd.przebieg");
  const szerokosc = c.liczba("dojazd.szerokosc");
  const promienLuku = c.liczba("dojazd.promienLuku");
  if (promienLuku < szerokosc / 2) {
    throw new Error(
      `Parametr dojazd.promienLuku musi być co najmniej połową dojazd.szerokosc (${szerokosc / 2} m), a jest: ${promienLuku}`,
    );
  }
  return { szerokosc, przebieg, promienLuku };
}

/**
 * Pas na Działce bez drzew wzdłuż jej granicy z lasem: `granica` to łamana w PL-1992 (EPSG:2180) jak `posadowienie`,
 * a `szerokosc` to szerokość pasu w metrach, liczona od granicy w głąb Działki.
 */
export const wczytajDrzewaPrzyLesie = (c: Czytnik) => ({
  granica: wczytajLamana(c, "drzewaPrzyLesie.granica"),
  szerokosc: c.liczba("drzewaPrzyLesie.szerokosc", "nieujemna"),
});

/** Sąsiednie budynki do `scianyOdDzialki` m od granicy Działki mają ściany w kolorze `sciany`; dachy wszystkich mają kolor z ortofotomapy. */
export const wczytajBudynkiWKolorze = (c: Czytnik) => ({
  scianyOdDzialki: c.liczba("budynkiWKolorze.scianyOdDzialki", "nieujemna"),
  sciany: wczytajKolor(c, "budynkiWKolorze.sciany"),
});

/**
 * Widok startowy: narożnik wschodni Działki. `miejsce` i `cel` są w PL-1992 (EPSG:2180) jak `posadowienie`.
 * Oko jest `nadTerenem` m nad terenem (z wyrównaniem pod domem i tarasami), a patrzy na `cel`
 * (bez niego na środek obrysu domu) `celNadZerem` m nad ±0,00 parteru. Stąd zaczyna się też Spacer.
 */
export function wczytajWidokStartowy(c: Czytnik) {
  return {
    miejsce: wczytajPunkt(c, "widokStartowy.miejsce"),
    nadTerenem: c.liczba("widokStartowy.nadTerenem", "nieujemna"),
    celNadZerem: c.liczba("widokStartowy.celNadZerem", "nieujemna"),
    ...(c.jest("widokStartowy.cel") ? { cel: wczytajPunkt(c, "widokStartowy.cel") } : {}),
  };
}
export type WidokStartowyParametrow = ReturnType<typeof wczytajWidokStartowy>;

/**
 * Dzień (`miesiac` 1–12, `dzien` miesiąca) i godzina (`minuty` po północy, czas urzędowy w Polsce), na które ustawione
 * są na start suwaki Słońca. W pliku dzień jest w zapisie "MM-DD" (w roku nieprzestępnym), a godzina "GG:MM".
 */
export function wczytajSlonce(c: Czytnik) {
  const dzien = c.napis("slonce.dzien");
  const [, mm, dd] = /^(\d\d)-(\d\d)$/.exec(dzien) ?? [];
  const [miesiac, dzienMiesiaca] = [Number(mm), Number(dd)];
  // Rok 2027 jest nieprzestępny: 29 lutego nie przechodzi.
  const data = new Date(Date.UTC(2027, miesiac - 1, dzienMiesiaca));
  if (!mm || data.getUTCMonth() !== miesiac - 1 || data.getUTCDate() !== dzienMiesiaca) {
    throw new Error(`Parametr slonce.dzien musi być dniem roku w zapisie "MM-DD", np. "06-21", a jest: ${JSON.stringify(dzien)}`);
  }
  const godzina = c.napis("slonce.godzina");
  const [, gg, min] = /^(\d\d):(\d\d)$/.exec(godzina) ?? [];
  if (!gg || Number(gg) > 23 || Number(min) > 59) {
    throw new Error(`Parametr slonce.godzina musi być godziną w zapisie "GG:MM", np. "15:00", a jest: ${JSON.stringify(godzina)}`);
  }
  return { miesiac, dzien: dzienMiesiaca, minuty: Number(gg) * 60 + Number(min) };
}
