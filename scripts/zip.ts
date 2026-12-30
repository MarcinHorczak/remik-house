import { inflateRawSync } from "node:zlib";

/**
 * Pliki z archiwum ZIP, których nazwy pasują do `wzorzec`, jako pary [nazwa, zawartość].
 * Czyta katalog centralny; obsługuje pliki bez kompresji i skompresowane metodą deflate.
 */
export function plikiZZip(zip: Buffer, wzorzec: RegExp): [nazwa: string, zawartosc: Buffer][] {
  const koniec = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (koniec < 0) throw new Error("ZIP: brak katalogu centralnego");
  const liczba = zip.readUInt16LE(koniec + 10);
  let p = zip.readUInt32LE(koniec + 16);
  const pliki: [string, Buffer][] = [];
  for (let i = 0; i < liczba; i++) {
    if (zip.readUInt32LE(p) !== 0x02014b50) throw new Error("ZIP: uszkodzony katalog centralny");
    const [metoda, rozmiar] = [zip.readUInt16LE(p + 10), zip.readUInt32LE(p + 20)];
    const [dlNazwy, dlDodatkow, dlKomentarza] = [zip.readUInt16LE(p + 28), zip.readUInt16LE(p + 30), zip.readUInt16LE(p + 32)];
    const naglowek = zip.readUInt32LE(p + 42);
    const nazwa = zip.toString("utf8", p + 46, p + 46 + dlNazwy);
    p += 46 + dlNazwy + dlDodatkow + dlKomentarza;
    if (!wzorzec.test(nazwa)) continue;
    const dane = naglowek + 30 + zip.readUInt16LE(naglowek + 26) + zip.readUInt16LE(naglowek + 28);
    const skompresowane = zip.subarray(dane, dane + rozmiar);
    if (metoda !== 0 && metoda !== 8) throw new Error(`ZIP: nieobsługiwana kompresja ${metoda} w ${nazwa}`);
    pliki.push([nazwa, metoda === 8 ? inflateRawSync(skompresowane) : skompresowane]);
  }
  return pliki;
}
