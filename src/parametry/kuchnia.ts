import { STRONY_SWIATA, wczytajProstokat, type Czytnik } from "./czytnik";

/** Przeznaczenie Modułu pod blatem; `slepy` to narożnik zasłonięty sąsiednim Ciągiem kuchennym, bez frontu. */
export const RODZAJE_MODULOW = ["szuflady", "drzwi", "cargo", "zmywarka", "zlew", "kuchenkaGazowa", "slepy"] as const;
export type RodzajModulu = (typeof RODZAJE_MODULOW)[number];
/** Przeznaczenie szafki górnej; `przerwa` to miejsce bez szafki (np. okno), z okładziną nad blatem do `okladzinaDo`. */
export const RODZAJE_GORNYCH = ["drzwi", "przeszklona", "okap", "przerwa"] as const;
export type RodzajGornego = (typeof RODZAJE_GORNYCH)[number];

/** Sprawdza, że szerokości w parametrze `s` sumują się do długości `dlugosc`. */
function sumaSzerokosci(s: string, szerokosci: number[], dlugosc: number, opis: string) {
  const suma = szerokosci.reduce((a, b) => a + b, 0);
  if (Math.abs(suma - dlugosc) > 1e-3) {
    throw new Error(`Szerokości w parametrze ${s}${opis} sumują się do ${suma.toFixed(3)} m, a powinny do ${dlugosc.toFixed(3)} m.`);
  }
}

function wczytajModul(c: Czytnik, m: string, opis: string) {
  return { rodzaj: c.jeden(`${m}.rodzaj`, RODZAJE_MODULOW, opis), szerokosc: c.liczba(`${m}.szerokosc`, "dodatnia", opis) };
}
export type Modul = ReturnType<typeof wczytajModul>;

function wczytajModulGorny(c: Czytnik, m: string, opis: string) {
  const rodzaj = c.jeden(`${m}.rodzaj`, RODZAJE_GORNYCH, opis);
  return {
    rodzaj,
    szerokosc: c.liczba(`${m}.szerokosc`, "dodatnia", opis),
    ...(rodzaj === "przerwa" ? { okladzinaDo: c.liczba(`${m}.okladzinaDo`, "dodatnia", opis) } : {}),
  };
}
export type ModulGorny = ReturnType<typeof wczytajModulGorny>;

/**
 * Ciąg kuchenny: blat w prostokącie od `od` do `do` na Rzucie, z frontami od strony `przod`. Moduły stoją kolejno
 * od zachodu (fronty od północy albo południa) albo od północy (fronty od wschodu albo zachodu), a ich szerokości
 * sumują się do długości ciągu. Szafki górne wiszą przy tylnej krawędzi w zakresie od `gorne.od` do `gorne.do`
 * (u albo v na Rzucie, wzdłuż ciągu), który może wychodzić poza blat, np. w narożnik.
 */
function wczytajCiag(c: Czytnik, s: string) {
  const nazwa = c.napis(`${s}.nazwa`);
  const opis = ` (${nazwa})`;
  const r = wczytajProstokat(c, s, opis);
  const przod = c.jeden(`${s}.przod`, STRONY_SWIATA, opis);
  const os = przod === "polnoc" || przod === "poludnie" ? 0 : 1;
  const moduly = c.lista(`${s}.moduly`, (m) => wczytajModul(c, m, opis));
  sumaSzerokosci(`${s}.moduly`, moduly.map((m) => m.szerokosc), r.do[os] - r.od[os], opis);
  const gorne = (() => {
    if (!c.jest(`${s}.gorne`)) return undefined;
    const [od, d] = [c.liczba(`${s}.gorne.od`, "dodatnia", opis), c.liczba(`${s}.gorne.do`, "dodatnia", opis)];
    const modulyGorne = c.lista(`${s}.gorne.moduly`, (m) => wczytajModulGorny(c, m, opis));
    sumaSzerokosci(`${s}.gorne`, modulyGorne.map((m) => m.szerokosc), d - od, opis);
    return { od, do: d, moduly: modulyGorne };
  })();
  return { nazwa, ...r, przod, moduly, ...(gorne ? { gorne } : {}) };
}
export type CiagKuchenny = ReturnType<typeof wczytajCiag>;

/** Słupek do sufitu (np. z lodówką do zabudowy) z frontami podzielonymi na wysokościach `podzialy` nad podłogą. */
function wczytajSlupek(c: Czytnik, s: string) {
  const nazwa = c.napis(`${s}.nazwa`);
  const opis = ` (${nazwa})`;
  return {
    nazwa,
    ...wczytajProstokat(c, s, opis),
    przod: c.jeden(`${s}.przod`, STRONY_SWIATA, opis),
    podzialy: c.lista(`${s}.podzialy`, (p) => c.liczba(p, "dodatnia", opis)),
  };
}
export type Slupek = ReturnType<typeof wczytajSlupek>;

/**
 * Kuchnia z Ciągów kuchennych i słupków. Pod korpusami jest cokół wysokości `cokol`, korpus ma głębokość
 * `glebokoscKorpusu` od przodu blatu (reszta blatu to nawis), a szafki górne wiszą od `gorne.spod` do sufitu.
 * W prostokącie `posadzka` na Rzucie podłoga ma jasne płytki zamiast deski.
 */
export function wczytajKuchnie(c: Czytnik) {
  const k = "parter.kuchnia";
  const ciagi = c.lista(`${k}.ciagi`, (s) => wczytajCiag(c, s));
  const slupki = c.lista(`${k}.slupki`, (s) => wczytajSlupek(c, s));
  const cokol = c.liczba(`${k}.cokol`);
  const wierzch = c.liczba(`${k}.blat.wierzch`);
  for (const [i, s] of slupki.entries()) {
    if (!s.podzialy.every((p, j) => p > (j === 0 ? cokol : s.podzialy[j - 1]!))) {
      throw new Error(`Parametr ${k}.slupki[${i}].podzialy (${s.nazwa}) musi rosnąć od wysokości cokołu.`);
    }
  }
  for (const [i, ciag] of ciagi.entries()) {
    if (ciag.gorne?.moduly.some((m) => m.okladzinaDo !== undefined && m.okladzinaDo <= wierzch)) {
      throw new Error(`Parametr okladzinaDo w ${k}.ciagi[${i}].gorne (${ciag.nazwa}) musi być nad wierzchem blatu.`);
    }
  }
  return {
    posadzka: wczytajProstokat(c, `${k}.posadzka`),
    cokol,
    blat: { wierzch, grubosc: c.liczba(`${k}.blat.grubosc`) },
    glebokoscKorpusu: c.liczba(`${k}.glebokoscKorpusu`),
    gorne: { spod: c.liczba(`${k}.gorne.spod`), glebokosc: c.liczba(`${k}.gorne.glebokosc`) },
    ciagi,
    slupki,
  };
}
export type Kuchnia = ReturnType<typeof wczytajKuchnie>;
