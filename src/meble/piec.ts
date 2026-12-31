import type { Punkt3 } from "../bryla";
import type { Czytnik } from "../parametry/czytnik";
import { piecKuchenny } from "../piecKuchenny";
import type { WpisMebla } from "./wpis";
import { EPS, zaokraglij } from "../zaokraglanie";


/** Średnica rury dymowej Pieca kuchennego, która z płyty idzie w górę i kolanem do komina. */
const wczytajRure = (c: Czytnik, s: string, opis: string) => ({ rura: c.liczba(`${s}.rura`, "dodatnia", opis) });
/** Parametry, które mają tylko niektóre rodzaje mebli. */
export type DodatkiMebla = Partial<ReturnType<typeof wczytajRure>>;

/**
 * Piec kuchenny (MAJA 7,1 kW) z tyłem i rurą dymową po stronie `tyl`. Rura idzie z wylotu na płycie pionowo w górę,
 * a potem kolanem poziomo do tyłu pieca, aż w trzon komina, więc piec stoi tylko na parterze.
 */
export const piec: WpisMebla<DodatkiMebla> = {
  zTylem: true,
  tylkoParter: "Piec kuchenny",
  wczytaj: wczytajRure,
  czesci: ({ x0, z0, x1, z1, tyl, h }) => piecKuchenny(x0, z0, x1, z1, tyl, h(0.92)).czesci,
  rura: ({ m, x0, z0, x1, z1, tyl, h }, { od: k0, do: k1 }) => {
    const { wylot, doTylu } = piecKuchenny(x0, z0, x1, z1, tyl, h(0.92));
    const [x, y, z] = wylot;
    const r = m.rura! / 2;
    const kolano = zaokraglij(y + 0.4);
    // W poprzek kierunku rury rura musi zmieścić się w szerokości komina, a komin stać za piecem.
    const [poprzek, a0, a1] = doTylu[0] !== 0 ? [z, k0[2], k1[2]] : [x, k0[0], k1[0]];
    const lico = doTylu[0] > 0 ? k0[0] : doTylu[0] < 0 ? k1[0] : doTylu[1] > 0 ? k0[2] : k1[2];
    const doLica = doTylu[0] !== 0 ? (lico - x) * doTylu[0] : (lico - z) * doTylu[1];
    if (poprzek - r < a0 - EPS || poprzek + r > a1 + EPS || doLica <= 0 || k0[1] > kolano || k1[1] < kolano) {
      throw new Error(`Rura dymowa pieca „${m.nazwa}” nie trafia w komin.`);
    }
    // Koniec rury chowa się w trzonie.
    const wglab = doLica + 0.05;
    const koniec: Punkt3 = [zaokraglij(x + doTylu[0] * wglab), kolano, zaokraglij(z + doTylu[1] * wglab)];
    return { punkty: [wylot, [x, kolano, z], koniec], srednica: m.rura! };
  },
};
