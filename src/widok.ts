import type { Punkt3 } from "./bryla";
import { wysokoscTerenu, type Okolica } from "./okolica";
import type { Posadowienie } from "./posadowienie";

/** Wysokość oczu nad terenem, w metrach. */
const WYSOKOSC_OCZU = 1.65;
/** Wysokość nad ±0,00 parteru, na którą patrzy kamera: mniej więcej połowa wysokości domu. */
const CEL_NAD_ZEREM = 3;

/** Punkt widokowy w układzie lokalnym domu: miejsce oka i punkt, na który się patrzy, y w metrach od ±0,00 parteru. */
export interface PunktWidokowy {
  miejsce: Punkt3;
  cel: Punkt3;
}

/**
 * Widok startowy: miejsce, z którego zrobiono zdjęcie Działki, czyli najbardziej wysunięty na południe punkt
 * granicy Działki, na wysokości oczu nad terenem, z widokiem na środek domu.
 */
export function widokStartowy(o: Okolica, d: Posadowienie): PunktWidokowy {
  const miejsce = o.granica.reduce((a, b) => (b[1] < a[1] ? b : a));
  const [x, z] = d.zeSwiata(miejsce);
  const y = wysokoscTerenu(o, miejsce, d.teren) - d.poziomZero + WYSOKOSC_OCZU;
  return { miejsce: [x, y, z], cel: [0, CEL_NAD_ZEREM, 0] };
}
