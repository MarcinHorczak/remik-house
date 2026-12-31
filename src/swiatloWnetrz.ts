import { geometriaDachu, type Bryla, type Punkt3 } from "./bryla";
import type { Parametry, Pomieszczenie } from "./parametry";
import { EPS } from "./zaokraglanie";

/** Pomieszczenie Modelu jako suma pudeł w układzie domu (x na wschód, y w górę od ±0,00, z na południe). */
export interface PomieszczenieWnetrza {
  nazwa: string;
  /** Pudła od `od` (najmniejsze x, y, z) do `do`, z zapasem na lica ścian, podłogę i sufit. */
  pudla: { od: Punkt3; do: Punkt3 }[];
}

/**
 * Okno jako źródło światła nieba we wnętrzu: prostokąt o środku `srodek` na licu wewnętrznym, o bokach `boki`
 * (wektory na całą szerokość i wysokość), świecący w stronę `normalna` (do wnętrza), tylko w pomieszczeniu
 * o indeksie `pomieszczenie`.
 */
export interface OknoWnetrza {
  nazwa: string;
  srodek: Punkt3;
  normalna: Punkt3;
  boki: [Punkt3, Punkt3];
  pomieszczenie: number;
}

export interface SwiatloWnetrz {
  pomieszczenia: PomieszczenieWnetrza[];
  okna: OknoWnetrza[];
  /** Indeks pomieszczenia, w którym leży punkt, albo −1 poza wnętrzem (na zewnątrz, w ścianie, w stropie). */
  pomieszczenieW(punkt: Punkt3): number;
  /**
   * Natężenie światła nieba z okien na powierzchni w `punkt` zwróconej w stronę `normalna`, przy jasności nieba 1:
   * tylko z okien tego samego pomieszczenia, malejące z odległością i z kątem padania.
   */
  zOkien(punkt: Punkt3, normalna: Punkt3): number;
}

/** O ile pudło pomieszczenia wychodzi poza lica jego ścian, podłogę i sufit; mniej niż pół najcieńszej ściany. */
export const ZAPAS = 0.05;
/** Jak daleko za licem wewnętrznym okna szuka się pomieszczenia, które ono oświetla. */
const W_GLAB = 0.3;

