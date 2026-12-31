import type { Punkt3 } from "../bryla";
import { wczytajPunkt } from "../parametry/czytnik";
import { czesc, prostokat, wpisWystroju } from "./wspolne";
import { zaokraglij } from "../zaokraglanie";

/** Lampa stojąca w punkcie `miejsce`, wysoka na `wysokosc`: stopa, słupek i abażur, który świeci po zmroku. */
export const lampaStojaca = wpisWystroju({
  wczytaj: (c, s, opis, nazwa) => ({
    nazwa,
    rodzaj: "lampaStojaca" as const,
    miejsce: wczytajPunkt(c, `${s}.miejsce`),
    wysokosc: c.liczba(`${s}.wysokosc`, "dodatnia", opis),
  }),
  zbuduj: (e, k) => {
    const [x, z] = k.naRzut(e.miejsce);
    const h = e.wysokosc;
    const czesci = k.naKondygnacje([
      czesc(x - 0.14, 0, z - 0.14, x + 0.14, 0.03, z + 0.14, "akcenty", 0.01),
      czesc(x - 0.0125, 0.03, z - 0.0125, x + 0.0125, h - 0.3, z + 0.0125, "akcenty"),
      czesc(x - 0.18, h - 0.32, z - 0.18, x + 0.18, h - 0.02, z + 0.18, "abazur", 0.03),
    ]);
    const swiatlo: Punkt3 = [zaokraglij(x), zaokraglij(k.poziom + h - 0.2), zaokraglij(z)];
    return { ...k.pusty, czesci, przeszkoda: k.naPodlodze(prostokat(x - 0.18, z - 0.18, x + 0.18, z + 0.18), h), swiatlo };
  },
});

/** Lampka nocna w punkcie `miejsce` na meblu wysokości `nad`: ceramiczna podstawa i abażur, który świeci po zmroku. */
export const lampkaNocna = wpisWystroju({
  wczytaj: (c, s, opis, nazwa) => ({
    nazwa,
    rodzaj: "lampkaNocna" as const,
    miejsce: wczytajPunkt(c, `${s}.miejsce`),
    nad: c.liczba(`${s}.nad`, "nieujemna", opis),
  }),
  zbuduj: (e, k) => {
    const [x, z] = k.naRzut(e.miejsce);
    const czesci = k.naKondygnacje([
      czesc(x - 0.06, e.nad, z - 0.06, x + 0.06, e.nad + 0.18, z + 0.06, "ceramika", 0.03),
      czesc(x - 0.12, e.nad + 0.16, z - 0.12, x + 0.12, e.nad + 0.36, z + 0.12, "abazur", 0.03),
    ]);
    const swiatlo: Punkt3 = [zaokraglij(x), zaokraglij(k.poziom + e.nad + 0.28), zaokraglij(z)];
    return { ...k.pusty, czesci, swiatlo };
  },
});
