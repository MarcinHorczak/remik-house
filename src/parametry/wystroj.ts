import { calkowita, STRONY_SWIATA, wczytajKolor, wczytajPrzelacznik, wczytajProstokat, wczytajPunkt, type Czytnik, type Sprawdzenie } from "./czytnik";

const RODZAJE_WYSTROJU = ["regal", "dywan", "wieszak", "polana", "koc", "pufa", "obraz", "lustro", "recznik", "lampaStojaca", "lampkaNocna", "model"] as const;
export type RodzajWystroju = (typeof RODZAJE_WYSTROJU)[number];

/**
 * Element Wystroju z punktami jak na Rzucie. Regały, dywany, wieszaki z ubraniami, stojaki z polanami, pufy, koce, obrazy,
 * lustra, ręczniki i lampy powstają w kodzie (`od`–`do` to prostokąt w rzucie, `nad` to spód nad podłogą kondygnacji),
 * a `model` to gotowy model CC0 z public/wystroj (ADR 0002) postawiony środkiem podstawy w `miejsce`, przeskalowany
 * proporcjonalnie do `wysokosc` i obrócony o `obrot` stopni w lewo (patrząc z góry). Lampy i modele ze `swiatlo`
 * świecą po zmroku.
 */
function wczytajElementWystroju(c: Czytnik, s: string) {
  const nazwa = c.napis(`${s}.nazwa`);
  const opis = ` (${nazwa})`;
  const rodzaj = c.jeden(`${s}.rodzaj`, RODZAJE_WYSTROJU, opis);
  const prostokat = () => wczytajProstokat(c, s, opis);
  const liczba = (pole: string, sprawdzenie: Sprawdzenie = "dodatnia") => c.liczba(`${s}.${pole}`, sprawdzenie, opis);
  const nad = () => liczba("nad", "nieujemna");
  switch (rodzaj) {
    case "regal": {
      const polki = calkowita(`${s}.polki`, liczba("polki"), opis);
      return { nazwa, rodzaj, ...prostokat(), tyl: c.jeden(`${s}.tyl`, STRONY_SWIATA, opis), wysokosc: liczba("wysokosc"), polki };
    }
    case "dywan":
      return { nazwa, rodzaj, ...prostokat() };
    case "wieszak":
    case "polana":
      return { nazwa, rodzaj, ...prostokat(), wysokosc: liczba("wysokosc") };
    case "koc":
    case "lustro":
    case "recznik":
    case "pufa":
    case "obraz":
      return { nazwa, rodzaj, ...prostokat(), nad: c.jest(`${s}.nad`) ? nad() : 0, wysokosc: liczba("wysokosc") };
    case "lampaStojaca":
      return { nazwa, rodzaj, miejsce: wczytajPunkt(c, `${s}.miejsce`), wysokosc: liczba("wysokosc") };
    case "lampkaNocna":
      return { nazwa, rodzaj, miejsce: wczytajPunkt(c, `${s}.miejsce`), nad: nad() };
    case "model":
      return {
        nazwa,
        rodzaj,
        model: c.napis(`${s}.model`),
        miejsce: wczytajPunkt(c, `${s}.miejsce`),
        nad: c.jest(`${s}.nad`) ? nad() : 0,
        wysokosc: liczba("wysokosc"),
        obrot: c.jest(`${s}.obrot`) ? c.liczba(`${s}.obrot`, "nieujemna", opis) : 0,
        swiatlo: wczytajPrzelacznik(c, `${s}.swiatlo`, opis),
      };
  }
}
export type ElementWystrojuParametrow = ReturnType<typeof wczytajElementWystroju>;

/** Wystrój parteru i poddasza; grzbiety książek w regałach mają kolory z `grzbietyKsiazek` (#rrggbb). */
export function wczytajWystroj(c: Czytnik) {
  const grzbietyKsiazek = c.lista("wystroj.grzbietyKsiazek", (s) => wczytajKolor(c, s));
  if (grzbietyKsiazek.length === 0) throw new Error("Parametr wystroj.grzbietyKsiazek musi mieć co najmniej jeden kolor.");
  const kondygnacja = (k: string) => c.lista(`wystroj.${k}`, (s) => wczytajElementWystroju(c, s));
  return { grzbietyKsiazek, parter: kondygnacja("parter"), poddasze: kondygnacja("poddasze") };
}
