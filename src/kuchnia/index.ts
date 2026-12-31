import type { Punkt3, Rura } from "../bryla";
import type { CiagKuchenny, Kuchnia, Parametry, Slupek } from "../parametry";
import type { CzescWnetrza, MebelParteru, Posadzka } from "../parter";
import { front, obrys, uklad, type Uchwyt } from "./fronty";
import { zaokraglij } from "../zaokraglanie";
import { gorne } from "./gorne";
import { wpisModulu } from "./moduly";
import { VERDI } from "./styl";

/** Styl frontów kuchni w Modelu (zobacz `StylFrontow`). */
const STYL = VERDI;

/**
 * Kuchnia parteru w stylu Verdi (Uwaga Klienta): Ciągi kuchenne z Modułów i słupki, w układzie lokalnym bryły.
 * `rury` to baterie zlewów, a `swiatla` to miejsca, z których listwy LED pod szafkami górnymi świecą po zmroku.
 */
export interface KuchniaParteru {
  meble: MebelParteru[];
  /** Jasne płytki na podłodze kuchni, na desce. */
  posadzka: Posadzka;
  rury: Rura[];
  swiatla: Punkt3[];
}

/** Ciąg kuchenny: cokół, Moduły z rejestru, blat z otworami, nawis półwyspu i przy ścianie szafki górne z okładziną. */
function ciag(p: Parametry, k: Kuchnia, c: CiagKuchenny, sufit: number, rury: Rura[], swiatla: Punkt3[]): MebelParteru {
  const u = uklad(p, c.od, c.do, c.przod, STYL);
  const { szczelina, wystepBlatu, cofniecieCokolu, front: F } = u.styl;
  const { wierzch, grubosc } = k.blat;
  const G = k.glebokoscKorpusu;
  const D = u.glebokosc;
  const lico = wystepBlatu;
  const [y0, y1] = [k.cokol + szczelina, wierzch - grubosc - szczelina];
  const czesci: CzescWnetrza[] = [u.pudlo(u.a0, u.a1, lico + cofniecieCokolu, G - 0.02, 0, k.cokol, "blat")];

  // Blat z otworami na komory zlewów i kuchenki.
  const otwory: [number, number][] = [];
  let a = u.a0;
  for (const m of c.moduly) {
    const [m0, m1] = [a, a + m.szerokosc];
    a = m1;
    const zbudowany = wpisModulu(m.rodzaj).zbuduj({ u, cokol: k.cokol, m0, m1, y0, y1, lico, G, D, wierzch, grubosc });
    czesci.push(...zbudowany.czesci);
    if (zbudowany.otwor) otwory.push(zbudowany.otwor);
    rury.push(...(zbudowany.rury ?? []));
  }
  let poczatek = u.a0;
  for (const [b0, b1] of [...otwory, [u.a1, u.a1] as [number, number]]) {
    if (b0 > poczatek + 1e-6) czesci.push(u.pudlo(poczatek, b0, 0, D, wierzch - grubosc, wierzch, "blat"));
    poczatek = b1;
  }

  // Nawis blatu (półwysep): od strony nawisu korpus zamykają fronty bez uchwytów.
  if (D > G + 1e-6) {
    let b = u.a0;
    for (const m of c.moduly) {
      czesci.push(...front(u, b + szczelina / 2, b + m.szerokosc - szczelina / 2, k.cokol, wierzch - grubosc, G + F.grubosc, -1, null));
      b += m.szerokosc;
    }
  }

  if (c.gorne) czesci.push(...gorne(u, k, c.gorne, D, sufit, swiatla));
  return { nazwa: c.nazwa, obrys: obrys(u, Math.min(u.a0, c.gorne ? u.naA(c.gorne.od) : u.a0), Math.max(u.a1, c.gorne ? u.naA(c.gorne.do) : u.a1), D), czesci };
}

/** Słupek do sufitu: cokół, korpus, fronty między podziałami z pionowymi uchwytami i listwa wieńcząca. */
function slupek(p: Parametry, k: Kuchnia, s: Slupek, sufit: number): MebelParteru {
  const u = uklad(p, s.od, s.do, s.przod, STYL);
  const { listwa, cofniecieCokolu, szczelina, front: F } = u.styl;
  const D = u.glebokosc;
  const gora = sufit - listwa.wysokosc;
  const czesci: CzescWnetrza[] = [
    u.pudlo(u.a0, u.a1, cofniecieCokolu, D - 0.02, 0, k.cokol, "blat"),
    u.pudlo(u.a0, u.a1, F.grubosc, D, k.cokol, gora, "frontyKuchni"),
    u.pudlo(u.a0, u.a1, -listwa.wysuniecie, D, gora, sufit, "frontyKuchni", 0.003),
  ];
  const granice = [k.cokol, ...s.podzialy, gora];
  const z = szczelina / 2;
  for (const [i, dol] of granice.slice(0, -1).entries()) {
    const gorna = granice[i + 1]!;
    const najwyzszy = i === granice.length - 2;
    const uchwyt: Uchwyt = najwyzszy
      ? { rodzaj: "galka", a: u.a1 - 0.045, y: dol + 0.07 }
      : { rodzaj: "pionowy", a: u.a1 - 0.045, y: i === 0 ? gorna - 0.2 : dol + 0.25, dlugosc: 0.3 };
    czesci.push(...front(u, u.a0 + z, u.a1 - z, dol + z, gorna - z, 0, 1, uchwyt));
  }
  return { nazwa: s.nazwa, obrys: obrys(u, u.a0, u.a1, D), czesci };
}

/** Kuchnia z parametrów parteru; szafki górne i słupki sięgają sufitu na wysokości `sufit` nad podłogą. */
export function kuchnia(p: Parametry, sufit: number): KuchniaParteru {
  const k = p.parter.kuchnia;
  const rury: Rura[] = [];
  const swiatla: Punkt3[] = [];
  const podListwa = sufit - STYL.listwa.wysokosc;
  if (k.gorne.spod >= podListwa || k.slupki.some((s) => s.podzialy.at(-1)! >= podListwa)) {
    throw new Error("Szafki górne albo słupki kuchni nie mieszczą się pod stropem.");
  }
  const meble = [...k.ciagi.map((c) => ciag(p, k, c, sufit, rury, swiatla)), ...k.slupki.map((s) => slupek(p, k, s, sufit))];
  const [X, Z] = [p.obrys.dlugosc / 2, p.obrys.szerokosc / 2];
  const { od, do: d } = k.posadzka;
  const posadzka: Posadzka = {
    nazwa: "kuchnia",
    czesci: [{ od: [zaokraglij(od[0] - X), 0.01, zaokraglij(od[1] - Z)], do: [zaokraglij(d[0] - X), 0.014, zaokraglij(d[1] - Z)], element: "posadzkaKuchni" }],
  };
  return { meble, posadzka, rury, swiatla };
}
