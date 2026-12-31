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
  /** Część otworu, przez którą przechodzi się w Spacerze; bez niej otwór jest zamknięty. */
  przejscie?: Przejscie;
}

/** Strona świata jak na Rzucie (północ u góry). */
export type StronaSwiata = "polnoc" | "poludnie" | "wschod" | "zachod";
const STRONY_SWIATA: readonly StronaSwiata[] = ["polnoc", "poludnie", "wschod", "zachod"];

/** Otwarte skrzydło drzwi: `zawias` to koniec otworu przy zawiasach, `otwieraDo` to strona ściany, w którą skrzydło się otwiera. */
export interface Skrzydlo {
  zawias: StronaSwiata;
  otwieraDo: StronaSwiata;
}

/**
 * Przejście przez otwór w ścianie zewnętrznej: `srodek` i `szerokosc` liczy się jak w otworze. Ze `skrzydlo` przejście
 * zamyka otwarte skrzydło, a bez niego to przesunięta tafla (np. drzwi przesuwne).
 */
export interface Przejscie {
  srodek: number;
  szerokosc: number;
  skrzydlo?: Skrzydlo;
}

/** Punkt na Rzucie: [u, v] w metrach, u od lica zewnętrznego ściany zachodniej na wschód, v od lica ściany północnej na południe. */
export type PunktRzutuParteru = [u: number, v: number];

/** Pomieszczenie z Rzutu jako suma prostokątów od `od` (narożnik północno-zachodni) do `do`, w świetle ścian. */
export interface Pomieszczenie {
  nazwa: string;
  prostokaty: { od: PunktRzutuParteru; do: PunktRzutuParteru }[];
  /** Posadzka inna niż deska podłogi, np. płytki w łazience. */
  posadzka?: "plytki";
}

/** Ściana działowa od ±0,00 do stropu: oś od `od` do `do`, pozioma albo pionowa na Rzucie. */
export interface ScianaDzialowa {
  nazwa: string;
  od: PunktRzutuParteru;
  do: PunktRzutuParteru;
  grubosc: number;
}

/**
 * Drzwi w ścianie działowej `sciana`: `srodek` to u albo v środka drzwi na Rzucie, wzdłuż ściany. Bez `skrzydlo` to samo
 * Przejście. `obrobka` to ościeżnica (domyślnie) albo, tylko w Przejściu, tunel na całą grubość ściany z opaskami.
 */
export interface DrzwiWewnetrzne {
  nazwa: string;
  sciana: string;
  srodek: number;
  szerokosc: number;
  wysokosc: number;
  skrzydlo?: Skrzydlo;
  obrobka?: ObrobkaOtworu;
}

export const OBROBKI_OTWORU = ["oscieznica", "tunel"] as const;
export type ObrobkaOtworu = (typeof OBROBKI_OTWORU)[number];

/**
 * Schody dwubiegowe zabiegowe na poddasze w prostokącie od `od` do `do` na Rzucie: bieg wschodni zaczyna się od północy
 * i prowadzi na południe, cztery stopnie zabiegowe zawracają przy ścianie południowej, a bieg zachodni prowadzi
 * na północ, na strop. Każdy bieg ma `stopnieWBiegu` stopni.
 */
export interface SchodyParteru {
  od: PunktRzutuParteru;
  do: PunktRzutuParteru;
  stopnieWBiegu: number;
}

export type RodzajMebla =
  | "szafa"
  | "szafka"
  | "stolik"
  | "lozko"
  | "sofa"
  | "fotel"
  | "stol"
  | "krzeslo"
  | "hoker"
  | "piec"
  | "prysznic"
  | "wanna"
  | "wc"
  | "umywalka"
  | "pralka"
  | "kociol";
const RODZAJE_MEBLI: readonly RodzajMebla[] = [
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
];
/** Meble, które mają oparcie, wezgłowie, zbiornik albo (Piec kuchenny) rurę do komina po stronie `tyl`. */
export const MEBLE_Z_TYLEM: readonly RodzajMebla[] = ["lozko", "sofa", "fotel", "krzeslo", "wc", "piec"];

