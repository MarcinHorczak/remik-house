import type { Punkt3 } from "../bryla";
import { wczytajPrzelacznik, wczytajPunkt } from "../parametry/czytnik";
import type { PunktRzutu } from "../tarasy";
import { wpisWystroju } from "./wspolne";
import { zaokraglij } from "../zaokraglanie";

/**
 * Gotowy model z public/wystroj (CC0, ADR 0002) postawiony środkiem podstawy w `miejsce`, `nad` m nad podłogą,
 * przeskalowany proporcjonalnie do wysokości `wysokosc` i obrócony o `obrot` stopni w lewo (patrząc z góry).
 * Z `swiatlo` świeci po zmroku jak lampa. Model stojący na podłodze jest przeszkodą w Spacerze.
 */
export const model = wpisWystroju({
  wczytaj: (c, s, opis, nazwa) => ({
    nazwa,
    rodzaj: "model" as const,
    model: c.napis(`${s}.model`),
    miejsce: wczytajPunkt(c, `${s}.miejsce`),
    nad: c.jest(`${s}.nad`) ? c.liczba(`${s}.nad`, "nieujemna", opis) : 0,
    wysokosc: c.liczba(`${s}.wysokosc`, "dodatnia", opis),
    obrot: c.jest(`${s}.obrot`) ? c.liczba(`${s}.obrot`, "nieujemna", opis) : 0,
    swiatlo: wczytajPrzelacznik(c, `${s}.swiatlo`, opis),
  }),
  zbuduj: (e, k) => {
    const rozmiar = k.rozmiary[e.model];
    if (!rozmiar) throw new Error(`Wystrój „${e.nazwa}” wskazuje model „${e.model}”, którego nie ma.`);
    const [x, z] = k.naRzut(e.miejsce);
    const skala = e.wysokosc / rozmiar[1];
    const obrot = (e.obrot * Math.PI) / 180;
    const [a, b] = [(rozmiar[0] * skala) / 2, (rozmiar[2] * skala) / 2];
    // Obrót o kąt θ wokół osi y (jak w three.js) przenosi (u, w) na (u cos θ + w sin θ, −u sin θ + w cos θ).
    const obrys = (
      [
        [-a, -b],
        [a, -b],
        [a, b],
        [-a, b],
      ] as const
    ).map(([u, w]): PunktRzutu => [zaokraglij(x + u * Math.cos(obrot) + w * Math.sin(obrot)), zaokraglij(z - u * Math.sin(obrot) + w * Math.cos(obrot))]);
    k.sprawdz(obrys, e.nad + e.wysokosc);
    return {
      ...k.pusty,
      model: { nazwa: e.model, polozenie: [zaokraglij(x), zaokraglij(k.poziom + e.nad), zaokraglij(z)], skala, obrot },
      ...(e.nad === 0 ? { przeszkoda: k.naPodlodze(obrys, e.wysokosc) } : {}),
      ...(e.swiatlo ? { swiatlo: [zaokraglij(x), zaokraglij(k.poziom + e.nad + 0.85 * e.wysokosc), zaokraglij(z)] as Punkt3 } : {}),
    };
  },
});
