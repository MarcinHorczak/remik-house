import { RODZAJE_WYSTROJU, wczytajElement } from "../wystroj/rejestr";
import { wczytajKolor, type Czytnik } from "./czytnik";

export type { ElementWystrojuParametrow, RodzajWystroju } from "../wystroj/rejestr";

/**
 * Wystrój parteru i poddasza z punktami jak na Rzucie; rodzaje i ich parametry są w rejestrze Wystroju.
 * Grzbiety książek w regałach mają kolory z `grzbietyKsiazek` (#rrggbb).
 */
export function wczytajWystroj(c: Czytnik) {
  const grzbietyKsiazek = c.lista("wystroj.grzbietyKsiazek", (s) => wczytajKolor(c, s));
  if (grzbietyKsiazek.length === 0) throw new Error("Parametr wystroj.grzbietyKsiazek musi mieć co najmniej jeden kolor.");
  const kondygnacja = (k: string) =>
    c.lista(`wystroj.${k}`, (s) => {
      const nazwa = c.napis(`${s}.nazwa`);
      const opis = ` (${nazwa})`;
      return wczytajElement(c.jeden(`${s}.rodzaj`, RODZAJE_WYSTROJU, opis), c, s, opis, nazwa);
    });
  return { grzbietyKsiazek, parter: kondygnacja("parter"), poddasze: kondygnacja("poddasze") };
}