/** Uproszczony mebel w prostokącie od `od` do `do` na Rzucie; `wysokosc` zmienia domyślną wysokość mebla danego rodzaju. */
export interface Mebel {
  nazwa: string;
  rodzaj: RodzajMebla;
  od: PunktRzutuParteru;
  do: PunktRzutuParteru;
  tyl?: StronaSwiata;
  wysokosc?: number;
  /** Średnica rury dymowej Pieca kuchennego (`piec`), która z płyty idzie w górę i kolanem do komina. */
  rura?: number;
}

/** Przeznaczenie Modułu pod blatem; `slepy` to narożnik zasłonięty sąsiednim Ciągiem kuchennym, bez frontu. */
export type RodzajModulu = "szuflady" | "drzwi" | "cargo" | "zmywarka" | "zlew" | "kuchenkaGazowa" | "slepy";
const RODZAJE_MODULOW: readonly RodzajModulu[] = ["szuflady", "drzwi", "cargo", "zmywarka", "zlew", "kuchenkaGazowa", "slepy"];
/** Przeznaczenie szafki górnej; `przerwa` to miejsce bez szafki (np. okno), z okładziną nad blatem do `okladzinaDo`. */
export type RodzajGornego = "drzwi" | "przeszklona" | "okap" | "przerwa";
const RODZAJE_GORNYCH: readonly RodzajGornego[] = ["drzwi", "przeszklona", "okap", "przerwa"];

export interface Modul {
  rodzaj: RodzajModulu;
  szerokosc: number;
}
export interface ModulGorny {
  rodzaj: RodzajGornego;
  szerokosc: number;
  okladzinaDo?: number;
}

/**
 * Ciąg kuchenny: blat w prostokącie od `od` do `do` na Rzucie, z frontami od strony `przod`. Moduły stoją kolejno
 * od zachodu (fronty od północy albo południa) albo od północy (fronty od wschodu albo zachodu), a ich szerokości
 * sumują się do długości ciągu. Szafki górne wiszą przy tylnej krawędzi w zakresie od `gorne.od` do `gorne.do`
 * (u albo v na Rzucie, wzdłuż ciągu), który może wychodzić poza blat, np. w narożnik.
 */
export interface CiagKuchenny {
  nazwa: string;
  od: PunktRzutuParteru;
  do: PunktRzutuParteru;
  przod: StronaSwiata;
  moduly: Modul[];
  gorne?: { od: number; do: number; moduly: ModulGorny[] };
}

/** Słupek do sufitu (np. z lodówką do zabudowy) z frontami podzielonymi na wysokościach `podzialy` nad podłogą. */
export interface Slupek {
  nazwa: string;
  od: PunktRzutuParteru;
  do: PunktRzutuParteru;
  przod: StronaSwiata;
  podzialy: number[];
}

/**
 * Kuchnia z Ciągów kuchennych i słupków. Pod korpusami jest cokół wysokości `cokol`, korpus ma głębokość
 * `glebokoscKorpusu` od przodu blatu (reszta blatu to nawis), a szafki górne wiszą od `gorne.spod` do sufitu.
 * W prostokącie `posadzka` na Rzucie podłoga ma jasne płytki zamiast deski.
 */
export interface Kuchnia {
  posadzka: { od: PunktRzutuParteru; do: PunktRzutuParteru };
  cokol: number;
  blat: { wierzch: number; grubosc: number };
  glebokoscKorpusu: number;
  gorne: { spod: number; glebokosc: number };
  ciagi: CiagKuchenny[];
  slupki: Slupek[];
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

/** Faktura materiału: `rabek`, `deska`, `deskaTarasowa`, `cegla` i `plytki` mają powtarzalny wzór co `rozstaw` m. */
export type Faktura = "gladka" | "polysk" | "tynk" | "rabek" | "deska" | "deskaTarasowa" | "drewno" | "cegla" | "szklo" | "kruszywo" | "tkanina" | "plytki";
const FAKTURY: readonly Faktura[] = ["gladka", "polysk", "tynk", "rabek", "deska", "deskaTarasowa", "drewno", "cegla", "szklo", "kruszywo", "tkanina", "plytki"];
const FAKTURY_Z_ROZSTAWEM: readonly Faktura[] = ["rabek", "deska", "deskaTarasowa", "cegla", "plytki"];

/** Wygląd materiału. `kolor` w zapisie #rrggbb. `rozstaw` to odstęp rąbków, szerokość deski, wysokość warstwy cegły albo bok płytki. */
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
  | "dojazd"
  | "podloga"
  | "meble"
  | "tapicerka"
  | "ceramika"
  | "obicieSkosow"
  | "krokwie"
  | "posciel"
  | "akcenty"
  | "fronty"
  | "blat"
  | "frontyKuchni"
  | "zlew"
  | "plyta"
  | "led"
  | "posadzkaKuchni"
  | "plytki"
  | "dywan"
  | "abazur"
  | "lustro"
  | "recznik"
  | "zeliwo"
  | "stal";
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
];

