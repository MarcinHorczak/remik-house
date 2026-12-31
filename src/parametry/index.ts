import { wczytajKatDachu, wczytajKomin, wczytajOkladzine, wczytajOknaDachowe, wczytajOtwory, wczytajRynny } from "./bryla";
import { Czytnik } from "./czytnik";
import { wczytajBudynkiWKolorze, wczytajDojazd, wczytajDrzewaPrzyLesie, wczytajPosadowienie, wczytajSlonce, wczytajWidokStartowy } from "./okolica";
import { wczytajTarasy } from "./tarasy";
import { wczytajParter, wczytajPoddasze } from "./wnetrza";
import { wczytajWyglad } from "./wyglad";
import { wczytajWystroj } from "./wystroj";

export { SCIANY, STRONY_DACHU, type OknoDachowe, type Otwor, type Przejscie, type RodzajOtworu, type Sciana, type StronaDachu } from "./bryla";
export { STRONY_SWIATA, type PunktRzutuParteru, type Skrzydlo, type StronaSwiata } from "./czytnik";
export { RODZAJE_GORNYCH, RODZAJE_MODULOW, type CiagKuchenny, type Kuchnia, type Modul, type ModulGorny, type RodzajGornego, type RodzajModulu, type Slupek } from "./kuchnia";
export type { WidokStartowyParametrow } from "./okolica";
export type { Schody, Tarasy } from "./tarasy";
export {
  MEBLE_Z_TYLEM,
  OBROBKI_OTWORU,
  RODZAJE_MEBLI,
  type DrzwiWewnetrzne,
  type Mebel,
  type ObrobkaOtworu,
  type Pomieszczenie,
  type RodzajMebla,
  type ScianaDzialowa,
  type SchodyParteru,
} from "./wnetrza";
export { ELEMENTY_DOMU, type ElementDomu, type Faktura, type Material } from "./wyglad";
export type { ElementWystrojuParametrow, RodzajWystroju } from "./wystroj";

/**
 * Sprawdza dane z pliku parametrów (model/parametry.json, ADR 0001) i zwraca je jako Parametry.
 * Rzuca błąd z nazwą parametru, gdy wartości brakuje albo jest nieprawidłowa. Wymiary w metrach, kąty w stopniach.
 */
export function wczytajParametry(dane: unknown) {
  const c = new Czytnik(dane);
  const kat = wczytajKatDachu(c);
  return {
    posadowienie: wczytajPosadowienie(c),
    obrys: { dlugosc: c.liczba("obrys.dlugosc"), szerokosc: c.liczba("obrys.szerokosc") },
    sciany: { grubosc: c.liczba("sciany.grubosc") },
    parter: wczytajParter(c),
    poddasze: wczytajPoddasze(c),
    strop: { grubosc: c.liczba("strop.grubosc") },
    scianaKolankowa: { wysokosc: c.liczba("scianaKolankowa.wysokosc") },
    dach: { kat, grubosc: c.liczba("dach.grubosc") },
    /** Wysięg okapu w poziomie, mierzony od lica ściany. */
    okap: {
      wzdluzScian: c.liczba("okap.wzdluzScian", "nieujemna"),
      przySzczytach: c.liczba("okap.przySzczytach", "nieujemna"),
      gruboscPodbitki: c.liczba("okap.gruboscPodbitki"),
    },
    otwory: wczytajOtwory(c),
    oknaDachowe: wczytajOknaDachowe(c),
    komin: wczytajKomin(c),
    /** Ozdobny wiązar w szczytach: przekrój kwadratowej belki i odległość jętki pod spodem kalenicy. */
    wiazar: { belka: c.liczba("wiazar.belka"), jetkaPodKalenica: c.liczba("wiazar.jetkaPodKalenica") },
    tarasy: wczytajTarasy(c),
    dojazd: wczytajDojazd(c),
    drzewaPrzyLesie: wczytajDrzewaPrzyLesie(c),
    budynkiWKolorze: wczytajBudynkiWKolorze(c),
    widokStartowy: wczytajWidokStartowy(c),
    slonce: wczytajSlonce(c),
    rynny: wczytajRynny(c),
    okladzina: wczytajOkladzine(c),
    wyglad: wczytajWyglad(c),
    wystroj: wczytajWystroj(c),
  };
}

/** Parametry Modelu, wczytywane z model/parametry.json (ADR 0001). */
export type Parametry = ReturnType<typeof wczytajParametry>;
