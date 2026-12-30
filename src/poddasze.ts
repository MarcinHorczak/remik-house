import { geometriaDachu, otworyOkienDachowych, pasyZOtworami, pryzmaPasa, type Belka, type Bryla, type Prostopadloscian, type Pryzma } from "./bryla";
import type { Parametry } from "./parametry";
import { otworSchodow, wnetrze, wokolSchodow, wRzucie, type Kondygnacja, type Wnetrze } from "./parter";
import { NAJNIZSZY_STROP, type Przeszkoda, type Skos } from "./spacer";

/** Wnętrza poddasza w układzie lokalnym bryły (x na wschód, z na południe, y w górę od ±0,00). */
export interface Poddasze extends Wnetrze {
  /** Podłoga poddasza nad ±0,00: wierzch stropu nad parterem. */
  poziom: number;
  /** Deski podłogi na stropie, z otworem nad schodami. */
  podloga: Prostopadloscian[];
  /** Ścianka między biegami schodów, od ±0,00 do wierzchu barierki. */
  sciankaSchodow: Prostopadloscian;
  /** Barierka przy otworze schodów nad biegiem wschodnim. */
  barierki: Prostopadloscian[];
  /** Deski pod połaciami od ścianek kolankowych do kalenicy, z otworami na okna dachowe. */
  obicie: Pryzma[];
  /** Tynk nad ścianką kolankową, od jej wierzchu do obicia, wzdłuż obu ścian podłużnych. */
  kliny: Pryzma[];
  /** Odsłonięte krokwie pod obiciem; nie ma ich na oknach dachowych ani na kominie. */
  krokwie: Belka[];
  /** Jętki łączące pary krokwi. */
  jetki: Belka[];
  /** Spód krokwi nad obiema połowami poddasza: pod skosy niższe niż ok. 1,6 m nie wchodzi się w Spacerze. */
  skosy: Skos[];
}

const zaokraglij = (x: number) => Math.round(x * 1e4) / 1e4;
const EPS = 1e-6;

/**
 * Poddasze z parametrów: ściany działowe aż pod obicie skosów, drzwi, meble, podłoga, barierka przy schodach oraz skosy
 * z obiciem, krokwiami i jętkami. Rzuca błąd z nazwą elementu, który nie mieści się w domu albo pod skosem.
 */
