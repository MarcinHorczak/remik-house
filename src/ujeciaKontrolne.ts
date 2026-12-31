import type { Punkt3 } from "./bryla";
import type { Przekroj, Tryb } from "./tryby";

/**
 * Ujęcie kontrolne: stałe ujęcie Modelu do zrzutów, którymi sprawdza się, że refaktor nie zmienia obrazu.
 * Kamera jest w układzie domu (x na wschód, z na południe, y w górę od ±0,00); `"start"` to Widok startowy,
 * a `"zGory"` to Widok z góry na kondygnację Przekroju. `minuty` to godzina Słońca, dzień zostaje z parametrów.
 * Tylko do pracy nad kodem: strona dla Klienta ich nie używa.
 */
export interface UjecieKontrolne {
  nazwa: string;
  tryb: Tryb;
  kamera: { miejsce: Punkt3; cel: Punkt3 } | "start" | "zGory";
  przekroj: Przekroj;
  minuty?: number;
}

/** Szerokość i wysokość zrzutu w pikselach, niezależnie od okna przeglądarki. */
export const ROZMIAR_ZRZUTU = { szerokosc: 960, wysokosc: 600 } as const;

export const UJECIA_KONTROLNE: readonly UjecieKontrolne[] = [
  { nazwa: "start", tryb: "orbita", kamera: "start", przekroj: "calosc" },
  { nazwa: "salon", tryb: "spacer", kamera: { miejsce: [5, 1.65, 2.8], cel: [0, 1.2, 0] }, przekroj: "calosc" },
  { nazwa: "kuchnia", tryb: "spacer", kamera: { miejsce: [1.2, 1.65, 1.8], cel: [4.5, 0.9, -2.6] }, przekroj: "calosc" },
  { nazwa: "piec", tryb: "spacer", kamera: { miejsce: [5.2, 1.65, -0.3], cel: [2.6, 0.6, -1.1] }, przekroj: "calosc" },
  { nazwa: "biblioteczka", tryb: "spacer", kamera: { miejsce: [4.6, 4.65, 0.6], cel: [3.2, 3.9, -3] }, przekroj: "calosc" },
  { nazwa: "z-gory-parter", tryb: "orbita", kamera: "zGory", przekroj: "parter" },
  { nazwa: "noc", tryb: "spacer", kamera: { miejsce: [5, 1.65, 2.8], cel: [0, 1.2, 0] }, przekroj: "calosc", minuty: 22 * 60 + 30 },
];
