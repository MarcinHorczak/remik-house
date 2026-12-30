import type { Punkt3 } from "./bryla";
import type { Ujecie } from "./widok";

/** Tryb oglądania Modelu. */
export type Tryb = "orbita" | "punkty" | "spacer";
/** Tryby, w których kamerą steruje OrbitControls; w Spacerze kamera chodzi po terenie (zobacz spacer.ts). */
export type TrybOrbitControls = Exclude<Tryb, "spacer">;

/** Tryby w kolejności przełącznika, z nazwami na ekranie. */
export const TRYBY: readonly { tryb: Tryb; nazwa: string }[] = [
  { tryb: "orbita", nazwa: "Orbita" },
  { tryb: "punkty", nazwa: "Punkty widokowe" },
  { tryb: "spacer", nazwa: "Spacer" },
];

/** Ustawienia OrbitControls, które zmieniają się z trybem. */
export interface Sterowanie {
  enableZoom: boolean;
  enablePan: boolean;
  rotateSpeed: number;
  minDistance: number;
  maxDistance: number;
  minPolarAngle: number;
  maxPolarAngle: number;
}

/** Punkt, wokół którego obraca się Orbita: środek obrysu domu, mniej więcej w połowie jego wysokości. */
export const SRODEK_DOMU: Punkt3 = [0, 3, 0];

/** Najmniejszy kąt, o jaki kamera w Orbicie patrzy w dół na cel, w radianach; trochę większy niż zapas w maxPolarAngle. */
const W_DOL_NA_CEL = 0.03;

/** Odległość punktu, wokół którego obraca się kamera w Punkcie widokowym, w metrach. */
const PRZED_OKIEM = 0.01;

/**
 * Orbita obraca, przybliża i przesuwa kamerę wokół celu. W Punktach widokowych kamera stoi w miejscu
 * i tylko się rozgląda: obraca się wokół punktu tuż przed okiem, a przeciągnięcie przesuwa widok razem z palcem.
 */
export function sterowanieWTrybie(tryb: TrybOrbitControls): Sterowanie {
  if (tryb === "orbita") {
    return {
      enableZoom: true,
      enablePan: true,
      rotateSpeed: 1,
      minDistance: 3,
      maxDistance: 500,
      minPolarAngle: 0,
      maxPolarAngle: Math.PI / 2 - 0.02,
    };
  }
  return {
    enableZoom: false,
    enablePan: false,
    rotateSpeed: -0.5,
    minDistance: PRZED_OKIEM / 2,
    maxDistance: PRZED_OKIEM * 2,
    minPolarAngle: 0.15,
    maxPolarAngle: Math.PI - 0.15,
  };
}

/** Punkt, wokół którego obraca się kamera w danym trybie, gdy stoi w ujęciu `u`. */
export function celSterowania(tryb: TrybOrbitControls, { miejsce, cel }: Ujecie): Punkt3 {
  if (tryb === "orbita") return cel;
  const kierunek = [cel[0] - miejsce[0], cel[1] - miejsce[1], cel[2] - miejsce[2]] as const;
  const dlugosc = Math.hypot(...kierunek);
  // Gdy cel jest w samym oku, kamera patrzy przed siebie wzdłuż osi −z.
  if (dlugosc === 0) return [miejsce[0], miejsce[1], miejsce[2] - PRZED_OKIEM];
  return [
    miejsce[0] + (kierunek[0] / dlugosc) * PRZED_OKIEM,
    miejsce[1] + (kierunek[1] / dlugosc) * PRZED_OKIEM,
    miejsce[2] + (kierunek[2] / dlugosc) * PRZED_OKIEM,
  ];
}

/**
 * Cel Orbity po powrocie z ujęcia z okiem w `miejsce`: środek domu, a gdy oko jest niżej, punkt nad środkiem obrysu
 * tak nisko, żeby kamera patrzyła na niego lekko w dół. Inaczej Orbita, która nie schodzi pod horyzont celu,
 * podniosłaby kamerę skokiem zaraz po przylocie.
 */
export function celOrbity(miejsce: Punkt3): Punkt3 {
  const wPoziomie = Math.hypot(miejsce[0] - SRODEK_DOMU[0], miejsce[2] - SRODEK_DOMU[2]);
  return [SRODEK_DOMU[0], Math.min(SRODEK_DOMU[1], miejsce[1] - wPoziomie * Math.tan(W_DOL_NA_CEL)), SRODEK_DOMU[2]];
}
