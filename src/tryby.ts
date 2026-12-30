import type { Punkt3 } from "./bryla";

/** Tryb oglądania Modelu. */
export type Tryb = "orbita" | "spacer";

/** Tryby w kolejności przełącznika, z nazwami na ekranie. */
export const TRYBY: readonly { tryb: Tryb; nazwa: string }[] = [
  { tryb: "orbita", nazwa: "Orbita" },
  { tryb: "spacer", nazwa: "Spacer" },
];

/** Ustawienia OrbitControls w Orbicie; w Spacerze kamera chodzi po terenie (zobacz spacer.ts). */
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

/** Orbita obraca, przybliża i przesuwa kamerę wokół celu, ale nie schodzi pod jego horyzont. */
export const STEROWANIE_ORBITY: Sterowanie = {
  enableZoom: true,
  enablePan: true,
  rotateSpeed: 1,
  minDistance: 3,
  maxDistance: 500,
  minPolarAngle: 0,
  maxPolarAngle: Math.PI / 2 - 0.02,
};

/**
 * Cel Orbity po powrocie ze Spaceru z okiem w `miejsce`: środek domu, a gdy oko jest niżej, punkt nad środkiem obrysu
 * tak nisko, żeby kamera patrzyła na niego lekko w dół. Inaczej Orbita, która nie schodzi pod horyzont celu,
 * podniosłaby kamerę skokiem zaraz po przylocie.
 */
export function celOrbity(miejsce: Punkt3): Punkt3 {
  const wPoziomie = Math.hypot(miejsce[0] - SRODEK_DOMU[0], miejsce[2] - SRODEK_DOMU[2]);
  return [SRODEK_DOMU[0], Math.min(SRODEK_DOMU[1], miejsce[1] - wPoziomie * Math.tan(W_DOL_NA_CEL)), SRODEK_DOMU[2]];
}