/**
 * Element Wystroju z punktami jak na Rzucie. Regały, dywany, wieszaki z ubraniami, stojaki z polanami, pufy, koce, obrazy, lustra, ręczniki i lampy powstają w kodzie
 * (`od`–`do` to prostokąt w rzucie, `nad` to spód nad podłogą kondygnacji), a `model` to gotowy model CC0
 * z public/wystroj (ADR 0002) postawiony środkiem podstawy w `miejsce`, przeskalowany proporcjonalnie do `wysokosc`
 * i obrócony o `obrot` stopni w lewo (patrząc z góry). Lampy i modele ze `swiatlo` świecą po zmroku.
 */
export type ElementWystrojuParametrow =
  | { nazwa: string; rodzaj: "regal"; od: PunktRzutuParteru; do: PunktRzutuParteru; tyl: StronaSwiata; wysokosc: number; polki: number }
  | { nazwa: string; rodzaj: "dywan"; od: PunktRzutuParteru; do: PunktRzutuParteru }
  | { nazwa: string; rodzaj: "wieszak" | "polana"; od: PunktRzutuParteru; do: PunktRzutuParteru; wysokosc: number }
  | { nazwa: string; rodzaj: "koc" | "lustro" | "recznik" | "pufa" | "obraz"; od: PunktRzutuParteru; do: PunktRzutuParteru; nad: number; wysokosc: number }
  | { nazwa: string; rodzaj: "lampaStojaca"; miejsce: PunktRzutuParteru; wysokosc: number }
  | { nazwa: string; rodzaj: "lampkaNocna"; miejsce: PunktRzutuParteru; nad: number }
  | {
      nazwa: string;
      rodzaj: "model";
      model: string;
      miejsce: PunktRzutuParteru;
      nad: number;
      wysokosc: number;
      obrot: number;
      swiatlo: boolean;
    };
