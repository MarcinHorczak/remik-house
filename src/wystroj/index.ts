import type { Parametry, PunktRzutuParteru } from "../parametry";
import type { CzescWnetrza, Kondygnacja } from "../parter";
import { kondygnacjaPoddasza } from "../poddasze";
import type { Przeszkoda } from "../spacer";
import type { PunktRzutu } from "../tarasy";
import { zbudujElement, type ElementWystrojuParametrow } from "./rejestr";
import { prostokat, przesun, type ElementWystroju, type KontekstWystroju, type RozmiaryModeli } from "./wspolne";
import { EPS, zaokraglij } from "../zaokraglanie";

export type { ElementWystroju, Ksiazka, ModelWystroju, RozmiaryModeli } from "./wspolne";

export interface Wystroj {
  parter: ElementWystroju[];
  poddasze: ElementWystroju[];
}

/**
 * Wystrój parteru i poddasza z parametrów; gotowe modele mają rozmiary `rozmiary` (z wczytanych plików).
 * Rzuca błąd z nazwą elementu, który wychodzi poza dom, nie mieści się pod stropem albo skosem albo nie ma modelu.
 */
export function wystroj(p: Parametry, rozmiary: RozmiaryModeli): Wystroj {
  const parter: Kondygnacja = { poziom: 0, wysokosc: () => p.parter.wysokoscWSwietle, sufit: "stropem" };
  return {
    parter: p.wystroj.parter.map((e) => zbudujElement(e, kontekst(p, e, parter, rozmiary))),
    poddasze: p.wystroj.poddasze.map((e) => zbudujElement(e, kontekst(p, e, kondygnacjaPoddasza(p), rozmiary))),
  };
}

/** Kondygnacja `k` i dom, w których staje element `e` (zobacz `KontekstWystroju`). */
function kontekst(p: Parametry, e: ElementWystrojuParametrow, k: Kondygnacja, rozmiary: RozmiaryModeli): KontekstWystroju {
  const [X, Z] = [p.obrys.dlugosc / 2 - p.sciany.grubosc, p.obrys.szerokosc / 2 - p.sciany.grubosc];
  const sprawdz = (obrys: PunktRzutu[], gora: number) => {
    if (obrys.some(([x, z]) => Math.abs(x) > X + EPS || Math.abs(z) > Z + EPS)) {
      throw new Error(`Wystrój „${e.nazwa}” wychodzi poza wnętrze domu.`);
    }
    if (obrys.some(([, z]) => gora > k.wysokosc(z) + EPS)) throw new Error(`Wystrój „${e.nazwa}” nie mieści się pod ${k.sufit}.`);
  };
  return {
    poziom: k.poziom,
    naRzut: ([u, v]: PunktRzutuParteru): PunktRzutu => [u - p.obrys.dlugosc / 2, v - p.obrys.szerokosc / 2],
    sprawdz,
    naKondygnacje: (czesci: CzescWnetrza[]) => {
      for (const c of czesci) sprawdz(prostokat(c.od[0], c.od[2], c.do[0], c.do[2]), c.do[1]);
      return czesci.map((c) => ({ ...c, od: przesun(c.od, k.poziom), do: przesun(c.do, k.poziom) }));
    },
    naPodlodze: (obrys: PunktRzutu[], gora: number): Przeszkoda => ({ obrys, dol: k.poziom, gora: zaokraglij(k.poziom + gora) }),
    pusty: { nazwa: e.nazwa, czesci: [], ksiazki: [] },
    rozmiary,
    grzbietyKsiazek: p.wystroj.grzbietyKsiazek,
  };
}
