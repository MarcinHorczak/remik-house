/** Ściana domu według stron świata z Rzutu (północ u góry Rzutu). */
export type Sciana = "polnocna" | "poludniowa" | "wschodnia" | "zachodnia";
export const SCIANY: readonly Sciana[] = ["polnocna", "poludniowa", "wschodnia", "zachodnia"];

/** Okno ma parapet i szybę, drzwi mają pełne skrzydło, przeszklenie to drzwi albo okno do podłogi ze szkła. */
export type RodzajOtworu = "okno" | "drzwi" | "przeszklenie";
const RODZAJE: readonly RodzajOtworu[] = ["okno", "drzwi", "przeszklenie"];

/**
 * Otwór w ścianie. `srodek` to odległość środka otworu od narożnika na licu zewnętrznym:
 * w ścianach północnej i południowej od narożnika zachodniego, w szczytach od narożnika północnego.
 * `parapet` to spód otworu nad ±0,00.
 */
export interface Otwor {
  nazwa: string;
  rodzaj: RodzajOtworu;
  sciana: Sciana;
  srodek: number;
  szerokosc: number;
  parapet: number;
  wysokosc: number;
}

/** Połać dachu według strony świata, w którą jest zwrócona. */
export type StronaDachu = "polnocna" | "poludniowa";
const STRONY_DACHU: readonly StronaDachu[] = ["polnocna", "poludniowa"];

/**
 * Okno dachowe. `srodek` to odległość środka okna od narożnika zachodniego,
 * `odSciany` to odległość środka okna w poziomie od lica ściany pod okapem.
 * `dlugosc` mierzy się wzdłuż spadku połaci.
 */
export interface OknoDachowe {
  nazwa: string;
  polac: StronaDachu;
  srodek: number;
  odSciany: number;
  szerokosc: number;
  dlugosc: number;
}

/** Schody przy krawędzi podestu: `srodek` liczy się jak `srodek` otworu w ścianie równoległej do tej krawędzi. */
export interface Schody {
  srodek: number;
  szerokosc: number;
}

/**
 * Tarasy z Rzutu parteru. Oba to podest z desek `wysokoscPodestu` m nad terenem.
 * Taras wschodni przylega do szczytu wschodniego i kończy się na linii ściany południowej.
 * Taras południowy biegnie wzdłuż ściany południowej od `odNaroznikaZachodniego` do wschodniej krawędzi tarasu wschodniego.
 */
export interface Tarasy {
  wysokoscPodestu: number;
  /** Stopnie schodków są równe i nie wyższe niż `maksWysokosc`. */
  stopnie: { maksWysokosc: number; glebokosc: number };
  poludniowy: { odNaroznikaZachodniego: number; glebokosc: number; schody: Schody };
  wschodni: {
    /** Od lica szczytu na wschód. */
    szerokosc: number;
    /** Wzdłuż szczytu. */
    dlugosc: number;
    schody: Schody;
    /** Dach jednospadowy opadający od szczytu na wschód; `wysokoscPrzyScianie` to spód dachu przy licu szczytu nad ±0,00. */
    /** `grubosc` to cały dach: `gruboscBlachy` na wierzchu i drewniane deskowanie pod nią. */
    dach: { wysokoscPrzyScianie: number; kat: number; wysieg: number; grubosc: number; gruboscBlachy: number };
    /** Krokwie pod deskowaniem rozstawione równo, nie rzadziej niż co `maksRozstaw`. */
    krokwie: { przekroj: number; maksRozstaw: number };
    /** Słupy wzdłuż wschodniej krawędzi tarasu; `zastrzal` to wysięg zastrzału w poziomie i w pionie. */
    slupy: { liczba: number; przekroj: number; zastrzal: number };
  };
}

/** Faktura materiału: `rabek`, `deska`, `deskaTarasowa` i `cegla` mają powtarzalny wzór co `rozstaw` m. */
export type Faktura = "gladka" | "tynk" | "rabek" | "deska" | "deskaTarasowa" | "drewno" | "cegla" | "szklo" | "kruszywo";
const FAKTURY: readonly Faktura[] = ["gladka", "tynk", "rabek", "deska", "deskaTarasowa", "drewno", "cegla", "szklo", "kruszywo"];
const FAKTURY_Z_ROZSTAWEM: readonly Faktura[] = ["rabek", "deska", "deskaTarasowa", "cegla"];