export type RodzajWystroju = ElementWystrojuParametrow["rodzaj"];
const RODZAJE_WYSTROJU: readonly RodzajWystroju[] = ["regal", "dywan", "wieszak", "polana", "koc", "pufa", "obraz", "lustro", "recznik", "lampaStojaca", "lampkaNocna", "model"];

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
  /**
   * `nadTerenem`: ±0,00 parteru nad wyrównanym terenem pod domem i tarasami. Wnętrza z Rzutu parteru: ściany działowe,
   * drzwi w nich, schody i meble. `przedWejsciem` to podest ze stopniami przed otworem `otwor` na wysokości ±0,00.
   */
  parter: {
    wysokoscWSwietle: number;
    nadTerenem: number;
    przedWejsciem: { otwor: string; szerokosc: number; glebokosc: number };
    pomieszczenia: Pomieszczenie[];
    scianyDzialowe: ScianaDzialowa[];
    drzwi: DrzwiWewnetrzne[];
    schody: SchodyParteru;
    meble: Mebel[];
    kuchnia: Kuchnia;
  };
  /**
   * Wnętrza z Rzutu poddasza, na wierzchu stropu: ściany działowe aż pod skosy, drzwi w nich i meble (punkty jak na Rzucie
   * parteru). `barierka` stoi przy otworze schodów nad biegiem wschodnim, a ścianka między biegami sięga jej wierzchu.
   * Skosy mają obicie z desek grubości `skosy.obicie` pod połaciami i odsłonięte krokwie (rozstaw najwyżej
   * `skosy.krokwie.maksRozstaw`) z jętkami, których spód jest `skosy.jetki.nadPodloga` m nad podłogą poddasza.
   */
  poddasze: {
    pomieszczenia: Pomieszczenie[];
    scianyDzialowe: ScianaDzialowa[];
    drzwi: DrzwiWewnetrzne[];
    meble: Mebel[];
    barierka: { wysokosc: number; grubosc: number };
    skosy: { obicie: number; krokwie: { przekroj: number; maksRozstaw: number }; jetki: { przekroj: number; nadPodloga: number } };
  };
  strop: { grubosc: number };
  scianaKolankowa: { wysokosc: number };
  dach: { kat: number; grubosc: number };
  /** Wysięg okapu w poziomie, mierzony od lica ściany. */
  okap: { wzdluzScian: number; przySzczytach: number; gruboscPodbitki: number };
  otwory: Otwor[];
  oknaDachowe: OknoDachowe[];
  /** Komin przy Piecu kuchennym: środek `srodek` m od narożnika zachodniego i `odScianyPolnocnej` m od lica ściany północnej. */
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
   * Widok startowy: narożnik wschodni Działki. `miejsce` i `cel` są w PL-1992 (EPSG:2180) jak `posadowienie`.
   * Oko jest `nadTerenem` m nad terenem (z wyrównaniem pod domem i tarasami), a patrzy na `cel`
   * (bez niego na środek obrysu domu) `celNadZerem` m nad ±0,00 parteru. Stąd zaczyna się też Spacer.
   */
  widokStartowy: WidokStartowyParametrow;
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
  /** Wystrój parteru i poddasza; grzbiety książek w regałach mają kolory z `grzbietyKsiazek` (#rrggbb). */
  wystroj: { grzbietyKsiazek: string[]; parter: ElementWystrojuParametrow[]; poddasze: ElementWystrojuParametrow[] };
}

/** Widok startowy tak, jak zapisuje go autor w pliku parametrów. */
export interface WidokStartowyParametrow {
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
    parter: wczytajParter(c),
    poddasze: wczytajPoddasze(c),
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
        ...(c.wartosc(`${s}.przejscie`) === undefined ? {} : { przejscie: wczytajPrzejscie(c, `${s}.przejscie`, opis) }),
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
    widokStartowy: wczytajWidokStartowy(c),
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
    wystroj: wczytajWystroj(c),
  };
}

