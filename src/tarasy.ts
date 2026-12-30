import type { Belka, Prostopadloscian } from "./bryla";
import type { Parametry, Schody } from "./parametry";

/** Punkt w rzucie poziomym: [x, z] w układzie lokalnym domu. */
export type PunktRzutu = [x: number, z: number];

export interface Taras {
  nazwa: "poludniowy" | "wschodni";
  /** Obrys podestu w rzucie (bez schodków, które wystają do `stopnie.glebokosc` × liczba stopni), np. do usuwania drzew wokół domu i tarasów. */
  obrys: PunktRzutu[];
  /** Podest z desek od wyrównanego terenu do wierzchu. */
  podest: Prostopadloscian;
  /** Stopnie od najwyższego (przy podeście) do najniższego, każdy od terenu w górę. */
  stopnie: Prostopadloscian[];
  zadaszenie?: Zadaszenie;
}

/** Dach jednospadowy na słupach z zastrzałami. */
export interface Zadaszenie {
  /** Płyta dachu: przekrój [x, y] wyciągnięty wzdłuż osi z od `odZ` do `doZ`. */
  dach: { przekroj: [x: number, y: number][]; odZ: number; doZ: number; nachylenie: number };
  slupy: Prostopadloscian[];
  /** Belka na słupach, pod dachem, wzdłuż krawędzi tarasu. */
  oczep: Belka;
  /** Zastrzały od słupa (`od`) do spodu oczepu (`do`). */
  zastrzaly: Belka[];
}

const zaokraglij = (x: number) => Math.round(x * 1e4) / 1e4;

const prostokat = (x0: number, z0: number, x1: number, z1: number): PunktRzutu[] =>
  (
    [
      [x0, z0],
      [x1, z0],
      [x1, z1],
      [x0, z1],
    ] as PunktRzutu[]
  ).map(([x, z]) => [zaokraglij(x), zaokraglij(z)]);

const EPS = 1e-6;

/** Zewnętrzna krawędź podestu, przy której stoją schodki: oś wzdłuż krawędzi i jej zakres. */
interface Krawedz {
  os: "x" | "z";
  od: number;
  do: number;
  /** Położenie krawędzi na drugiej osi; schodki wystają z niej w stronę rosnących wartości. */
  linia: number;
}

/**
 * Tarasy w układzie lokalnym bryły: x na wschód, z na południe, y w górę od ±0,00, środek obrysu domu w (0, 0, 0).
 * `spodDachuPrzySzczycie(z)` to najniższy punkt dachu domu (wiązara albo podbitki) przy szczycie nad punktem z;
 * dach tarasu musi zmieścić się pod nim.
 */