/** Wygląd materiału. `kolor` w zapisie #rrggbb. `rozstaw` to odstęp rąbków, szerokość deski albo wysokość warstwy cegły. */
export interface Material {
  kolor: string;
  faktura: Faktura;
  rozstaw?: number;
}

/** Elementy Modelu, z których każdy ma swój materiał. */
export type ElementDomu =
  | "sciany"
  | "okladzina"
  | "dach"
  | "rynny"
  | "stolarka"
  | "szyby"
  | "podbitka"
  | "wiazar"
  | "komin"
  | "podesty"
  | "slupy"
  | "dachTarasu"
  | "cokol"
  | "dojazd";
export const ELEMENTY_DOMU: readonly ElementDomu[] = [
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
];

/** Parametry Modelu, wczytywane z model/parametry.json (ADR 0001). Wymiary w metrach, kąty w stopniach. */
export interface Parametry {
  /**
   * Dom na Działce: środek obrysu domu w układzie PL-1992 (EPSG:2180), `wschod` i `polnoc` w metrach,
   * oraz `obrot`, czyli azymut kalenicy od szczytu zachodniego do wschodniego (90° to kalenica wschód–zachód jak na Rzucie).
   * Teren pod domem i tarasami jest wyrównany z `wyrownanie.margines` m zapasu, a dalej łagodnie przechodzi
   * w teren z NMT na szerokości `wyrownanie.skarpa` m. Drzew nie ma w obrysie domu i tarasów ani bliżej niż
   * `buforDrzew` m od niego.
   */
  posadowienie: {
    wschod: number;
    polnoc: number;
    obrot: number;
    wyrownanie: { margines: number; skarpa: number };
    buforDrzew: number;
  };
  obrys: { dlugosc: number; szerokosc: number };
  sciany: { grubosc: number };
  /** `nadTerenem`: ±0,00 parteru nad wyrównanym terenem pod domem i tarasami. */
  parter: { wysokoscWSwietle: number; nadTerenem: number };
  strop: { grubosc: number };
  scianaKolankowa: { wysokosc: number };
  dach: { kat: number; grubosc: number };
  /** Wysięg okapu w poziomie, mierzony od lica ściany. */
  okap: { wzdluzScian: number; przySzczytach: number; gruboscPodbitki: number };
  otwory: Otwor[];
  oknaDachowe: OknoDachowe[];
  /** Komin nad kominkiem: środek `srodek` m od narożnika zachodniego i `odScianyPolnocnej` m od lica ściany północnej. */
  komin: { srodek: number; odScianyPolnocnej: number; szerokosc: number; glebokosc: number; nadKalenice: number };
  /** Ozdobny wiązar w szczytach: przekrój kwadratowej belki i odległość jętki pod spodem kalenicy. */
  wiazar: { belka: number; jetkaPodKalenica: number };
  tarasy: Tarasy;
  /**
   * Planowany Dojazd z kruszywa: pas szerokości `szerokosc` m wzdłuż łamanej `przebieg`, której punkty są
   * w PL-1992 (EPSG:2180) jak `posadowienie`. Przebieg zaczyna się na ul. Długiej, biegnie klinem Działki
   * od północnego wschodu i kończy się przed wejściem do domu. W wierzchołkach łamanej droga skręca łukiem
   * o promieniu `promienLuku` m (mniejszym, gdy odcinek jest za krótki).
   */
  dojazd: { szerokosc: number; przebieg: [wschod: number, polnoc: number][]; promienLuku: number };
  /**
   * Pas na Działce bez drzew wzdłuż jej granicy z lasem: `granica` to łamana w PL-1992 (EPSG:2180) jak `posadowienie`,
   * a `szerokosc` to szerokość pasu w metrach, liczona od granicy w głąb Działki.
   */
  drzewaPrzyLesie: { granica: [wschod: number, polnoc: number][]; szerokosc: number };
  /** Sąsiednie budynki do `scianyOdDzialki` m od granicy Działki mają ściany w kolorze `sciany`; dachy wszystkich mają kolor z ortofotomapy. */
  budynkiWKolorze: { scianyOdDzialki: number; sciany: string };
  /**
   * Punkty widokowe w kolejności listy na ekranie; pierwszy to miejsce zdjęcia Działki i Widok startowy.
   * `miejsce` i `cel` są w PL-1992 (EPSG:2180) jak `posadowienie`. Oko jest `nadTerenem` m nad terenem
   * (z wyrównaniem pod domem i tarasami), a patrzy na `cel` (bez niego na środek obrysu domu) `celNadZerem` m nad ±0,00 parteru.
   */
  punktyWidokowe: PunktWidokowyParametrow[];
  /** Dzień (`miesiac` 1–12, `dzien` miesiąca) i godzina (`minuty` po północy, czas urzędowy w Polsce), na które ustawione są na start suwaki Słońca. */
  slonce: { miesiac: number; dzien: number; minuty: number };
  /** Rynny wzdłuż obu okapów i rury spustowe przy ścianach podłużnych; `srodek` rury liczy się od narożnika zachodniego. */
  rynny: { srednica: number; srednicaRury: number; rurySpustowe: { sciana: StronaDachu; srodek: number }[] };
  /**
   * Pionowa deska na licu zewnętrznym: fragment ściany południowej od `poludniowa.od` do `poludniowa.do` m
   * od narożnika zachodniego (od ±0,00 do wierzchu ściany) i trójkąty szczytów: zachodniego od `szczytZachodniOd` m
   * nad ±0,00, a wschodniego od wierzchu dachu tarasu przy ścianie.
   */
  okladzina: { grubosc: number; poludniowa: { od: number; do: number }; szczytZachodniOd: number };
  /** Materiał każdego elementu, po rozwiązaniu nazw z `wyglad.elementy` na `wyglad.materialy`. */
  wyglad: Record<ElementDomu, Material>;
}

