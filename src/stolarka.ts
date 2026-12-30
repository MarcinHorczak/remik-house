import type { Punkt3 } from "./bryla";

/**
 * Profil stolarki: prostopadłościan z fazą na krawędziach `faza` (m), w układzie elementu: x wzdłuż szerokości
 * od lewej krawędzi, y w górę od dołu, z w głąb (w oknie od płaszczyzny ramy w stronę wnętrza, w skrzydle drzwi
 * od lica przy zawiasach). `element` mówi, czy to rama, czy szyba.
 */
export interface Profil {
  od: Punkt3;
  do: Punkt3;
  faza: number;
  element: "stolarka" | "szyby";
}

/**
 * Gotowy model okucia o stałym rozmiarze (ADR 0002), w układzie elementu: klamka z rozetą na licu `strona`
 * (1 to lico od +z, −1 od −z), zawias z osią pionową na krawędzi skrzydła.
 */
export interface Okucie {
  model: "klamka" | "zawias";
  polozenie: Punkt3;
  strona: 1 | -1;
}

/** Ościeżnica okna: szerokość profilu w licu i głębokość. */
const OSCIEZNICA = { lico: 0.07, glebokosc: 0.08, faza: 0.006 };
/** Rama skrzydła okna: szerokość w licu, głębokość od płaszczyzny ramy w stronę wnętrza i zakładka na ościeżnicę. */
const RAMA_SKRZYDLA = { lico: 0.06, od: -0.005, do: 0.06, zakladka: 0.01, faza: 0.008 };
/** Szyba zespolona: grubość i jak głęboko wchodzi w ramę skrzydła. */
const SZYBA = { od: 0.012, do: 0.036, wRamie: 0.012 };
/** Drzwi: szerokość ramiaków i wysokość ościeżnicy dolnej, płyciny cofnięte o `plycina` od lica. */
const DRZWI = { ramiak: 0.12, dolny: 0.2, srodkowy: [0.9, 1.1] as const, plycina: 0.008, faza: 0.004, ramaSzklanych: 0.09 };
/** Okucia drzwi: klamka na wysokości 1,0 m, 6 cm od krawędzi z zamkiem; zawiasy 25 cm od góry i dołu i w połowie. */
const OKUCIA = { klamka: 1.0, odKrawedzi: 0.06, zawias: 0.25 };

const profil = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, faza: number, element: Profil["element"] = "stolarka"): Profil => ({
  od: [x0, y0, z0],
  do: [x1, y1, z1],
  faza,
  element,
});

/** Cztery profile prostokątnej ramy w prostokącie (x0, y0)–(x1, y1) o szerokości `lico`, w głębi od z0 do z1. */
function obwod(x0: number, y0: number, x1: number, y1: number, lico: number, z0: number, z1: number, faza: number): Profil[] {
  return [
    profil(x0, y0, z0, x0 + lico, y1, z1, faza),
    profil(x1 - lico, y0, z0, x1, y1, z1, faza),
    profil(x0 + lico, y1 - lico, z0, x1 - lico, y1, z1, faza),
    profil(x0 + lico, y0, z0, x1 - lico, y0 + lico, z1, faza),
  ];
}

/** Ościeżnica okna albo drzwi w otworze `szerokosc` × `wysokosc`, wyśrodkowana na płaszczyźnie ramy (z = 0). */
export function ramaOkna(szerokosc: number, wysokosc: number): Profil[] {
  const { lico, glebokosc, faza } = OSCIEZNICA;
  return obwod(0, 0, szerokosc, wysokosc, lico, -glebokosc / 2, glebokosc / 2, faza);
}

/**
 * Skrzydło okna w ościeżnicy otworu `szerokosc` × `wysokosc`: rama skrzydła na zakładkę, szyba w niej i klamka
 * od wnętrza przy prawej krawędzi, w połowie wysokości. Okna się nie otwierają, ale wyglądają jak rozwierne.
 */
export function skrzydloOkna(szerokosc: number, wysokosc: number): { czesci: Profil[]; okucia: Okucie[] } {
  const { lico: o } = OSCIEZNICA;
  const s = RAMA_SKRZYDLA;
  const [x0, y0, x1, y1] = [o - s.zakladka, o - s.zakladka, szerokosc - o + s.zakladka, wysokosc - o + s.zakladka];
  const w = s.lico - SZYBA.wRamie;
  return {
    czesci: [
      ...obwod(x0, y0, x1, y1, s.lico, s.od, s.do, s.faza),
      profil(x0 + w, y0 + w, SZYBA.od, x1 - w, y1 - w, SZYBA.do, 0, "szyby"),
    ],
    okucia: [{ model: "klamka", polozenie: [x1 - s.lico / 2, wysokosc / 2, s.do], strona: 1 }],
  };
}

/**
 * Skrzydło drzwi `szerokosc` × `wysokosc` × `grubosc` w układzie: x od krawędzi z zawiasami (0) do krawędzi z zamkiem,
 * z od lica przy zawiasach. Pełne ma ramiaki i dwie płyciny po obu stronach, szklane ramę i szybę. Klamki są po obu
 * stronach, zawiasy na krawędzi x = 0; okucia nie zależą od szerokości skrzydła.
 */
export function skrzydloDrzwi(
  szerokosc: number,
  wysokosc: number,
  grubosc: number,
  rodzaj: "pelne" | "szklane",
): { czesci: Profil[]; okucia: Okucie[] } {
  const okucia: Okucie[] = [
    { model: "klamka", polozenie: [szerokosc - OKUCIA.odKrawedzi, OKUCIA.klamka, grubosc], strona: 1 },
    { model: "klamka", polozenie: [szerokosc - OKUCIA.odKrawedzi, OKUCIA.klamka, 0], strona: -1 },
    ...[OKUCIA.zawias, wysokosc / 2, wysokosc - OKUCIA.zawias].map((y): Okucie => ({ model: "zawias", polozenie: [0, y, 0], strona: -1 })),
  ];
  if (rodzaj === "szklane") {
    const r = DRZWI.ramaSzklanych;
    return {
      czesci: [
        ...obwod(0, 0, szerokosc, wysokosc, r, 0, grubosc, DRZWI.faza),
        profil(r - 0.012, r - 0.012, grubosc / 2 - 0.012, szerokosc - r + 0.012, wysokosc - r + 0.012, grubosc / 2 + 0.012, 0, "szyby"),
      ],
      okucia,
    };
  }
  const { ramiak: r, dolny, srodkowy, plycina: p, faza } = DRZWI;
  // Rdzeń skrzydła cofnięty o głębokość płyciny, a na nim po obu stronach ramiaki: płyciny to odsłonięty rdzeń.
  const lico = (z0: number, z1: number) => [
    profil(0, 0, z0, r, wysokosc, z1, faza),
    profil(szerokosc - r, 0, z0, szerokosc, wysokosc, z1, faza),
    profil(r, 0, z0, szerokosc - r, dolny, z1, faza),
    profil(r, srodkowy[0], z0, szerokosc - r, srodkowy[1], z1, faza),
    profil(r, wysokosc - r, z0, szerokosc - r, wysokosc, z1, faza),
  ];
  return {
    czesci: [profil(0, 0, p, szerokosc, wysokosc, grubosc - p, 0), ...lico(0, p), ...lico(grubosc - p, grubosc)],
    okucia,
  };
}
