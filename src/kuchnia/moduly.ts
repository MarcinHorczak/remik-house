import type { Punkt3, Rura } from "../bryla";
import type { CzescWnetrza } from "../parter";
import { drzwi, front, szuflady, type Uklad } from "./fronty";
import { kuchenkaGazowa as bryla } from "./kuchenkaGazowa";

/** Komora zlewu: wymiary w rzucie, głębokość i grubość ścianek; bateria za komorą. */
const ZLEW = { szerokosc: 0.5, glebokosc: 0.42, odPrzodu: 0.08, dno: 0.2, scianka: 0.012 };

/**
 * Moduł w Ciągu kuchennym: zakres [m0, m1] wzdłuż ciągu w jego układzie `u`, fronty od `y0` do `y1` z licem na `lico`,
 * korpus od cokołu wysokości `cokol`, głęboki na `G`, i blat głęboki na `D` z wierzchem `wierzch` i grubością `grubosc`.
 */
export interface ModulWCiagu {
  u: Uklad;
  cokol: number;
  m0: number;
  m1: number;
  y0: number;
  y1: number;
  lico: number;
  G: number;
  D: number;
  wierzch: number;
  grubosc: number;
}

/** Moduł zbudowany w ciągu: części, otwór w blacie (zlew, kuchenka) i rury (bateria zlewu). */
interface ZbudowanyModul {
  czesci: CzescWnetrza[];
  otwor?: [number, number];
  rury?: Rura[];
}

/**
 * Wpis rejestru Modułów pod blatem: bryła Modułu w ciągu. Materiały są wspólne dla kuchni (`wyglad.elementy`);
 * wymiary frontów pochodzą ze stylu frontów w układzie ciągu.
 */
export interface WpisModulu {
  zbuduj(m: ModulWCiagu): ZbudowanyModul;
}

/** Korpus Modułu od cokołu do `gora` (domyślnie pod blatem). */
const korpus = ({ u, cokol, m0, m1, lico, G, wierzch, grubosc }: ModulWCiagu, gora = wierzch - grubosc): CzescWnetrza =>
  u.pudlo(m0, m1, lico + u.styl.front.grubosc, G, cokol, gora, "frontyKuchni");

/** Korpus z jednym frontem na całą wysokość i poziomym uchwytem u góry (cargo, zmywarka do zabudowy). */
const zJednymFrontem: WpisModulu = {
  zbuduj: (m) => {
    const { u, m0, m1, y0, y1, lico } = m;
    const s = u.styl.szczelina / 2;
    return { czesci: [korpus(m), ...front(u, m0 + s, m1 - s, y0, y1, lico, 1, { rodzaj: "poziomy", a: (m0 + m1) / 2, y: y1 - 0.06 })] };
  },
};

const MODULY = {
  szuflady: { zbuduj: (m) => ({ czesci: [korpus(m), ...szuflady(m.u, m.m0, m.m1, m.y0, m.y1, m.lico)] }) },
  drzwi: { zbuduj: (m) => ({ czesci: [korpus(m), ...drzwi(m.u, m.m0, m.m1, m.y0, m.y1, m.lico, m.y1 - 0.07)] }) },
  cargo: zJednymFrontem,
  zmywarka: zJednymFrontem,
  /** Zlew: szafka z drzwiami pod komorą wpuszczoną w blat i bateria z wysoką wylewką łukiem nad komorę, za komorą. */
  zlew: {
    zbuduj: (m) => {
      const { u, m0, m1, y0, y1, lico, D, wierzch, grubosc } = m;
      const srodek = (m0 + m1) / 2;
      const z = ZLEW;
      const [b0, b1, g0, g1] = [srodek - z.szerokosc / 2, srodek + z.szerokosc / 2, z.odPrzodu, z.odPrzodu + z.glebokosc];
      const [dno, s] = [wierzch - z.dno, z.scianka];
      const czesci = [
        // Pod zlewem korpus kończy się pod dnem komory.
        korpus(m, wierzch - ZLEW.dno),
        ...drzwi(u, m0, m1, y0, y1, lico, y1 - 0.07),
        u.pudlo(b0, b1, g0, g1, dno, dno + s, "zlew"),
        u.pudlo(b0, b0 + s, g0, g1, dno, wierzch, "zlew"),
        u.pudlo(b1 - s, b1, g0, g1, dno, wierzch, "zlew"),
        u.pudlo(b0 + s, b1 - s, g0, g0 + s, dno, wierzch, "zlew"),
        u.pudlo(b0 + s, b1 - s, g1 - s, g1, dno, wierzch, "zlew"),
        u.pudlo(b0, b1, 0, g0, wierzch - grubosc, wierzch, "blat"),
        u.pudlo(b0, b1, g1, D, wierzch - grubosc, wierzch, "blat"),
      ];
      const [gB, wys, promien] = [g1 + 0.05, 0.32, 0.09];
      const luk = Array.from({ length: 7 }, (_, i): Punkt3 => {
        const kat = (Math.PI * i) / 6;
        return u.punkt(srodek, gB - promien + promien * Math.cos(kat), wierzch + wys + promien * Math.sin(kat));
      });
      const bateria: Rura = { punkty: [u.punkt(srodek, gB, wierzch), ...luk, u.punkt(srodek, gB - 2 * promien, wierzch + wys - 0.07)], srednica: 0.022 };
      czesci.push(u.pudlo(srodek - 0.035, srodek - 0.015, gB - 0.008, gB + 0.008, wierzch + 0.12, wierzch + 0.135, "akcenty", 0.004));
      return { czesci, otwor: [b0, b1], rury: [bateria] };
    },
  },
  /** Wolnostojąca kuchenka gazowa zamiast korpusu i blatu Modułu. */
  kuchenkaGazowa: { zbuduj: ({ u, m0, m1, wierzch, G }) => ({ czesci: bryla(u, m0, m1, wierzch, G), otwor: [m0, m1] }) },
  /** Narożnik zasłonięty sąsiednim ciągiem: korpus aż do lica, bez frontu. */
  slepy: {
    zbuduj: (m) => {
      const { u, cokol, m0, m1, lico, wierzch, grubosc } = m;
      return { czesci: [korpus(m), u.pudlo(m0, m1, lico, lico + u.styl.front.grubosc, cokol, wierzch - grubosc, "frontyKuchni")] };
    },
  },
} satisfies Record<string, WpisModulu>;

/** Przeznaczenie Modułu pod blatem; `slepy` to narożnik zasłonięty sąsiednim Ciągiem kuchennym, bez frontu. */
export type RodzajModulu = keyof typeof MODULY;
export const RODZAJE_MODULOW = Object.keys(MODULY) as RodzajModulu[];

/** Wpis rejestru dla Modułu rodzaju `rodzaj`. */
export const wpisModulu = (rodzaj: RodzajModulu): WpisModulu => MODULY[rodzaj];
