/**
 * Styl frontów kuchni: wymiary frontów, szczelin, blatu i listew, z których powstają szafki. Inny styl kuchni to osobny
 * obiekt obok `VERDI`; styl nie jest parametrem, dopóki Klient nie poprosi o inną kuchnię.
 */
export interface StylFrontow {
  /** Grubość frontu, cofnięcie płyciny od lica, szerokość ramki frontu i drobnego profilu między ramką a płyciną. */
  front: { grubosc: number; plycina: number; ramka: number; profil: number };
  /** Odstęp między frontami. */
  szczelina: number;
  /** Blat wystaje przed fronty dolnych szafek. */
  wystepBlatu: number;
  /** Listwa wieńcząca u góry szafek: wysokość i wysunięcie przed fronty. */
  listwa: { wysokosc: number; wysuniecie: number };
  /** Cokół cofnięty od lica frontów. */
  cofniecieCokolu: number;
  /** Okładzina nad blatem: grubość deski na ścianie. */
  okladzina: number;
}

/** Kuchnia w stylu BRW Verdi (Uwaga Klienta): fronty z frezowaną ramką, dębowy blat, listwa wieńcząca i okładzina. */
export const VERDI: StylFrontow = {
  front: { grubosc: 0.019, plycina: 0.006, ramka: 0.065, profil: 0.008 },
  szczelina: 0.003,
  wystepBlatu: 0.02,
  listwa: { wysokosc: 0.06, wysuniecie: 0.02 },
  cofniecieCokolu: 0.05,
  okladzina: 0.012,
};
