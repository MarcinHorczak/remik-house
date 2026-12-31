import { wczytajSkrzydlo, type Czytnik } from "./czytnik";

/** Ściana domu według stron świata z Rzutu (północ u góry Rzutu). */
export const SCIANY = ["polnocna", "poludniowa", "wschodnia", "zachodnia"] as const;
export type Sciana = (typeof SCIANY)[number];

/** Okno ma parapet i szybę, drzwi mają pełne skrzydło, przeszklenie to drzwi albo okno do podłogi ze szkła. */
const RODZAJE_OTWOROW = ["okno", "drzwi", "przeszklenie"] as const;
export type RodzajOtworu = (typeof RODZAJE_OTWOROW)[number];

/** Połać dachu według strony świata, w którą jest zwrócona. */
export const STRONY_DACHU = ["polnocna", "poludniowa"] as const;
export type StronaDachu = (typeof STRONY_DACHU)[number];

/**
 * Przejście przez otwór w ścianie zewnętrznej: `srodek` i `szerokosc` liczy się jak w otworze. Ze `skrzydlo` przejście
 * zamyka otwarte skrzydło, a bez niego to przesunięta tafla (np. drzwi przesuwne).
 */
function wczytajPrzejscie(c: Czytnik, s: string, opis: string) {
  const sciana = c.jeden(`${s.slice(0, s.lastIndexOf("."))}.sciana`, SCIANY);
  const wzdluz = sciana === "polnocna" || sciana === "poludniowa" ? "x" : "z";
  const srodek = c.liczba(`${s}.srodek`, "dodatnia", opis);
  const szerokosc = c.liczba(`${s}.szerokosc`, "dodatnia", opis);
  return { srodek, szerokosc, ...(c.jest(`${s}.skrzydlo`) ? { skrzydlo: wczytajSkrzydlo(c, `${s}.skrzydlo`, wzdluz, opis) } : {}) };
}
export type Przejscie = ReturnType<typeof wczytajPrzejscie>;

/**
 * Otwór w ścianie. `srodek` to odległość środka otworu od narożnika na licu zewnętrznym:
 * w ścianach północnej i południowej od narożnika zachodniego, w szczytach od narożnika północnego.
 * `parapet` to spód otworu nad ±0,00. `przejscie` to część otworu, przez którą przechodzi się w Spacerze;
 * bez niej otwór jest zamknięty.
 */
function wczytajOtwor(c: Czytnik, s: string) {
  const nazwa = c.napis(`${s}.nazwa`);
  const opis = ` (${nazwa})`;
  return {
    nazwa,
    rodzaj: c.jeden(`${s}.rodzaj`, RODZAJE_OTWOROW, opis),
    sciana: c.jeden(`${s}.sciana`, SCIANY, opis),
    srodek: c.liczba(`${s}.srodek`, "dodatnia", opis),
    szerokosc: c.liczba(`${s}.szerokosc`, "dodatnia", opis),
    parapet: c.liczba(`${s}.parapet`, "nieujemna", opis),
    wysokosc: c.liczba(`${s}.wysokosc`, "dodatnia", opis),
    ...(c.jest(`${s}.przejscie`) ? { przejscie: wczytajPrzejscie(c, `${s}.przejscie`, opis) } : {}),
  };
}
export type Otwor = ReturnType<typeof wczytajOtwor>;

/**
 * Okno dachowe. `srodek` to odległość środka okna od narożnika zachodniego,
 * `odSciany` to odległość środka okna w poziomie od lica ściany pod okapem.
 * `dlugosc` mierzy się wzdłuż spadku połaci.
 */
function wczytajOknoDachowe(c: Czytnik, s: string) {
  const nazwa = c.napis(`${s}.nazwa`);
  const opis = ` (${nazwa})`;
  return {
    nazwa,
    polac: c.jeden(`${s}.polac`, STRONY_DACHU, opis),
    srodek: c.liczba(`${s}.srodek`, "dodatnia", opis),
    odSciany: c.liczba(`${s}.odSciany`, "dodatnia", opis),
    szerokosc: c.liczba(`${s}.szerokosc`, "dodatnia", opis),
    dlugosc: c.liczba(`${s}.dlugosc`, "dodatnia", opis),
  };
}
export type OknoDachowe = ReturnType<typeof wczytajOknoDachowe>;

/** Kąt nachylenia połaci w stopniach, mniejszy niż 90°. */
export function wczytajKatDachu(c: Czytnik): number {
  const kat = c.liczba("dach.kat");
  if (kat >= 90) {
    throw new Error(`Parametr dach.kat musi być mniejszy niż 90°, a jest: ${kat}`);
  }
  return kat;
}

export const wczytajOtwory = (c: Czytnik) => c.lista("otwory", (s) => wczytajOtwor(c, s));

export const wczytajOknaDachowe = (c: Czytnik) => c.lista("oknaDachowe", (s) => wczytajOknoDachowe(c, s));

/** Komin przy Piecu kuchennym: środek `srodek` m od narożnika zachodniego i `odScianyPolnocnej` m od lica ściany północnej. */
export const wczytajKomin = (c: Czytnik) => ({
  srodek: c.liczba("komin.srodek"),
  odScianyPolnocnej: c.liczba("komin.odScianyPolnocnej"),
  szerokosc: c.liczba("komin.szerokosc"),
  glebokosc: c.liczba("komin.glebokosc"),
  nadKalenice: c.liczba("komin.nadKalenice", "nieujemna"),
});

/** Rynny wzdłuż obu okapów i rury spustowe przy ścianach podłużnych; `srodek` rury liczy się od narożnika zachodniego. */
export const wczytajRynny = (c: Czytnik) => ({
  srednica: c.liczba("rynny.srednica"),
  srednicaRury: c.liczba("rynny.srednicaRury"),
  rurySpustowe: c.lista("rynny.rurySpustowe", (s) => ({
    sciana: c.jeden(`${s}.sciana`, STRONY_DACHU),
    srodek: c.liczba(`${s}.srodek`),
  })),
});

/**
 * Pionowa deska na licu zewnętrznym: fragment ściany południowej od `poludniowa.od` do `poludniowa.do` m
 * od narożnika zachodniego (od ±0,00 do wierzchu ściany) i trójkąty szczytów: zachodniego od `szczytZachodniOd` m
 * nad ±0,00, a wschodniego od wierzchu dachu tarasu przy ścianie.
 */
export const wczytajOkladzine = (c: Czytnik) => ({
  grubosc: c.liczba("okladzina.grubosc"),
  poludniowa: { od: c.liczba("okladzina.poludniowa.od"), do: c.liczba("okladzina.poludniowa.do") },
  szczytZachodniOd: c.liczba("okladzina.szczytZachodniOd"),
});