function wczytajWystroj(c: Czytnik): Parametry["wystroj"] {
  const grzbietyKsiazek = c.lista("wystroj.grzbietyKsiazek", (s) => wczytajKolor(c, s));
  if (grzbietyKsiazek.length === 0) throw new Error("Parametr wystroj.grzbietyKsiazek musi mieć co najmniej jeden kolor.");
  const kondygnacja = (k: string) =>
    c.lista(`wystroj.${k}`, (s): ElementWystrojuParametrow => {
      const nazwa = c.napis(`${s}.nazwa`);
      const opis = ` (${nazwa})`;
      const rodzaj = c.jeden(`${s}.rodzaj`, RODZAJE_WYSTROJU, opis);
      const prostokat = () => {
        const [od, d] = [wczytajPunkt(c, `${s}.od`), wczytajPunkt(c, `${s}.do`)];
        if (od[0] >= d[0] || od[1] >= d[1]) throw new Error(`Parametr ${s}${opis} musi mieć \`od\` na północny zachód od \`do\`.`);
        return { od, do: d };
      };
      const liczba = (pole: string, sprawdzenie: Sprawdzenie = "dodatnia") => c.liczba(`${s}.${pole}`, sprawdzenie, opis);
      const nad = () => liczba("nad", "nieujemna");
      switch (rodzaj) {
        case "regal": {
          const polki = liczba("polki");
          if (!Number.isInteger(polki)) throw new Error(`Parametr ${s}.polki${opis} musi być liczbą całkowitą, a jest: ${polki}`);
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
          return { nazwa, rodzaj, ...prostokat(), nad: c.wartosc(`${s}.nad`) === undefined ? 0 : nad(), wysokosc: liczba("wysokosc") };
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
            nad: c.wartosc(`${s}.nad`) === undefined ? 0 : nad(),
            wysokosc: liczba("wysokosc"),
            obrot: c.wartosc(`${s}.obrot`) === undefined ? 0 : c.liczba(`${s}.obrot`, "nieujemna", opis),
            swiatlo: wczytajPrzelacznik(c, `${s}.swiatlo`, opis),
          };
      }
    });
  return { grzbietyKsiazek, parter: kondygnacja("parter"), poddasze: kondygnacja("poddasze") };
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

/** Skrzydło drzwi w ścianie biegnącej wzdłuż `wzdluz`: zawias na jednym z końców, otwiera się w poprzek ściany. */
function wczytajSkrzydlo(c: Czytnik, sciezka: string, wzdluz: "x" | "z", opis = ""): Skrzydlo {
  const [wzdluzSciany, wPoprzek]: StronaSwiata[][] =
    wzdluz === "x" ? [["zachod", "wschod"], ["polnoc", "poludnie"]] : [["polnoc", "poludnie"], ["zachod", "wschod"]];
  return {
    zawias: c.jeden(`${sciezka}.zawias`, wzdluzSciany!, opis),
    otwieraDo: c.jeden(`${sciezka}.otwieraDo`, wPoprzek!, opis),
  };
}

function wczytajPrzejscie(c: Czytnik, s: string, opis: string): Przejscie {
  const sciana = c.jeden(`${s.slice(0, s.lastIndexOf("."))}.sciana`, SCIANY);
  const wzdluz = sciana === "polnocna" || sciana === "poludniowa" ? "x" : "z";
  const przejscie: Przejscie = { srodek: c.liczba(`${s}.srodek`, "dodatnia", opis), szerokosc: c.liczba(`${s}.szerokosc`, "dodatnia", opis) };
  if (c.wartosc(`${s}.skrzydlo`) !== undefined) przejscie.skrzydlo = wczytajSkrzydlo(c, `${s}.skrzydlo`, wzdluz, opis);
  return przejscie;
}

/** Ściany działowe, drzwi w nich i meble kondygnacji `k` (parter albo poddasze). */
function wczytajWnetrze(c: Czytnik, k: string): Pick<Parametry["parter"], "pomieszczenia" | "scianyDzialowe" | "drzwi" | "meble"> {
  const pomieszczenia = c.lista(`${k}.pomieszczenia`, (s): Pomieszczenie => {
    const nazwa = c.napis(`${s}.nazwa`);
    const prostokaty = c.lista(`${s}.prostokaty`, (r) => {
      const prostokat = { od: wczytajPunkt(c, `${r}.od`), do: wczytajPunkt(c, `${r}.do`) };
      if (prostokat.od[0] >= prostokat.do[0] || prostokat.od[1] >= prostokat.do[1]) {
        throw new Error(`Parametr ${r} (${nazwa}) musi mieć \`od\` na północny zachód od \`do\`.`);
      }
      return prostokat;
    });
    if (prostokaty.length === 0) throw new Error(`Parametr ${s}.prostokaty (${nazwa}) musi mieć co najmniej jeden prostokąt.`);
    if (c.wartosc(`${s}.posadzka`) === undefined) return { nazwa, prostokaty };
    return { nazwa, prostokaty, posadzka: c.jeden(`${s}.posadzka`, ["plytki"] as const, ` (${nazwa})`) };
  });
  const scianyDzialowe = c.lista(`${k}.scianyDzialowe`, (s): ScianaDzialowa => {
    const nazwa = c.napis(`${s}.nazwa`);
    const sciana = { nazwa, od: wczytajPunkt(c, `${s}.od`), do: wczytajPunkt(c, `${s}.do`), grubosc: c.liczba(`${s}.grubosc`, "dodatnia", ` (${nazwa})`) };
    const [pozioma, pionowa] = [sciana.od[1] === sciana.do[1], sciana.od[0] === sciana.do[0]];
    if (pozioma === pionowa) {
      throw new Error(`Parametr ${s} (${nazwa}) musi być odcinkiem poziomym albo pionowym na Rzucie o niezerowej długości.`);
    }
    return sciana;
  });
  const drzwi = c.lista(`${k}.drzwi`, (s): DrzwiWewnetrzne => {
    const nazwa = c.napis(`${s}.nazwa`);
    const opis = ` (${nazwa})`;
    const sciana = c.jeden(`${s}.sciana`, scianyDzialowe.map((sd) => sd.nazwa), opis);
    const sd = scianyDzialowe.find((d) => d.nazwa === sciana)!;
    const d: DrzwiWewnetrzne = {
      nazwa,
      sciana,
      srodek: c.liczba(`${s}.srodek`, "dodatnia", opis),
      szerokosc: c.liczba(`${s}.szerokosc`, "dodatnia", opis),
      wysokosc: c.liczba(`${s}.wysokosc`, "dodatnia", opis),
    };
    if (c.wartosc(`${s}.skrzydlo`) !== undefined) {
      d.skrzydlo = wczytajSkrzydlo(c, `${s}.skrzydlo`, sd.od[1] === sd.do[1] ? "x" : "z", opis);
    }
    if (c.wartosc(`${s}.obrobka`) !== undefined) {
      d.obrobka = c.jeden(`${s}.obrobka`, OBROBKI_OTWORU, opis);
      if (d.obrobka === "tunel" && d.skrzydlo) throw new Error(`Parametr ${s}.obrobka${opis}: tunel ma tylko Przejście, bez \`skrzydlo\`.`);
    }
    return d;
  });
  const meble = c.lista(`${k}.meble`, (s): Mebel => {
    const nazwa = c.napis(`${s}.nazwa`);
    const opis = ` (${nazwa})`;
    const rodzaj = c.jeden(`${s}.rodzaj`, RODZAJE_MEBLI, opis);
    const mebel: Mebel = { nazwa, rodzaj, od: wczytajPunkt(c, `${s}.od`), do: wczytajPunkt(c, `${s}.do`) };
    if (mebel.od[0] >= mebel.do[0] || mebel.od[1] >= mebel.do[1]) {
      throw new Error(`Parametr ${s}${opis} musi mieć \`od\` na północny zachód od \`do\`.`);
    }
    if (MEBLE_Z_TYLEM.includes(rodzaj) || c.wartosc(`${s}.tyl`) !== undefined) mebel.tyl = c.jeden(`${s}.tyl`, STRONY_SWIATA, opis);
    if (c.wartosc(`${s}.wysokosc`) !== undefined) mebel.wysokosc = c.liczba(`${s}.wysokosc`, "dodatnia", opis);
    if (rodzaj === "piec") mebel.rura = c.liczba(`${s}.rura`, "dodatnia", opis);
    return mebel;
  });
  return { pomieszczenia, scianyDzialowe, drzwi, meble };
}

function wczytajParter(c: Czytnik): Parametry["parter"] {
  const schodyStopnie = c.liczba("parter.schody.stopnieWBiegu");
  if (!Number.isInteger(schodyStopnie)) {
    throw new Error(`Parametr parter.schody.stopnieWBiegu musi być liczbą całkowitą, a jest: ${schodyStopnie}`);
  }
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
    schody: { od: wczytajPunkt(c, "parter.schody.od"), do: wczytajPunkt(c, "parter.schody.do"), stopnieWBiegu: schodyStopnie },
    meble,
    kuchnia: wczytajKuchnie(c),
  };
}

