import { BOKI, bezPasa, pasPrzy, podzial, PRZECIWNA } from "./geometria";
import type { WpisMebla } from "./wpis";

/** Łóżko z wezgłowiem po stronie `tyl`, materacem, pościelą, kołdrą i poduszkami przy wezgłowiu. */
export const lozko: WpisMebla = {
  zTylem: true,
  czesci: ({ czesc, nogi, caly, wglab, tyl, h, wzdluz, dlugosc, x0, z0, x1, z1 }) => {
    const przod = PRZECIWNA[tyl];
    const naGlowie = bezPasa(wglab(0.05), przod, (wzdluz === "x" ? z1 - z0 : x1 - x0) - 0.55);
    const poduszki = podzial(bezPasa(naGlowie, tyl, 0.06), wzdluz, dlugosc > 1.2 ? 2 : 1, 0.06);
    const wezglowie = Math.max(h(1.0), 0.6);
    return [
      ...nogi(0.12, 0.06, "meble", 0.04),
      czesc(caly, 0.12, 0.3, "meble", 0.02),
      czesc(wglab(0.03), 0.3, 0.5, "posciel", 0.05),
      // Kołdra przykrywa łóżko od nóg, bez części z poduszkami.
      czesc(bezPasa(wglab(0.015), tyl, (wzdluz === "x" ? z1 - z0 : x1 - x0) * 0.32), 0.46, 0.56, "posciel", 0.05),
      ...poduszki.map((r) => czesc(r, 0.5, Math.min(0.62, wezglowie), "posciel", 0.06)),
      czesc(pasPrzy(tyl, x0, z0, x1, z1, 0.08), 0.12, wezglowie, "tapicerka", 0.03),
    ];
  },
};

/** Sofa i fotel: oparcie po stronie `tyl`, podłokietniki po bokach i poduszki siedziska co ok. 0,6 m. */
const tapicerowane: WpisMebla = {
  zTylem: true,
  czesci: ({ czesc, nogi, caly, tyl, h, wzdluz, dlugosc, x0, z0, x1, z1 }) => {
    const [bokA, bokB] = BOKI[tyl];
    const siedzisko = bezPasa(bezPasa(bezPasa(caly, tyl, 0.2), bokA, 0.15), bokB, 0.15);
    const oparcie = bezPasa(bezPasa(pasPrzy(tyl, x0, z0, x1, z1, 0.2), bokA, 0.15), bokB, 0.15);
    const poduszki = podzial(siedzisko, wzdluz, Math.max(1, Math.round((dlugosc - 0.3) / 0.6)), 0.01);
    return [
      ...nogi(0.1, 0.04, "akcenty", 0.05),
      czesc(caly, 0.1, 0.4, "tapicerka", 0.03),
      czesc(oparcie, 0.4, h(0.8), "tapicerka", 0.06),
      ...BOKI[tyl].map((bok) => czesc(pasPrzy(bok, x0, z0, x1, z1, 0.15), 0.4, 0.62, "tapicerka", 0.05)),
      ...poduszki.map((r) => czesc(r, 0.4, 0.5, "tapicerka", 0.05)),
    ];
  },
};
export const sofa = tapicerowane;
export const fotel = tapicerowane;

/** Krzesło z oparciem po stronie `tyl`: dwa słupki na tylnych nogach i deska oparcia między nimi. */
export const krzeslo: WpisMebla = {
  zTylem: true,
  czesci: ({ czesc, nogi, caly, tyl, h, x0, z0, x1, z1 }) => {
    const [bokA, bokB] = BOKI[tyl];
    const plecy = pasPrzy(tyl, x0, z0, x1, z1, 0.035);
    return [
      ...nogi(0.42, 0.035, "meble"),
      czesc(caly, 0.42, 0.46, "meble", 0.01),
      ...[bokA, bokB].map((bok) => czesc(pasPrzy(bok, ...plecy, 0.035), 0.46, h(0.85), "meble")),
      czesc(bezPasa(bezPasa(plecy, bokA, 0.035), bokB, 0.035), 0.62, h(0.85) - 0.02, "meble", 0.008),
    ];
  },
};

/** Hoker do blatu kuchni: cztery stalowe nogi z podnóżkiem między nimi i dębowe siedzisko. */
export const hoker: WpisMebla = {
  czesci: ({ czesc, nogi, caly, h, x0, z0, x1, z1 }) => {
    const [noga, wciecie, podnozek] = [0.022, 0.025, 0.24];
    const [a, b, c, d] = [x0 + wciecie, z0 + wciecie, x1 - wciecie, z1 - wciecie];
    return [
      ...nogi(h(0.65) - 0.035, noga, "akcenty", wciecie),
      czesc([a + noga, b, c - noga, b + 0.014], podnozek, podnozek + 0.014, "akcenty"),
      czesc([a + noga, d - 0.014, c - noga, d], podnozek, podnozek + 0.014, "akcenty"),
      czesc([a, b + noga, a + 0.014, d - noga], podnozek, podnozek + 0.014, "akcenty"),
      czesc([c - 0.014, b + noga, c, d - noga], podnozek, podnozek + 0.014, "akcenty"),
      czesc(caly, h(0.65) - 0.035, h(0.65), "blat", 0.012),
    ];
  },
};