/** Punkt widokowy tak, jak zapisuje go autor w pliku parametrów. */
export interface PunktWidokowyParametrow {
  nazwa: string;
  miejsce: [wschod: number, polnoc: number];
  nadTerenem: number;
  cel?: [wschod: number, polnoc: number];
  celNadZerem: number;
}

type Sprawdzenie = "dodatnia" | "nieujemna";

/** Odczytuje wartości po ścieżce i rzuca błąd z nazwą parametru, gdy są nieprawidłowe. */
class Czytnik {
  constructor(private readonly dane: unknown) {}

  wartosc(sciezka: string): unknown {
    return sciezka
      .split(/\.|\[(\d+)\]/)
      .filter((klucz) => klucz)
      .reduce<unknown>((obiekt, klucz) => (obiekt as Record<string, unknown> | undefined)?.[klucz], this.dane);
  }

  liczba(sciezka: string, sprawdzenie: Sprawdzenie = "dodatnia", opis = ""): number {
    const wartosc = this.wartosc(sciezka);
    const ok =
      typeof wartosc === "number" &&
      Number.isFinite(wartosc) &&
      (sprawdzenie === "dodatnia" ? wartosc > 0 : wartosc >= 0);
    if (!ok) {
      const jaka = sprawdzenie === "dodatnia" ? "dodatnią liczbą" : "liczbą nie mniejszą niż 0";
      throw new Error(`Parametr ${sciezka}${opis} musi być ${jaka}, a jest: ${JSON.stringify(wartosc)}`);
    }
    return wartosc;
  }

  napis(sciezka: string): string {
    const wartosc = this.wartosc(sciezka);
    if (typeof wartosc !== "string" || wartosc.trim() === "") {
      throw new Error(`Parametr ${sciezka} musi być niepustym tekstem, a jest: ${JSON.stringify(wartosc)}`);
    }
    return wartosc;
  }

