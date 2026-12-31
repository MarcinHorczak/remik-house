import { calkowita, STRONY_SWIATA, wczytajProstokat, wczytajPunkt, wczytajSkrzydlo, type Czytnik } from "./czytnik";
import { wczytajKuchnie } from "./kuchnia";

export const RODZAJE_MEBLI = [
  "szafa",
  "szafka",
  "stolik",
  "lozko",
  "sofa",
  "fotel",
  "stol",
  "krzeslo",
  "hoker",
  "piec",
  "prysznic",
  "wanna",
  "wc",
  "umywalka",
  "pralka",
  "kociol",
] as const;
export type RodzajMebla = (typeof RODZAJE_MEBLI)[number];
/** Meble, które mają oparcie, wezgłowie, zbiornik albo (Piec kuchenny) rurę do komina po stronie `tyl`. */
export const MEBLE_Z_TYLEM: readonly RodzajMebla[] = ["lozko", "sofa", "fotel", "krzeslo", "wc", "piec"];

export const OBROBKI_OTWORU = ["oscieznica", "tunel"] as const;
export type ObrobkaOtworu = (typeof OBROBKI_OTWORU)[number];

/** Pomieszczenie z Rzutu jako suma prostokątów od `od` (narożnik północno-zachodni) do `do`, w świetle ścian; `posadzka` inna niż deska, np. płytki. */
function wczytajPomieszczenie(c: Czytnik, s: string) {
  const nazwa = c.napis(`${s}.nazwa`);
  const prostokaty = c.lista(`${s}.prostokaty`, (r) => wczytajProstokat(c, r, ` (${nazwa})`));
  if (prostokaty.length === 0) throw new Error(`Parametr ${s}.prostokaty (${nazwa}) musi mieć co najmniej jeden prostokąt.`);
  return { nazwa, prostokaty, ...(c.jest(`${s}.posadzka`) ? { posadzka: c.jeden(`${s}.posadzka`, ["plytki"] as const, ` (${nazwa})`) } : {}) };
}
export type Pomieszczenie = ReturnType<typeof wczytajPomieszczenie>;

/** Ściana działowa od podłogi do stropu albo skosu: oś od `od` do `do`, pozioma albo pionowa na Rzucie. */
function wczytajScianeDzialowa(c: Czytnik, s: string) {
  const nazwa = c.napis(`${s}.nazwa`);
  const sciana = { nazwa, od: wczytajPunkt(c, `${s}.od`), do: wczytajPunkt(c, `${s}.do`), grubosc: c.liczba(`${s}.grubosc`, "dodatnia", ` (${nazwa})`) };
  const [pozioma, pionowa] = [sciana.od[1] === sciana.do[1], sciana.od[0] === sciana.do[0]];
  if (pozioma === pionowa) {
    throw new Error(`Parametr ${s} (${nazwa}) musi być odcinkiem poziomym albo pionowym na Rzucie o niezerowej długości.`);
  }
  return sciana;
}
export type ScianaDzialowa = ReturnType<typeof wczytajScianeDzialowa>;

/**
 * Drzwi w ścianie działowej `sciana`: `srodek` to u albo v środka drzwi na Rzucie, wzdłuż ściany. Bez `skrzydlo` to samo
 * Przejście. `obrobka` to ościeżnica (domyślnie) albo, tylko w Przejściu, tunel na całą grubość ściany z opaskami.
 */
function wczytajDrzwi(c: Czytnik, s: string, scianyDzialowe: ScianaDzialowa[]) {
  const nazwa = c.napis(`${s}.nazwa`);
  const opis = ` (${nazwa})`;
  const sciana = c.jeden(`${s}.sciana`, scianyDzialowe.map((sd) => sd.nazwa), opis);
  const sd = scianyDzialowe.find((d) => d.nazwa === sciana)!;
  const srodek = c.liczba(`${s}.srodek`, "dodatnia", opis);
  const szerokosc = c.liczba(`${s}.szerokosc`, "dodatnia", opis);
  const wysokosc = c.liczba(`${s}.wysokosc`, "dodatnia", opis);
  const skrzydlo = c.jest(`${s}.skrzydlo`) ? wczytajSkrzydlo(c, `${s}.skrzydlo`, sd.od[1] === sd.do[1] ? "x" : "z", opis) : undefined;
  const obrobka = c.jest(`${s}.obrobka`) ? c.jeden(`${s}.obrobka`, OBROBKI_OTWORU, opis) : undefined;
  if (obrobka === "tunel" && skrzydlo) throw new Error(`Parametr ${s}.obrobka${opis}: tunel ma tylko Przejście, bez \`skrzydlo\`.`);
  return { nazwa, sciana, srodek, szerokosc, wysokosc, ...(skrzydlo ? { skrzydlo } : {}), ...(obrobka ? { obrobka } : {}) };
}
export type DrzwiWewnetrzne = ReturnType<typeof wczytajDrzwi>;

