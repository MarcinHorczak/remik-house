import { wczytajKolor, type Czytnik } from "./czytnik";

/** Faktura materiału: `rabek`, `deska`, `deskaTarasowa`, `cegla` i `plytki` mają powtarzalny wzór co `rozstaw` m. */
const FAKTURY = ["gladka", "polysk", "tynk", "rabek", "deska", "deskaTarasowa", "drewno", "cegla", "szklo", "kruszywo", "tkanina", "plytki"] as const;
export type Faktura = (typeof FAKTURY)[number];
const FAKTURY_Z_ROZSTAWEM: readonly Faktura[] = ["rabek", "deska", "deskaTarasowa", "cegla", "plytki"];

/** Elementy Modelu, z których każdy ma swój materiał. */
export const ELEMENTY_DOMU = [
  "sciany",
  "okladzina",
  "dach",
  "rynny",
  "stolarka",
  "szyby",
  "podbitka",
  "wiazar",
  "komin",
  "podesty",
  "slupy",
  "dachTarasu",
  "cokol",
  "dojazd",
  "podloga",
  "meble",
  "tapicerka",
  "ceramika",
  "obicieSkosow",
  "krokwie",
  "posciel",
  "akcenty",
  "fronty",
  "blat",
  "frontyKuchni",
  "zlew",
  "plyta",
  "led",
  "posadzkaKuchni",
  "plytki",
  "dywan",
  "abazur",
  "lustro",
  "recznik",
  "zeliwo",
  "stal",
] as const;
export type ElementDomu = (typeof ELEMENTY_DOMU)[number];

/** Wygląd materiału. `kolor` w zapisie #rrggbb. `rozstaw` to odstęp rąbków, szerokość deski, wysokość warstwy cegły albo bok płytki. */
function wczytajMaterial(c: Czytnik, nazwa: string) {
  const s = `wyglad.materialy.${nazwa}`;
  const kolor = wczytajKolor(c, `${s}.kolor`);
  const faktura = c.jeden(`${s}.faktura`, FAKTURY);
  return { kolor, faktura, ...(FAKTURY_Z_ROZSTAWEM.includes(faktura) ? { rozstaw: c.liczba(`${s}.rozstaw`) } : {}) };
}
export type Material = ReturnType<typeof wczytajMaterial>;

/** Materiał każdego elementu, po rozwiązaniu nazw z `wyglad.elementy` na `wyglad.materialy`. */
export function wczytajWyglad(c: Czytnik): Record<ElementDomu, Material> {
  const materialy = c.wartosc("wyglad.materialy");
  if (typeof materialy !== "object" || materialy === null) {
    throw new Error(`Parametr wyglad.materialy musi być obiektem z materiałami, a jest: ${JSON.stringify(materialy)}`);
  }
  // Każdy materiał sprawdzany od razu, także jeszcze nieużywany, żeby błąd wyszedł tam, gdzie powstał.
  const sprawdzone = new Map(Object.keys(materialy).map((nazwa) => [nazwa, wczytajMaterial(c, nazwa)]));
  const nazwy = [...sprawdzone.keys()];
  return Object.fromEntries(
    ELEMENTY_DOMU.map((element) => [element, sprawdzone.get(c.jeden(`wyglad.elementy.${element}`, nazwy))!]),
  ) as Record<ElementDomu, Material>;
}
