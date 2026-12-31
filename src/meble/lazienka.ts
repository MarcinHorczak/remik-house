import { pasPrzy, PRZECIWNA } from "./geometria";
import type { WpisMebla } from "./wpis";

/** Wanna obudowana: dno, cztery ścianki z zaokrąglonym rantem, wnętrze puste. */
export const wanna: WpisMebla = {
  czesci: ({ czesc, caly, h, x0, z0, x1, z1 }) => {
    const [g, w] = [0.07, h(0.55)];
    return [
      czesc(caly, 0, 0.12, "ceramika", 0.02),
      czesc([x0, z0, x1, z0 + g], 0.12, w, "ceramika", 0.025),
      czesc([x0, z1 - g, x1, z1], 0.12, w, "ceramika", 0.025),
      czesc([x0, z0 + g, x0 + g, z1 - g], 0.12, w, "ceramika", 0.025),
      czesc([x1 - g, z0 + g, x1, z1 - g], 0.12, w, "ceramika", 0.025),
    ];
  },
};

/** WC ze zbiornikiem po stronie `tyl` i miską przed nim. */
export const wc: WpisMebla = {
  zTylem: true,
  czesci: ({ czesc, tyl, h, x0, z0, x1, z1 }) => {
    const dlugoscWc = tyl === "wschod" || tyl === "zachod" ? x1 - x0 : z1 - z0;
    return [
      czesc(pasPrzy(PRZECIWNA[tyl], x0, z0, x1, z1, dlugoscWc - 0.18), 0, 0.42, "ceramika", 0.05),
      czesc(pasPrzy(tyl, x0, z0, x1, z1, 0.18), 0, h(0.85), "ceramika", 0.03),
    ];
  },
};