/**
 * Uproszczony mebel w prostokącie od `od` do `do` na Rzucie; `wysokosc` zmienia domyślną wysokość mebla danego rodzaju,
 * a `rura` to średnica rury dymowej Pieca kuchennego (`piec`), która z płyty idzie w górę i kolanem do komina.
 */
function wczytajMebel(c: Czytnik, s: string) {
  const nazwa = c.napis(`${s}.nazwa`);
  const opis = ` (${nazwa})`;
  const rodzaj = c.jeden(`${s}.rodzaj`, RODZAJE_MEBLI, opis);
  const prostokat = wczytajProstokat(c, s, opis);
  return {
    nazwa,
    rodzaj,
    ...prostokat,
    ...(MEBLE_Z_TYLEM.includes(rodzaj) || c.jest(`${s}.tyl`) ? { tyl: c.jeden(`${s}.tyl`, STRONY_SWIATA, opis) } : {}),
    ...(c.jest(`${s}.wysokosc`) ? { wysokosc: c.liczba(`${s}.wysokosc`, "dodatnia", opis) } : {}),
    ...(rodzaj === "piec" ? { rura: c.liczba(`${s}.rura`, "dodatnia", opis) } : {}),
  };
}
export type Mebel = ReturnType<typeof wczytajMebel>;

/** Pomieszczenia, ściany działowe, drzwi w nich i meble kondygnacji `k` (parter albo poddasze). */
function wczytajWnetrze(c: Czytnik, k: string) {
  const pomieszczenia = c.lista(`${k}.pomieszczenia`, (s) => wczytajPomieszczenie(c, s));
  const scianyDzialowe = c.lista(`${k}.scianyDzialowe`, (s) => wczytajScianeDzialowa(c, s));
  const drzwi = c.lista(`${k}.drzwi`, (s) => wczytajDrzwi(c, s, scianyDzialowe));
  const meble = c.lista(`${k}.meble`, (s) => wczytajMebel(c, s));
  return { pomieszczenia, scianyDzialowe, drzwi, meble };
}

/**
 * Parter: ±0,00 `nadTerenem` nad wyrównanym terenem pod domem i tarasami, wnętrza z Rzutu parteru, schody dwubiegowe
 * zabiegowe na poddasze w prostokącie `schody` z `stopnieWBiegu` stopniami w każdym biegu, kuchnia i podest ze stopniami
 * `przedWejsciem` przed otworem `otwor` na wysokości ±0,00.
 */
export function wczytajParter(c: Czytnik) {
  const stopnieWBiegu = calkowita("parter.schody.stopnieWBiegu", c.liczba("parter.schody.stopnieWBiegu"));
  const { pomieszczenia, scianyDzialowe, drzwi, meble } = wczytajWnetrze(c, "parter");
  return {
    wysokoscWSwietle: c.liczba("parter.wysokoscWSwietle"),
    nadTerenem: c.liczba("parter.nadTerenem", "nieujemna"),
    przedWejsciem: {
      otwor: c.jeden("parter.przedWejsciem.otwor", c.lista("otwory", (s) => c.napis(`${s}.nazwa`))),
      szerokosc: c.liczba("parter.przedWejsciem.szerokosc"),
      glebokosc: c.liczba("parter.przedWejsciem.glebokosc"),
    },
    pomieszczenia,
    scianyDzialowe,
    drzwi,
    schody: { od: wczytajPunkt(c, "parter.schody.od"), do: wczytajPunkt(c, "parter.schody.do"), stopnieWBiegu },
    meble,
    kuchnia: wczytajKuchnie(c),
  };
}
export type SchodyParteru = ReturnType<typeof wczytajParter>["schody"];

/**
 * Poddasze na wierzchu stropu: wnętrza z Rzutu poddasza (ściany działowe aż pod skosy), `barierka` przy otworze schodów
 * nad biegiem wschodnim i skosy z obiciem z desek grubości `obicie`, odsłoniętymi krokwiami (rozstaw najwyżej
 * `krokwie.maksRozstaw`) i jętkami, których spód jest `jetki.nadPodloga` m nad podłogą poddasza.
 */
export function wczytajPoddasze(c: Czytnik) {
  return {
    ...wczytajWnetrze(c, "poddasze"),
    barierka: { wysokosc: c.liczba("poddasze.barierka.wysokosc"), grubosc: c.liczba("poddasze.barierka.grubosc") },
    skosy: {
      obicie: c.liczba("poddasze.skosy.obicie"),
      krokwie: { przekroj: c.liczba("poddasze.skosy.krokwie.przekroj"), maksRozstaw: c.liczba("poddasze.skosy.krokwie.maksRozstaw") },
      jetki: { przekroj: c.liczba("poddasze.skosy.jetki.przekroj"), nadPodloga: c.liczba("poddasze.skosy.jetki.nadPodloga") },
    },
  };
}
