import type { Punkt3 } from "./bryla";
import { wysokoscTerenu, type Okolica, type Punkt2180 } from "./okolica";
import type { PunktWidokowyParametrow } from "./parametry";
import type { Posadowienie } from "./posadowienie";

/** Ujęcie kamery w układzie lokalnym domu: miejsce oka i punkt, na który się patrzy, y w metrach od ±0,00 parteru. */
export interface Ujecie {
  miejsce: Punkt3;
  cel: Punkt3;
}

/** Punkt widokowy z nazwą do listy na ekranie. */
export interface PunktWidokowy extends Ujecie {
  nazwa: string;
}

/**
 * Punkty widokowe z parametrów w układzie lokalnym domu. Pierwszy to Widok startowy: miejsce zdjęcia Działki.
 * Rzuca błąd z nazwą punktu, gdy jego miejsce albo cel leży poza Okolicą.
 */
export function punktyWidokowe(punkty: PunktWidokowyParametrow[], o: Okolica, d: Posadowienie): PunktWidokowy[] {
  return punkty.map(({ nazwa, miejsce, nadTerenem, cel, celNadZerem }) => {
    for (const punkt of cel ? [miejsce, cel] : [miejsce]) {
      if (!wOkolicy(o, punkt)) throw new Error(`Punkt widokowy „${nazwa}” leży poza Okolicą; zmień go w parametrach punktyWidokowe`);
    }
    const [x, z] = d.zeSwiata(miejsce);
    const y = wysokoscTerenu(o, miejsce, d.teren) - d.poziomZero + nadTerenem;
    const [cx, cz] = cel ? d.zeSwiata(cel) : [0, 0];
    return { nazwa, miejsce: [x, y, z], cel: [cx, celNadZerem, cz] };
  });
}

function wOkolicy(o: Okolica, [e, n]: Punkt2180): boolean {
  return e >= o.zasieg.zachod && e <= o.zasieg.wschod && n >= o.zasieg.poludnie && n <= o.zasieg.polnoc;
}