/** Pomieszczenia parteru i poddasza oraz okna, które je oświetlają. Rzuca błąd z nazwą pomieszczenia poza domem. */
export function swiatloWnetrz(p: Parametry, b: Bryla): SwiatloWnetrz {
  const [L, W, t] = [p.obrys.dlugosc, p.obrys.szerokosc, p.sciany.grubosc];
  const dach = geometriaDachu(p);
  const poziomPoddasza = p.parter.wysokoscWSwietle + p.strop.grubosc;

  const kondygnacja = (lista: Pomieszczenie[], y0: number, y1: number) =>
    lista.map(
      (pom): PomieszczenieWnetrza => ({
        nazwa: pom.nazwa,
        pudla: pom.prostokaty.map(({ od, do: d }) => {
          const wewnatrz = [od, d].every(([u, v]) => u >= t - EPS && u <= L - t + EPS && v >= t - EPS && v <= W - t + EPS);
          if (!wewnatrz) throw new Error(`Pomieszczenie „${pom.nazwa}” wychodzi poza wnętrze domu.`);
          return {
            od: [od[0] - L / 2 - ZAPAS, y0 - ZAPAS, od[1] - W / 2 - ZAPAS],
            do: [d[0] - L / 2 + ZAPAS, y1 + ZAPAS, d[1] - W / 2 + ZAPAS],
          };
        }),
      }),
    );
  const pomieszczenia = [
    ...kondygnacja(p.parter.pomieszczenia, 0, p.parter.wysokoscWSwietle),
    ...kondygnacja(p.poddasze.pomieszczenia, poziomPoddasza, dach.szczyt),
  ];

  const pomieszczenieW = ([x, y, z]: Punkt3) =>
    pomieszczenia.findIndex((pom) => pom.pudla.some(({ od, do: d }) => x >= od[0] && x <= d[0] && y >= od[1] && y <= d[1] && z >= od[2] && z <= d[2]));

  const okna: OknoWnetrza[] = [];
  const dodaj = (nazwa: string, srodek: Punkt3, normalna: Punkt3, boki: [Punkt3, Punkt3]) => {
    const pomieszczenie = pomieszczenieW(przesun(srodek, normalna, W_GLAB));
    if (pomieszczenie >= 0) okna.push({ nazwa, srodek, normalna, boki, pomieszczenie });
  };
  for (const o of b.otwory) {
    if (o.rodzaj === "drzwi") continue;
    const s = b.sciany[o.sciana];
    // Oś w ściany to (−kz, 0, kx); lico zewnętrzne leży na w = 0 albo w = grubość, wnętrze po drugiej stronie.
    const [kx, kz] = s.kierunek;
    const doWnetrza = s.licoZewnetrzne === 0 ? 1 : -1;
    const normalna: Punkt3 = [-kz * doWnetrza, 0, kx * doWnetrza];
    const { od, do: d } = o.prostokat;
    dodaj(o.nazwa, przesun(o.srodek, normalna, s.grubosc), normalna, [
      [kx * (d[0] - od[0]), 0, kz * (d[0] - od[0])],
      [0, d[1] - od[1], 0],
    ]);
  }
  const rad = (p.dach.kat * Math.PI) / 180;
  for (const [i, o] of b.oknaDachowe.entries()) {
    // Okno świeci z lica obicia w dół połaci, prostopadle do niej.
    const [x, , z] = o.srodek;
    const srodek: Punkt3 = [x, dach.spod(z) - p.poddasze.skosy.obicie / dach.cos, z];
    const normalna: Punkt3 = [0, -Math.cos(rad), -o.strona * Math.sin(rad)];
    const wzdluzSpadku: Punkt3 = [0, o.dlugosc * Math.sin(rad), -o.strona * o.dlugosc * Math.cos(rad)];
    dodaj(p.oknaDachowe[i]!.nazwa, srodek, normalna, [[o.szerokosc, 0, 0], wzdluzSpadku]);
  }

  return {
    pomieszczenia,
    okna,
    pomieszczenieW,
    zOkien(punkt, normalna) {
      const pom = pomieszczenieW(punkt);
      if (pom < 0) return 0;
      return okna.filter((o) => o.pomieszczenie === pom).reduce((suma, o) => suma + zOkna(punkt, normalna, o), 0);
    },
  };
}

const przesun = (a: Punkt3, kierunek: Punkt3, d: number): Punkt3 => [a[0] + kierunek[0] * d, a[1] + kierunek[1] * d, a[2] + kierunek[2] * d];

/** Na ile części dzieli się każdy bok okna, żeby światło przy samym oknie było bliższe prawdziwemu. */
export const PODZIAL_OKNA = 2;

/**
 * Natężenie od okna: suma po częściach okna, każda jak świecący krążek o tym samym polu,
 * cos padania · cos wyjścia · pole / (π d² + pole). Ten sam wzór liczy shader wnętrz (zobacz `oswietlenie.ts`).
 */
function zOkna(punkt: Punkt3, normalna: Punkt3, o: OknoWnetrza): number {
  const [a, c] = o.boki;
  const pole = Math.hypot(...iloczyn(a, c)) / PODZIAL_OKNA ** 2;
  let suma = 0;
  for (let i = 0; i < PODZIAL_OKNA; i++) {
    for (let j = 0; j < PODZIAL_OKNA; j++) {
      const [s, r] = [(i + 0.5) / PODZIAL_OKNA - 0.5, (j + 0.5) / PODZIAL_OKNA - 0.5];
      const v: Punkt3 = [0, 1, 2].map((k) => o.srodek[k]! + a[k]! * s + c[k]! * r - punkt[k]!) as Punkt3;
      const d2 = v[0] ** 2 + v[1] ** 2 + v[2] ** 2;
      const d = Math.sqrt(d2);
      if (d < EPS) continue;
      const padanie = Math.max(0, (normalna[0] * v[0] + normalna[1] * v[1] + normalna[2] * v[2]) / d);
      const wyjscie = Math.max(0, -(o.normalna[0] * v[0] + o.normalna[1] * v[1] + o.normalna[2] * v[2]) / d);
      suma += (padanie * wyjscie * pole) / (Math.PI * d2 + pole);
    }
  }
  return suma;
}

const iloczyn = (a: Punkt3, b: Punkt3): Punkt3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