export function tarasy(p: Parametry, spodDachuPrzySzczycie: (z: number) => number): Taras[] {
  const polDlugosci = p.obrys.dlugosc / 2;
  const polSzerokosci = p.obrys.szerokosc / 2;
  const { poludniowy, wschodni } = p.tarasy;
  const wschodniaKrawedz = polDlugosci + wschodni.szerokosc;
  const teren = -p.parter.nadTerenem;
  const wierzch = teren + p.tarasy.wysokoscPodestu;

  if (wschodni.dlugosc > p.obrys.szerokosc + EPS) {
    throw new Error(`Parametr tarasy.wschodni.dlugosc (${wschodni.dlugosc} m) nie może być większy niż szczyt (${p.obrys.szerokosc} m).`);
  }
  if (poludniowy.odNaroznikaZachodniego >= p.obrys.dlugosc + wschodni.szerokosc - EPS) {
    throw new Error(
      `Parametr tarasy.poludniowy.odNaroznikaZachodniego (${poludniowy.odNaroznikaZachodniego} m) musi być mniejszy niż długość domu z tarasem wschodnim (${zaokraglij(p.obrys.dlugosc + wschodni.szerokosc)} m).`,
    );
  }

  // Równe podniesienia nie wyższe niż maksWysokosc; ostatnie prowadzi na podest.
  const podniesienia = Math.ceil(p.tarasy.wysokoscPodestu / p.tarasy.stopnie.maksWysokosc - EPS);
  const podniesienie = p.tarasy.wysokoscPodestu / podniesienia;

  const podest = (x0: number, z0: number, x1: number, z1: number) => ({
    obrys: prostokat(x0, z0, x1, z1),
    podest: {
      od: [zaokraglij(x0), zaokraglij(teren), zaokraglij(z0)],
      do: [zaokraglij(x1), zaokraglij(wierzch), zaokraglij(z1)],
    } as Prostopadloscian,
  });

  const stopnie = (nazwa: string, schody: Schody, poczatekOsi: number, k: Krawedz): Prostopadloscian[] => {
    const srodek = poczatekOsi + schody.srodek;
    const [a, b] = [srodek - schody.szerokosc / 2, srodek + schody.szerokosc / 2];
    if (a < k.od - EPS || b > k.do + EPS) {
      throw new Error(
        `Parametr tarasy.${nazwa}.schody umieszcza schodki poza krawędzią tarasu: zajmują ${zaokraglij(a - poczatekOsi)}–${zaokraglij(b - poczatekOsi)} m, a krawędź ma ${zaokraglij(k.od - poczatekOsi)}–${zaokraglij(k.do - poczatekOsi)} m.`,
      );
    }
    return Array.from({ length: podniesienia - 1 }, (_, i) => {
      const glebokosc = (i + 1) * p.tarasy.stopnie.glebokosc;
      const [c, d] = [k.linia, k.linia + glebokosc];
      const y = zaokraglij(wierzch - (i + 1) * podniesienie);
      return k.os === "x"
        ? { od: [zaokraglij(a), teren, zaokraglij(c)], do: [zaokraglij(b), y, zaokraglij(d)] }
        : { od: [zaokraglij(c), teren, zaokraglij(a)], do: [zaokraglij(d), y, zaokraglij(b)] };
    });
  };

  const zadaszenie = (): Zadaszenie => {
    const { dach, slupy } = wschodni;
    const kat = (dach.kat * Math.PI) / 180;
    const tg = Math.tan(kat);
    const spod = (x: number) => dach.wysokoscPrzyScianie - (x - polDlugosci) * tg;
    const gruboscWPionie = dach.grubosc / Math.cos(kat);
    const koniec = wschodniaKrawedz + dach.wysieg;

    const b = slupy.przekroj;
    const xSlupa = wschodniaKrawedz - b / 2;
    const wierzchSlupa = spod(wschodniaKrawedz) - b;
    const a = slupy.zastrzal;
    const rozstaw = (wschodni.dlugosc - b) / (slupy.liczba - 1);
    if (wierzchSlupa - a <= wierzch + EPS) {
      throw new Error(
        `Parametry tarasy.wschodni.dach i tarasy.wschodni.slupy dają słupy wysokie na ${zaokraglij(wierzchSlupa - wierzch)} m, za niskie na zastrzały ${a} m.`,
      );
    }
    if (rozstaw < 2 * a - EPS) {
      throw new Error(`Parametr tarasy.wschodni.slupy daje rozstaw słupów ${zaokraglij(rozstaw)} m, za mały na zastrzały ${a} m.`);
    }

    const odZ = z0Wsch - dach.wysieg;
    const doZ = polSzerokosci + dach.wysieg;
    const wierzchPrzyScianie = dach.wysokoscPrzyScianie + gruboscWPionie;
    for (const o of p.otwory.filter((o) => o.sciana === "wschodnia")) {
      const z = [-polSzerokosci + o.srodek - o.szerokosc / 2, -polSzerokosci + o.srodek + o.szerokosc / 2];
      const wZ = z[0]! < doZ - EPS && z[1]! > odZ + EPS;
      const wPionie = o.parapet < wierzchPrzyScianie - EPS && o.parapet + o.wysokosc > dach.wysokoscPrzyScianie + EPS;
      if (wZ && wPionie) {
        throw new Error(`Dach tarasu wschodniego zasłania otwór „${o.nazwa}” w szczycie wschodnim.`);
      }
    }

    // Dach domu przy szczycie opada ku okapom, więc najniżej jest nad skrajnym z dachu tarasu.
    const podDachemDomu = spodDachuPrzySzczycie(Math.max(Math.abs(odZ), Math.abs(doZ)));
    if (wierzchPrzyScianie > podDachemDomu + EPS) {
      throw new Error(
        `Parametr tarasy.wschodni.dach.wysokoscPrzyScianie daje wierzch dachu tarasu na ${zaokraglij(wierzchPrzyScianie)} m, a okap i wiązar szczytu zaczynają się tam na ${zaokraglij(podDachemDomu)} m.`,
      );
    }

    const srodki = Array.from({ length: slupy.liczba }, (_, i) => z0Wsch + b / 2 + i * rozstaw);
    const punkt = (y: number, z: number): [number, number, number] => [zaokraglij(xSlupa), zaokraglij(y), zaokraglij(z)];
    return {
      dach: {
        przekroj: [
          [polDlugosci, spod(polDlugosci)],
          [koniec, spod(koniec)],
          [koniec, spod(koniec) + gruboscWPionie],
          [polDlugosci, wierzchPrzyScianie],
        ].map(([x, y]) => [zaokraglij(x!), zaokraglij(y!)] as [number, number]),
        odZ: zaokraglij(odZ),
        doZ: zaokraglij(doZ),
        nachylenie: dach.kat,
      },
      slupy: srodki.map((z) => ({
        od: [zaokraglij(wschodniaKrawedz - b), zaokraglij(wierzch), zaokraglij(z - b / 2)],
        do: [zaokraglij(wschodniaKrawedz), zaokraglij(wierzchSlupa), zaokraglij(z + b / 2)],
      })),
      oczep: { od: punkt(wierzchSlupa + b / 2, z0Wsch), do: punkt(wierzchSlupa + b / 2, polSzerokosci), przekroj: b },
      zastrzaly: srodki.flatMap((z, i) =>
        [-1, 1]
          .filter((kierunek) => (kierunek < 0 ? i > 0 : i < srodki.length - 1))
          .map((kierunek) => ({ od: punkt(wierzchSlupa - a, z), do: punkt(wierzchSlupa, z + kierunek * a), przekroj: b * 0.7 })),
      ),
    };
  };

  const x0Pd = -polDlugosci + poludniowy.odNaroznikaZachodniego;
  const z1Pd = polSzerokosci + poludniowy.glebokosc;
  const z0Wsch = polSzerokosci - wschodni.dlugosc;

  return [
    {
      nazwa: "poludniowy",
      ...podest(x0Pd, polSzerokosci, wschodniaKrawedz, z1Pd),
      stopnie: stopnie("poludniowy", poludniowy.schody, -polDlugosci, {
        os: "x",
        od: x0Pd,
        do: wschodniaKrawedz,
        linia: z1Pd,
      }),
    },
    {
      nazwa: "wschodni",
      ...podest(polDlugosci, z0Wsch, wschodniaKrawedz, polSzerokosci),
      stopnie: stopnie("wschodni", wschodni.schody, -polSzerokosci, {
        os: "z",
        od: z0Wsch,
        // Przy tarasie południowym krawędź wschodnia biegnie dalej, aż do jego południowego brzegu.
        do: z1Pd,
        linia: wschodniaKrawedz,
      }),
      zadaszenie: zadaszenie(),
    },
  ];
}