  jeden<T extends string>(sciezka: string, dozwolone: readonly T[], opis = ""): T {
    const wartosc = this.wartosc(sciezka);
    if (!dozwolone.includes(wartosc as T)) {
      throw new Error(
        `Parametr ${sciezka}${opis} musi być jednym z: ${dozwolone.join(", ")}, a jest: ${JSON.stringify(wartosc)}`,
      );
    }
    return wartosc as T;
  }

  lista<T>(sciezka: string, element: (sciezkaElementu: string) => T): T[] {
    const wartosc = this.wartosc(sciezka);
    if (!Array.isArray(wartosc)) {
      throw new Error(`Parametr ${sciezka} musi być listą, a jest: ${JSON.stringify(wartosc)}`);
    }
    return wartosc.map((_, i) => element(`${sciezka}[${i}]`));
  }
}

/**
 * Sprawdza dane z pliku parametrów i zwraca je jako Parametry.
 * Rzuca błąd z nazwą parametru, gdy wartości brakuje albo jest nieprawidłowa.
 */
export function wczytajParametry(dane: unknown): Parametry {
  const c = new Czytnik(dane);

  const kat = c.liczba("dach.kat");
  if (kat >= 90) {
    throw new Error(`Parametr dach.kat musi być mniejszy niż 90°, a jest: ${kat}`);
  }

  const obrot = c.liczba("posadowienie.obrot", "nieujemna");
  if (obrot >= 360) {
    throw new Error(`Parametr posadowienie.obrot musi być mniejszy niż 360°, a jest: ${obrot}`);
  }

  return {
    posadowienie: {
      wschod: c.liczba("posadowienie.wschod"),
      polnoc: c.liczba("posadowienie.polnoc"),
      obrot,
      wyrownanie: {
        margines: c.liczba("posadowienie.wyrownanie.margines", "nieujemna"),
        skarpa: c.liczba("posadowienie.wyrownanie.skarpa"),
      },
      buforDrzew: c.liczba("posadowienie.buforDrzew", "nieujemna"),
    },
    obrys: { dlugosc: c.liczba("obrys.dlugosc"), szerokosc: c.liczba("obrys.szerokosc") },
    sciany: { grubosc: c.liczba("sciany.grubosc") },
    parter: { wysokoscWSwietle: c.liczba("parter.wysokoscWSwietle"), nadTerenem: c.liczba("parter.nadTerenem", "nieujemna") },
    strop: { grubosc: c.liczba("strop.grubosc") },
    scianaKolankowa: { wysokosc: c.liczba("scianaKolankowa.wysokosc") },
    dach: { kat, grubosc: c.liczba("dach.grubosc") },
    okap: {
      wzdluzScian: c.liczba("okap.wzdluzScian", "nieujemna"),
      przySzczytach: c.liczba("okap.przySzczytach", "nieujemna"),
      gruboscPodbitki: c.liczba("okap.gruboscPodbitki"),
    },
    otwory: c.lista("otwory", (s) => {
      const nazwa = c.napis(`${s}.nazwa`);
      const opis = ` (${nazwa})`;
      return {
        nazwa,
        rodzaj: c.jeden(`${s}.rodzaj`, RODZAJE, opis),
        sciana: c.jeden(`${s}.sciana`, SCIANY, opis),
        srodek: c.liczba(`${s}.srodek`, "dodatnia", opis),
        szerokosc: c.liczba(`${s}.szerokosc`, "dodatnia", opis),
        parapet: c.liczba(`${s}.parapet`, "nieujemna", opis),
        wysokosc: c.liczba(`${s}.wysokosc`, "dodatnia", opis),
      };
    }),
    oknaDachowe: c.lista("oknaDachowe", (s) => {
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
    }),
    komin: {
      srodek: c.liczba("komin.srodek"),
      odScianyPolnocnej: c.liczba("komin.odScianyPolnocnej"),
      szerokosc: c.liczba("komin.szerokosc"),
      glebokosc: c.liczba("komin.glebokosc"),
      nadKalenice: c.liczba("komin.nadKalenice", "nieujemna"),
    },
    wiazar: { belka: c.liczba("wiazar.belka"), jetkaPodKalenica: c.liczba("wiazar.jetkaPodKalenica") },
    tarasy: wczytajTarasy(c),
    dojazd: wczytajDojazd(c),
    drzewaPrzyLesie: wczytajDrzewaPrzyLesie(c),
    budynkiWKolorze: {
      scianyOdDzialki: c.liczba("budynkiWKolorze.scianyOdDzialki", "nieujemna"),
      sciany: wczytajKolor(c, "budynkiWKolorze.sciany"),
    },
    punktyWidokowe: wczytajPunktyWidokowe(c),
    slonce: wczytajSlonce(c),
    rynny: {
      srednica: c.liczba("rynny.srednica"),
      srednicaRury: c.liczba("rynny.srednicaRury"),
      rurySpustowe: c.lista("rynny.rurySpustowe", (s) => ({
        sciana: c.jeden(`${s}.sciana`, STRONY_DACHU),
        srodek: c.liczba(`${s}.srodek`),
      })),
    },
    okladzina: {
      grubosc: c.liczba("okladzina.grubosc"),
      poludniowa: { od: c.liczba("okladzina.poludniowa.od"), do: c.liczba("okladzina.poludniowa.do") },
      szczytZachodniOd: c.liczba("okladzina.szczytZachodniOd"),
    },
    wyglad: wczytajWyglad(c),
  };
}

