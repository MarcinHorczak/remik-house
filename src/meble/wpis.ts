import type { Punkt3, Rura } from "../bryla";
import type { Czytnik } from "../parametry/czytnik";
import type { CzescWnetrza } from "../parter";
import type { GeometriaMebla } from "./geometria";

/**
 * Wpis rejestru mebli: jak wczytać mebel danego rodzaju z parametrów i jak zbudować jego bryłę.
 * Materiały są wspólne dla wszystkich rodzajów (`wyglad.elementy`); wpis tylko wskazuje elementy swoich części.
 */
export interface WpisMebla<D extends object = object> {
  /** Mebel ma oparcie, wezgłowie, zbiornik albo rurę do komina po stronie `tyl`, więc `tyl` jest wymagany. */
  zTylem?: boolean;
  /** Nazwa rodzaju, gdy może on stać tylko na parterze (np. Piec kuchenny, którego rura trafia w komin parteru). */
  tylkoParter?: string;
  /** Parametry tylko tego rodzaju, czytane po wspólnych (`nazwa`, `rodzaj`, `od`, `do`, `tyl`, `wysokosc`). */
  wczytaj?: (c: Czytnik, s: string, opis: string) => D;
  /** Części bryły w prostokącie mebla, od podłogi kondygnacji. */
  czesci(g: GeometriaMebla): CzescWnetrza[];
  /** Rura z mebla do trzonu komina (`komin`: od i do trzonu w układzie domu); rzuca błąd, gdy nie trafia w komin. */
  rura?(g: GeometriaMebla, komin: { od: Punkt3; do: Punkt3 }): Rura;
}
