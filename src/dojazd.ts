import type { Punkt3 } from "./bryla";
import { wysokoscTerenu, type Okolica, type Punkt2180 } from "./okolica";
import type { Parametry } from "./parametry";
import type { Posadowienie } from "./posadowienie";

/**
 * Dojazd jako pas na terenie: przekroje poprzeczne co najwyżej `KROK` m wzdłuż osi przebiegu z zaokrąglonymi narożnikami.
 * Każdy przekrój to punkty od lewej do prawej krawędzi (patrząc od ul. Długiej), [x, y, z] w układzie domu
 * jak w bryle, z y w metrach od ±0,00 parteru.
 */
export interface PasDojazdu {
  przekroje: Punkt3[][];
}

/** Odstęp przekrojów i punktów w przekroju, w metrach: gęściej niż siatka terenu co 1 m. */
const KROK = 0.5;
/** Wzniesienie nawierzchni nad terenem, żeby nie migotała z terenem pod spodem. */
const NAD_TERENEM = 0.06;

/**
 * Oś Dojazdu w PL-1992: `przebieg` z narożnikami zaokrąglonymi łukami, z punktami co najwyżej `KROK` m od siebie.
 * Każdy punkt osi to środek jednego przekroju pasa. Rzuca błąd, gdy odcinek jest za krótki na łuk,
 * przy którym wewnętrzna krawędź drogi by się zawinęła.
 */
export function osDojazdu({ szerokosc, przebieg, promienLuku }: Parametry["dojazd"]): Punkt2180[] {
  const bezPowtorzen = przebieg.filter((punkt, i) => i === 0 || odleglosc(przebieg[i - 1]!, punkt) > 1e-6);
  return zageszczona(zaokraglona(bezPowtorzen, promienLuku, szerokosc / 2));
}

/** Pas Dojazdu wzdłuż osi z `osDojazdu`, położony na terenie z wyrównaniem pod domem. */
export function dojazd(parametry: Parametry["dojazd"], o: Okolica, d: Posadowienie): PasDojazdu {
  const { szerokosc } = parametry;
  // Krawędzie to łamane równoległe do gęsto próbkowanej osi, a przekrój łączy odpowiadające sobie punkty obu krawędzi.
  const os = osDojazdu(parametry);
  const lewa = rownolegla(os, -szerokosc / 2);
  const prawa = rownolegla(os, szerokosc / 2);
  const naPrzekroj = Math.max(2, Math.ceil(szerokosc / KROK) + 1);
  const przekroje = os.map((_, i) =>
    Array.from({ length: naPrzekroj }, (_, j): Punkt3 => {
      const swiat = miedzy(lewa[i]!, prawa[i]!, j / (naPrzekroj - 1));
      const [x, z] = d.zeSwiata(swiat);
      return [x, wysokoscTerenu(o, swiat, d.teren) - d.poziomZero + NAD_TERENEM, z];
    }),
  );
  return { przekroje };
}

const miedzy = (a: Punkt2180, b: Punkt2180, t: number): Punkt2180 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const odleglosc = (a: Punkt2180, b: Punkt2180) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/**
 * Łamana z każdym wewnętrznym wierzchołkiem zastąpionym łukiem o promieniu `promien`, stycznym do obu odcinków.
 * Gdy odcinek jest za krótki, łuk jest ciaśniejszy: zajmuje najwyżej połowę odcinka między dwoma łukami
 * albo cały odcinek prowadzący do końca przebiegu. Rzuca błąd, gdy łuk musiałby być ciaśniejszy niż `minPromien`.
 */