/** Para współrzędnych [wschód, północ]. */
function wczytajPunkt(c: Czytnik, sciezka: string): [number, number] {
  const punkt = c.wartosc(sciezka);
  if (!Array.isArray(punkt) || punkt.length !== 2) {
    throw new Error(`Parametr ${sciezka} musi być parą współrzędnych [wschód, północ], a jest: ${JSON.stringify(punkt)}`);
  }
  return [c.liczba(`${sciezka}[0]`), c.liczba(`${sciezka}[1]`)];
}

/** Łamana z par współrzędnych [wschód, północ], z co najmniej dwoma punktami. */
function wczytajLamana(c: Czytnik, sciezka: string): [number, number][] {
  const lamana = c.lista(sciezka, (s) => wczytajPunkt(c, s));
  if (lamana.length < 2) {
    throw new Error(`Parametr ${sciezka} musi mieć co najmniej 2 punkty, a ma: ${lamana.length}`);
  }
  return lamana;
}

function wczytajPunktyWidokowe(c: Czytnik): PunktWidokowyParametrow[] {
  const punkty = c.lista("punktyWidokowe", (s) => {
    const nazwa = c.napis(`${s}.nazwa`);
    const opis = ` (${nazwa})`;
    const punkt: PunktWidokowyParametrow = {
      nazwa,
      miejsce: wczytajPunkt(c, `${s}.miejsce`),
      nadTerenem: c.liczba(`${s}.nadTerenem`, "nieujemna", opis),
      celNadZerem: c.liczba(`${s}.celNadZerem`, "nieujemna", opis),
    };
    if (c.wartosc(`${s}.cel`) !== undefined) punkt.cel = wczytajPunkt(c, `${s}.cel`);
    return punkt;
  });
  if (punkty.length === 0) {
    throw new Error("Parametr punktyWidokowe musi mieć co najmniej jeden Punkt widokowy (miejsce zdjęcia Działki)");
  }
  return punkty;
}