function wczytajKuchnie(c: Czytnik): Kuchnia {
  const k = "parter.kuchnia";
  /** Sprawdza, że szerokości sumują się do długości `dlugosc`. */
  const sumaSzerokosci = (s: string, szerokosci: number[], dlugosc: number, opis: string) => {
    const suma = szerokosci.reduce((a, b) => a + b, 0);
    if (Math.abs(suma - dlugosc) > 1e-3) {
      throw new Error(`Szerokości w parametrze ${s}${opis} sumują się do ${suma.toFixed(3)} m, a powinny do ${dlugosc.toFixed(3)} m.`);
    }
  };
  const prostokat = (s: string, opis: string) => {
    const r = { od: wczytajPunkt(c, `${s}.od`), do: wczytajPunkt(c, `${s}.do`) };
    if (r.od[0] >= r.do[0] || r.od[1] >= r.do[1]) throw new Error(`Parametr ${s}${opis} musi mieć \`od\` na północny zachód od \`do\`.`);
    return r;
  };
  const ciagi = c.lista(`${k}.ciagi`, (s): CiagKuchenny => {
    const nazwa = c.napis(`${s}.nazwa`);
    const opis = ` (${nazwa})`;
    const r = prostokat(s, opis);
    const przod = c.jeden(`${s}.przod`, STRONY_SWIATA, opis);
    const os = przod === "polnoc" || przod === "poludnie" ? 0 : 1;
    const moduly = c.lista(`${s}.moduly`, (m): Modul => ({
      rodzaj: c.jeden(`${m}.rodzaj`, RODZAJE_MODULOW, opis),
      szerokosc: c.liczba(`${m}.szerokosc`, "dodatnia", opis),
    }));
    sumaSzerokosci(`${s}.moduly`, moduly.map((m) => m.szerokosc), r.do[os] - r.od[os], opis);
    const ciag: CiagKuchenny = { nazwa, ...r, przod, moduly };
    if (c.wartosc(`${s}.gorne`) !== undefined) {
      const [od, d] = [c.liczba(`${s}.gorne.od`, "dodatnia", opis), c.liczba(`${s}.gorne.do`, "dodatnia", opis)];
      const gorne = c.lista(`${s}.gorne.moduly`, (m): ModulGorny => {
        const rodzaj = c.jeden(`${m}.rodzaj`, RODZAJE_GORNYCH, opis);
        const modul: ModulGorny = { rodzaj, szerokosc: c.liczba(`${m}.szerokosc`, "dodatnia", opis) };
        if (rodzaj === "przerwa") modul.okladzinaDo = c.liczba(`${m}.okladzinaDo`, "dodatnia", opis);
        return modul;
      });
      sumaSzerokosci(`${s}.gorne`, gorne.map((m) => m.szerokosc), d - od, opis);
      ciag.gorne = { od, do: d, moduly: gorne };
    }
    return ciag;
  });
  const slupki = c.lista(`${k}.slupki`, (s): Slupek => {
    const nazwa = c.napis(`${s}.nazwa`);
    const opis = ` (${nazwa})`;
    return {
      nazwa,
      ...prostokat(s, opis),
      przod: c.jeden(`${s}.przod`, STRONY_SWIATA, opis),
      podzialy: c.lista(`${s}.podzialy`, (p) => c.liczba(p, "dodatnia", opis)),
    };
  });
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
    posadzka: prostokat(`${k}.posadzka`, ""),
    cokol,
    blat: { wierzch, grubosc: c.liczba(`${k}.blat.grubosc`) },
    glebokoscKorpusu: c.liczba(`${k}.glebokoscKorpusu`),
    gorne: { spod: c.liczba(`${k}.gorne.spod`), glebokosc: c.liczba(`${k}.gorne.glebokosc`) },
    ciagi,
    slupki,
  };
}