function zaokraglona(lamana: Punkt2180[], promien: number, minPromien: number): Punkt2180[] {
  const wynik: Punkt2180[] = [lamana[0]!];
  for (let i = 1; i < lamana.length - 1; i++) {
    const [a, v, b] = [lamana[i - 1]!, lamana[i]!, lamana[i + 1]!];
    const [doA, doB] = [odleglosc(v, a), odleglosc(v, b)];
    const [ua, ub]: [Punkt2180, Punkt2180] = [
      [(a[0] - v[0]) / doA, (a[1] - v[1]) / doA],
      [(b[0] - v[0]) / doB, (b[1] - v[1]) / doB],
    ];
    // Kąt między odcinkami w wierzchołku; przy prostej (π) łuk nie jest potrzebny.
    const kat = Math.acos(Math.min(1, Math.max(-1, ua[0] * ub[0] + ua[1] * ub[1])));
    if (Math.PI - kat < 1e-6) {
      wynik.push(v);
      continue;
    }
    const styczna = Math.min(
      promien / Math.tan(kat / 2),
      doA * (i === 1 ? 1 : 0.5),
      doB * (i === lamana.length - 2 ? 1 : 0.5),
    );
    const r = styczna * Math.tan(kat / 2);
    if (r < minPromien - 1e-6) {
      throw new Error(
        `Odcinki dojazd.przebieg przy punkcie ${i} są za krótkie na skręt: łuk miałby promień ${r.toFixed(2)} m, ` +
          `a musi mieć co najmniej połowę szerokości drogi (${minPromien} m); wydłuż je albo zmniejsz skręt`,
      );
    }
    const [p, q]: [Punkt2180, Punkt2180] = [
      [v[0] + ua[0] * styczna, v[1] + ua[1] * styczna],
      [v[0] + ub[0] * styczna, v[1] + ub[1] * styczna],
    ];
    // Środek łuku leży na dwusiecznej kąta, w odległości r od obu odcinków.
    const [dx, dy] = [ua[0] + ub[0], ua[1] + ub[1]];
    const dl = Math.hypot(dx, dy);
    const odWierzcholka = r / Math.sin(kat / 2);
    const srodek: Punkt2180 = [v[0] + (dx / dl) * odWierzcholka, v[1] + (dy / dl) * odWierzcholka];
    const [kp, kq] = [Math.atan2(p[1] - srodek[1], p[0] - srodek[0]), Math.atan2(q[1] - srodek[1], q[0] - srodek[0])];
    let rozpiecie = kq - kp;
    if (rozpiecie > Math.PI) rozpiecie -= 2 * Math.PI;
    if (rozpiecie < -Math.PI) rozpiecie += 2 * Math.PI;
    const kroki = Math.max(1, Math.ceil((Math.abs(rozpiecie) * r) / KROK));
    for (let k = 0; k <= kroki; k++) {
      const t = kp + (rozpiecie * k) / kroki;
      wynik.push([srodek[0] + r * Math.cos(t), srodek[1] + r * Math.sin(t)]);
    }
  }
  wynik.push(lamana.at(-1)!);
  return wynik;
}

/** Punkty łamanej z dodanymi pośrednimi, tak że kolejne są nie dalej niż `KROK` od siebie. */
function zageszczona(lamana: Punkt2180[]): Punkt2180[] {
  const wynik: Punkt2180[] = [lamana[0]!];
  for (let i = 1; i < lamana.length; i++) {
    const [a, b] = [lamana[i - 1]!, lamana[i]!];
    // Łuk zajmujący cały odcinek zaczyna się albo kończy w jego końcu; taki sam punkt drugi raz jest pomijany.
    const odcinki = Math.ceil(odleglosc(a, b) / KROK - 1e-9);
    for (let s = 1; s <= odcinki; s++) wynik.push(miedzy(a, b, s / odcinki));
  }
  return wynik;
}

/**
 * Łamana równoległa do `lamana` w odległości `odstep` m, dodatniej na prawo od kierunku przebiegu.
 * W załamaniach wierzchołek leży na dwusiecznej, w odległości `odstep` od obu odcinków.
 */
function rownolegla(lamana: Punkt2180[], odstep: number): Punkt2180[] {
  const kierunek = (a: Punkt2180, b: Punkt2180): Punkt2180 => {
    const dlugosc = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [(b[0] - a[0]) / dlugosc, (b[1] - a[1]) / dlugosc];
  };
  // Prostopadła w prawo od kierunku [kx, ky] w układzie wschód–północ.
  const wPrawo = ([kx, ky]: Punkt2180): Punkt2180 => [ky, -kx];
  return lamana.map((punkt, i) => {
    const przed = i > 0 ? wPrawo(kierunek(lamana[i - 1]!, punkt)) : undefined;
    const za = i < lamana.length - 1 ? wPrawo(kierunek(punkt, lamana[i + 1]!)) : undefined;
    let [nx, ny] = (przed && za ? [przed[0] + za[0], przed[1] + za[1]] : (przed ?? za))!;
    const dlugosc = Math.hypot(nx, ny);
    [nx, ny] = [nx / dlugosc, ny / dlugosc];
    // 1 / cos połowy kąta załamania; przy bardzo ostrym zawróceniu ograniczone, żeby wierzchołek nie uciekł daleko.
    const wydluzenie = przed ? 1 / Math.max(0.5, nx * przed[0] + ny * przed[1]) : 1;
    return [punkt[0] + nx * odstep * wydluzenie, punkt[1] + ny * odstep * wydluzenie];
  });
}