/** Dzień w zapisie "MM-DD" (w roku nieprzestępnym) i godzina w zapisie "GG:MM". */
function wczytajSlonce(c: Czytnik): Parametry["slonce"] {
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

function wczytajDrzewaPrzyLesie(c: Czytnik): Parametry["drzewaPrzyLesie"] {
  return {
    granica: wczytajLamana(c, "drzewaPrzyLesie.granica"),
    szerokosc: c.liczba("drzewaPrzyLesie.szerokosc", "nieujemna"),
  };
}

function wczytajDojazd(c: Czytnik): Parametry["dojazd"] {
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

function wczytajWyglad(c: Czytnik): Record<ElementDomu, Material> {
  const material = (nazwa: string): Material => {
    const s = `wyglad.materialy.${nazwa}`;
    const kolor = wczytajKolor(c, `${s}.kolor`);
    const faktura = c.jeden(`${s}.faktura`, FAKTURY);
    return FAKTURY_Z_ROZSTAWEM.includes(faktura)
      ? { kolor, faktura, rozstaw: c.liczba(`${s}.rozstaw`) }
      : { kolor, faktura };
  };
  const materialy = c.wartosc("wyglad.materialy");
  if (typeof materialy !== "object" || materialy === null) {
    throw new Error(`Parametr wyglad.materialy musi być obiektem z materiałami, a jest: ${JSON.stringify(materialy)}`);
  }
  // Każdy materiał sprawdzany od razu, także jeszcze nieużywany, żeby błąd wyszedł tam, gdzie powstał.
  const sprawdzone = new Map(Object.keys(materialy).map((nazwa) => [nazwa, material(nazwa)]));
  const nazwy = [...sprawdzone.keys()];
  return Object.fromEntries(
    ELEMENTY_DOMU.map((element) => [element, sprawdzone.get(c.jeden(`wyglad.elementy.${element}`, nazwy))!]),
  ) as Record<ElementDomu, Material>;
}

function wczytajTarasy(c: Czytnik): Tarasy {
  const schody = (s: string): Schody => ({ srodek: c.liczba(`${s}.srodek`), szerokosc: c.liczba(`${s}.szerokosc`) });
  const katDachu = c.liczba("tarasy.wschodni.dach.kat", "nieujemna");
  if (katDachu >= 90) {
    throw new Error(`Parametr tarasy.wschodni.dach.kat musi być mniejszy niż 90°, a jest: ${katDachu}`);
  }
  const liczbaSlupow = c.liczba("tarasy.wschodni.slupy.liczba");
  if (!Number.isInteger(liczbaSlupow) || liczbaSlupow < 2) {
    throw new Error(`Parametr tarasy.wschodni.slupy.liczba musi być liczbą całkowitą nie mniejszą niż 2, a jest: ${liczbaSlupow}`);
  }
  return {
    wysokoscPodestu: c.liczba("tarasy.wysokoscPodestu"),
    stopnie: { maksWysokosc: c.liczba("tarasy.stopnie.maksWysokosc"), glebokosc: c.liczba("tarasy.stopnie.glebokosc") },
    poludniowy: {
      odNaroznikaZachodniego: c.liczba("tarasy.poludniowy.odNaroznikaZachodniego", "nieujemna"),
      glebokosc: c.liczba("tarasy.poludniowy.glebokosc"),
      schody: schody("tarasy.poludniowy.schody"),
    },
    wschodni: {
      szerokosc: c.liczba("tarasy.wschodni.szerokosc"),
      dlugosc: c.liczba("tarasy.wschodni.dlugosc"),
      schody: schody("tarasy.wschodni.schody"),
      dach: {
        wysokoscPrzyScianie: c.liczba("tarasy.wschodni.dach.wysokoscPrzyScianie"),
        kat: katDachu,
        wysieg: c.liczba("tarasy.wschodni.dach.wysieg", "nieujemna"),
        grubosc: c.liczba("tarasy.wschodni.dach.grubosc"),
        gruboscBlachy: c.liczba("tarasy.wschodni.dach.gruboscBlachy"),
      },
      krokwie: {
        przekroj: c.liczba("tarasy.wschodni.krokwie.przekroj"),
        maksRozstaw: c.liczba("tarasy.wschodni.krokwie.maksRozstaw"),
      },
      slupy: {
        liczba: liczbaSlupow,
        przekroj: c.liczba("tarasy.wschodni.slupy.przekroj"),
        zastrzal: c.liczba("tarasy.wschodni.slupy.zastrzal"),
      },
    },
  };
}

function wczytajKolor(c: Czytnik, sciezka: string): string {
  const kolor = c.napis(sciezka);
  if (!/^#[0-9a-f]{6}$/i.test(kolor)) {
    throw new Error(`Parametr ${sciezka} musi być kolorem w zapisie #rrggbb, a jest: ${JSON.stringify(kolor)}`);
  }
  return kolor;
}