function wczytajPoddasze(c: Czytnik): Parametry["poddasze"] {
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

function wczytajWidokStartowy(c: Czytnik): WidokStartowyParametrow {
  const widok: WidokStartowyParametrow = {
    miejsce: wczytajPunkt(c, "widokStartowy.miejsce"),
    nadTerenem: c.liczba("widokStartowy.nadTerenem", "nieujemna"),
    celNadZerem: c.liczba("widokStartowy.celNadZerem", "nieujemna"),
  };
  if (c.wartosc("widokStartowy.cel") !== undefined) widok.cel = wczytajPunkt(c, "widokStartowy.cel");
  return widok;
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

/** Opcjonalna wartość true/false; bez niej false. */
function wczytajPrzelacznik(c: Czytnik, sciezka: string, opis: string): boolean {
  const wartosc = c.wartosc(sciezka);
  if (wartosc === undefined) return false;
  if (typeof wartosc !== "boolean") throw new Error(`Parametr ${sciezka}${opis} musi być true albo false, a jest: ${JSON.stringify(wartosc)}`);
  return wartosc;
}

function wczytajKolor(c: Czytnik, sciezka: string): string {
  const kolor = c.napis(sciezka);
  if (!/^#[0-9a-f]{6}$/i.test(kolor)) {
    throw new Error(`Parametr ${sciezka} musi być kolorem w zapisie #rrggbb, a jest: ${JSON.stringify(kolor)}`);
  }
  return kolor;
}