export function poddasze(p: Parametry, b: Bryla): Poddasze {
  const { obicie: grubosc, krokwie: k, jetki: j } = p.poddasze.skosy;
  const dach = geometriaDachu(p);
  const poziom = p.parter.wysokoscWSwietle + p.strop.grubosc;
  const [X, Z] = [p.obrys.dlugosc / 2 - p.sciany.grubosc, p.obrys.szerokosc / 2 - p.sciany.grubosc];
  const pol = p.obrys.szerokosc / 2;
  const naPionie = (d: number) => d / dach.cos;
  /** Spód obicia nad ±0,00. */
  const podObiciem = (z: number) => dach.spod(z) - naPionie(grubosc);
  /** Spód krokwi nad ±0,00. */
  const podKrokwiami = (z: number) => podObiciem(z) - naPionie(k.przekroj);

  const w = wnetrze(p, p.poddasze, kondygnacjaPoddasza(p));

  // Schody: ścianka między biegami i barierka nad biegiem wschodnim (bieg zachodni prowadzi na poddasze).
  const [x0, z0, x1, z1] = otworSchodow(p);
  const px = (x0 + x1) / 2;
  const pz = z1 - (x1 - x0) / 2;
  const { wysokosc: wysBarierki, grubosc: g } = p.poddasze.barierka;
  const wierzchBarierki = poziom + wysBarierki;
  const sciankaSchodow = bryla3(px - g / 2, 0, z0, px + g / 2, wierzchBarierki, pz);
  const barierki = [bryla3(px, poziom, z0 - g, x1, wierzchBarierki, z0)];

  const obicie = ([-1, 1] as const).flatMap((strona) =>
    pasyZOtworami(-X, X, 0, Z, otworyOkienDachowych(p, strona)).map((pas) => pryzmaPasa(pas, strona, dach.spod, naPionie(grubosc), -naPionie(grubosc))),
  );
  const kliny = ([-1, 1] as const).map(
    (strona): Pryzma => ({
      dlugosc: 2 * X,
      przekroj: [
        [strona * Z, dach.wierzchSciany],
        [strona * pol, dach.wierzchSciany],
        [strona * Z, zaokraglij(podObiciem(Z))],
      ],
    }),
  );

  // Krokwie w równych odstępach przez całe poddasze, bez tych, które trafiają w okno dachowe albo w komin.
  const odstepy = Math.ceil((2 * X - k.przekroj) / k.maksRozstaw - EPS);
  const xKrokwi = Array.from({ length: odstepy + 1 }, (_, i) => -X + k.przekroj / 2 + (i * (2 * X - k.przekroj)) / odstepy);
  const zajete = (strona: 1 | -1) => [
    ...otworyOkienDachowych(p, strona).map(({ x0, x1 }) => [x0, x1] as const),
    ...(strona === -1 ? [[b.komin.od[0], b.komin.do[0]] as const] : []),
  ];
  const wolna = (x: number, strona: 1 | -1) =>
    zajete(strona).every(([a, c]) => x + k.przekroj / 2 <= a + EPS || x - k.przekroj / 2 >= c - EPS);
  const osKrokwi = (z: number) => podObiciem(z) - naPionie(k.przekroj / 2);
  const krokwie = xKrokwi.flatMap((x) =>
    ([-1, 1] as const)
      .filter((strona) => wolna(x, strona))
      .map((strona): Belka => ({ od: punkt(x, osKrokwi(Z), strona * Z), do: punkt(x, osKrokwi(0), 0), przekroj: k.przekroj })),
  );

  if (j.nadPodloga < NAJNIZSZY_STROP) {
    throw new Error(`Parametr poddasze.skosy.jetki.nadPodloga musi być co najmniej ${NAJNIZSZY_STROP} m, żeby pod jętkami dało się przejść.`);
  }
  const spodJetki = poziom + j.nadPodloga;
  // Jętka kończy się tam, gdzie spód krokwi schodzi do jej spodu.
  const zJetki = (podKrokwiami(0) - spodJetki) / dach.tg;
  if (zJetki <= j.przekroj) throw new Error("Parametr poddasze.skosy.jetki.nadPodloga umieszcza jętki nad kalenicą.");
  const jetki = xKrokwi
    .filter((x) => wolna(x, -1) && wolna(x, 1))
    .map((x): Belka => {
      const y = spodJetki + j.przekroj / 2;
      return { od: punkt(x, y, -zJetki), do: punkt(x, y, zJetki), przekroj: j.przekroj };
    });

  const spodKrokwiWKalenicy = zaokraglij(podKrokwiami(0));
  const tg = zaokraglij(dach.tg);
  const polowa = (za: number, zb: number) => [
    [zaokraglij(-X), zaokraglij(za)],
    [zaokraglij(X), zaokraglij(za)],
    [zaokraglij(X), zaokraglij(zb)],
    [zaokraglij(-X), zaokraglij(zb)],
  ] as [number, number][];
  const skosy: Skos[] = [
    { obrys: polowa(-Z, 0), spod: [spodKrokwiWKalenicy, 0, tg] },
    { obrys: polowa(0, Z), spod: [spodKrokwiWKalenicy, 0, -tg] },
  ];

  const scianyWRzucie: Przeszkoda[] = [
    ...w.scianyWRzucie,
    ...[sciankaSchodow, ...barierki].map((s) => ({ obrys: wRzucie(s), dol: s.od[1], gora: s.do[1] })),
  ];

  return {
    ...w,
    scianyWRzucie,
    poziom,
    podloga: wokolSchodow(p, poziom, poziom + 0.01),
    sciankaSchodow,
    barierki,
    obicie,
    kliny,
    krokwie,
    jetki,
    skosy,
  };
}

/** Poddasze jako kondygnacja: podłoga na wierzchu stropu, a nad nią obicie skosów. */
export function kondygnacjaPoddasza(p: Parametry): Kondygnacja {
  const dach = geometriaDachu(p);
  const poziom = p.parter.wysokoscWSwietle + p.strop.grubosc;
  const obicie = p.poddasze.skosy.obicie / dach.cos;
  return { poziom, wysokosc: (z) => dach.spod(z) - obicie - poziom, sufit: "skosem" };
}

const punkt = (x: number, y: number, z: number): [number, number, number] => [zaokraglij(x), zaokraglij(y), zaokraglij(z)];
const bryla3 = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Prostopadloscian => ({
  od: punkt(x0, y0, z0),
  do: punkt(x1, y1, z1),
});
