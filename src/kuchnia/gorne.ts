import type { Punkt3 } from "../bryla";
import type { CiagKuchenny, Kuchnia } from "../parametry";
import type { Czytnik } from "../parametry/czytnik";
import type { CzescWnetrza } from "../parter";
import { drzwi, szklo, type Uklad } from "./fronty";

/** Szafka górna w zakresie [m0, m1] wzdłuż ciągu, od `spod` do `gora` (pod listwą wieńczącą), z licem na `lico`. */
export interface SzafkaWCiagu {
  u: Uklad;
  m0: number;
  m1: number;
  spod: number;
  gora: number;
  lico: number;
  D: number;
}

/**
 * Wpis rejestru szafek górnych: czy jest szafka (z listwą wieńczącą) i listwa LED pod nią, parametry tylko tego
 * rodzaju i bryła szafki między listwami.
 */
export interface WpisGornego<D extends object = object> {
  /** `false` dla miejsca bez szafki, np. nad oknem. */
  szafka: boolean;
  /** Listwa LED pod przednią krawędzią; pod okapem świeci jego panel, więc tam jej nie ma. */
  led: boolean;
  wczytaj?: (c: Czytnik, m: string, opis: string) => D;
  zbuduj(s: SzafkaWCiagu): CzescWnetrza[];
}

/** Okładzina nad blatem w przerwie sięga do `okladzinaDo`, np. pod okno. */
const wczytajOkladzine = (c: Czytnik, m: string, opis: string) => ({ okladzinaDo: c.liczba(`${m}.okladzinaDo`, "dodatnia", opis) });
/** Parametry, które mają tylko niektóre rodzaje szafek górnych. */
export type DodatkiGornego = Partial<ReturnType<typeof wczytajOkladzine>>;

/** Szafka z drzwiami: korpus i jedno albo dwa skrzydła z gałkami u dołu. */
const zDrzwiami = ({ u, m0, m1, spod, gora, lico, D }: SzafkaWCiagu) => {
  const s = u.styl.szczelina / 2;
  return [u.pudlo(m0, m1, lico + u.styl.front.grubosc, D, spod, gora, "frontyKuchni"), ...drzwi(u, m0, m1, spod + s, gora - s, lico, spod + 0.07)];
};

export const GORNE = {
  drzwi: { szafka: true, led: true, zbuduj: zDrzwiami },
  /** Korpus otwarty od przodu z dwiema półkami, za szybą ze szprosami. */
  przeszklona: {
    szafka: true,
    led: true,
    zbuduj: ({ u, m0, m1, spod, gora, lico, D }) => {
      const s = u.styl.szczelina / 2;
      const [wn0, wn1] = [lico + u.styl.front.grubosc, D - 0.012];
      const bok = 0.018;
      return [
        u.pudlo(m0, m1, wn1, D, spod, gora, "frontyKuchni"),
        u.pudlo(m0, m0 + bok, wn0, wn1, spod, gora, "frontyKuchni"),
        u.pudlo(m1 - bok, m1, wn0, wn1, spod, gora, "frontyKuchni"),
        u.pudlo(m0 + bok, m1 - bok, wn0, wn1, spod, spod + bok, "frontyKuchni"),
        u.pudlo(m0 + bok, m1 - bok, wn0, wn1, gora - bok, gora, "frontyKuchni"),
        ...[1, 2].map((i) => {
          const y = spod + ((gora - spod) * i) / 3;
          return u.pudlo(m0 + bok, m1 - bok, wn0 + 0.02, wn1, y - 0.009, y + 0.009, "frontyKuchni");
        }),
        ...szklo(u, m0 + s, m1 - s, spod + s, gora - s, lico, spod + 0.07),
      ];
    },
  },
  /** Szafka z drzwiami nad kuchenką i panel okapu pod nią, który świeci zamiast listwy LED. */
  okap: {
    szafka: true,
    led: false,
    zbuduj: (s) => [...zDrzwiami(s), s.u.pudlo(s.m0 + 0.02, s.m1 - 0.02, s.lico + 0.01, s.D - 0.03, s.spod - 0.025, s.spod, "plyta", 0.003)],
  },
  /** Miejsce bez szafki (np. okno), z okładziną nad blatem do `okladzinaDo`. */
  przerwa: { szafka: false, led: false, wczytaj: wczytajOkladzine, zbuduj: () => [] },
} satisfies Record<string, WpisGornego<DodatkiGornego>>;

export type RodzajGornego = keyof typeof GORNE;
export const RODZAJE_GORNYCH = Object.keys(GORNE) as RodzajGornego[];
const wpis = (rodzaj: RodzajGornego): WpisGornego<DodatkiGornego> => GORNE[rodzaj];

/** Parametry tylko rodzaju `rodzaj` z pliku parametrów (np. okładzina w przerwie). */
export const wczytajDodatkiGornego = (rodzaj: RodzajGornego, c: Czytnik, m: string, opis: string): DodatkiGornego => wpis(rodzaj).wczytaj?.(c, m, opis) ?? {};

/**
 * Szafki górne do sufitu z listwą wieńczącą i listwą LED pod spodem oraz okładzina z dębu nad blatem. Listwy jednego
 * ciągu świecą razem jak jedna lampa przed szafkami (`swiatla`).
 */
export function gorne(u: Uklad, k: Kuchnia, g: NonNullable<CiagKuchenny["gorne"]>, D: number, sufit: number, swiatla: Punkt3[]): CzescWnetrza[] {
  const { listwa, okladzina } = u.styl;
  const { spod, glebokosc } = k.gorne;
  const lico = D - glebokosc;
  const gora = sufit - listwa.wysokosc;
  const czesci: CzescWnetrza[] = [];
  const [g0, g1] = [u.naA(g.od), u.naA(g.do)];

  // Okładzina: pod szafkami do ich spodu, w przerwach do `okladzinaDo`, a w reszcie ciągu też do spodu szafek.
  const odcinki: [number, number, number][] = [];
  // Przed szafkami górnymi ciągu jest narożnik pod szafkami sąsiedniego ciągu, którego okładzina zajmuje róg.
  if (u.a0 < g0 - 1e-6) odcinki.push([u.a0 + okladzina, g0, spod]);
  let a = g0;
  for (const m of g.moduly) {
    odcinki.push([a, a + m.szerokosc, m.okladzinaDo ?? spod]);
    a += m.szerokosc;
  }
  if (u.a1 > g1 + 1e-6) odcinki.push([g1, u.a1, spod]);
  for (const [b0, b1, do_] of odcinki) czesci.push(u.pudlo(b0, b1, D - okladzina, D, k.blat.wierzch, do_, "blat"));

  a = g0;
  for (const m of g.moduly) {
    const [m0, m1] = [a, a + m.szerokosc];
    a = m1;
    const w = wpis(m.rodzaj);
    if (!w.szafka) continue;
    czesci.push(u.pudlo(m0, m1, lico - listwa.wysuniecie, D, gora, sufit, "frontyKuchni", 0.003));
    czesci.push(...w.zbuduj({ u, m0, m1, spod, gora, lico, D }));
    if (w.led) czesci.push(u.pudlo(m0 + 0.02, m1 - 0.02, lico + 0.03, lico + 0.05, spod - 0.008, spod, "led"));
  }
  // Światło stoi pośrodku zakresu szafek; tuż przy okładzinie światło żarówki byłoby za jasne.
  swiatla.push(u.punkt((g0 + g1) / 2, lico - 0.25, spod - 0.2));
  return czesci;
}
