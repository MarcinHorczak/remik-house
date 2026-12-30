import { inflateSync } from "node:zlib";

/** Obraz RGB: `piksele[(w * szerokosc + k) * 3 + kanał]`, wiersze od góry. */
export interface ObrazRgb {
  szerokosc: number;
  wysokosc: number;
  piksele: Uint8Array;
}

/** Odczytuje PNG 8-bit RGB albo RGBA bez przeplotu (tak zwraca go WMS ortofotomapy GUGiK); kanał alfa pomija. */
export function odczytajPng(plik: Buffer): ObrazRgb {
  if (plik.toString("latin1", 1, 4) !== "PNG") throw new Error("PNG: to nie jest plik PNG");
  let [szerokosc, wysokosc, kanaly] = [0, 0, 0];
  const dane: Buffer[] = [];
  for (let p = 8; p < plik.length; ) {
    const dlugosc = plik.readUInt32BE(p);
    const typ = plik.toString("latin1", p + 4, p + 8);
    const tresc = plik.subarray(p + 8, p + 8 + dlugosc);
    if (typ === "IHDR") {
      [szerokosc, wysokosc] = [tresc.readUInt32BE(0), tresc.readUInt32BE(4)];
      const [glebia, kolor, przeplot] = [tresc[8], tresc[9], tresc[12]];
      kanaly = kolor === 2 ? 3 : kolor === 6 ? 4 : 0;
      if (glebia !== 8 || !kanaly || przeplot !== 0) throw new Error("PNG: oczekiwano 8-bit RGB albo RGBA bez przeplotu");
    } else if (typ === "IDAT") dane.push(tresc);
    p += 12 + dlugosc;
  }
  const surowe = inflateSync(Buffer.concat(dane));
  const wiersz = szerokosc * kanaly;
  const obraz = new Uint8Array(wiersz * wysokosc);
  for (let w = 0; w < wysokosc; w++) {
    const filtr = surowe[w * (wiersz + 1)]!;
    const zrodlo = w * (wiersz + 1) + 1;
    for (let i = 0; i < wiersz; i++) {
      const a = i >= kanaly ? obraz[w * wiersz + i - kanaly]! : 0;
      const b = w > 0 ? obraz[(w - 1) * wiersz + i]! : 0;
      const c = i >= kanaly && w > 0 ? obraz[(w - 1) * wiersz + i - kanaly]! : 0;
      const x = surowe[zrodlo + i]!;
      let przewidywanie = 0;
      if (filtr === 1) przewidywanie = a;
      else if (filtr === 2) przewidywanie = b;
      else if (filtr === 3) przewidywanie = (a + b) >> 1;
      else if (filtr === 4) {
        const p = a + b - c;
        const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)];
        przewidywanie = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      } else if (filtr !== 0) throw new Error(`PNG: nieznany filtr ${filtr}`);
      obraz[w * wiersz + i] = (x + przewidywanie) & 0xff;
    }
  }
  if (kanaly === 3) return { szerokosc, wysokosc, piksele: obraz };
  const rgb = new Uint8Array(szerokosc * wysokosc * 3);
  for (let i = 0; i < szerokosc * wysokosc; i++) rgb.set(obraz.subarray(i * 4, i * 4 + 3), i * 3);
  return { szerokosc, wysokosc, piksele: rgb };
}
