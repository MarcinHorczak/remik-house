import type { Punkt3 } from "./bryla";
import { wysokoscTerenu, type Okolica, type Punkt2180 } from "./okolica";
import type { WidokStartowyParametrow } from "./parametry";
import type { Posadowienie } from "./posadowienie";

/** Ujęcie kamery w układzie lokalnym domu: miejsce oka i punkt, na który się patrzy, y w metrach od ±0,00 parteru. */
export interface Ujecie {
  miejsce: Punkt3;
  cel: Punkt3;
}

/**
 * Widok startowy z parametrów w układzie lokalnym domu: narożnik wschodni Działki.
 * Rzuca błąd, gdy jego miejsce albo cel leży poza Okolicą.
 */
export function widokStartowy({ miejsce, nadTerenem, cel, celNadZerem }: WidokStartowyParametrow, o: Okolica, d: Posadowienie): Ujecie {
  for (const punkt of cel ? [miejsce, cel] : [miejsce]) {
    if (!wOkolicy(o, punkt)) throw new Error("Widok startowy leży poza Okolicą; zmień go w parametrach widokStartowy");
  }
  const [x, z] = d.zeSwiata(miejsce);
  const y = wysokoscTerenu(o, miejsce, d.teren) - d.poziomZero + nadTerenem;
  const [cx, cz] = cel ? d.zeSwiata(cel) : [0, 0];
  return { miejsce: [x, y, z], cel: [cx, celNadZerem, cz] };
}

function wOkolicy(o: Okolica, [e, n]: Punkt2180): boolean {
  return e >= o.zasieg.zachod && e <= o.zasieg.wschod && n >= o.zasieg.poludnie && n <= o.zasieg.polnoc;
}
