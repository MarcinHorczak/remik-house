import type { Czytnik } from "./czytnik";

/** Schody przy krawędzi podestu: `srodek` liczy się jak `srodek` otworu w ścianie równoległej do tej krawędzi. */
const wczytajSchody = (c: Czytnik, s: string) => ({ srodek: c.liczba(`${s}.srodek`), szerokosc: c.liczba(`${s}.szerokosc`) });
export type Schody = ReturnType<typeof wczytajSchody>;

/**
 * Tarasy z Rzutu parteru. Oba to podest z desek `wysokoscPodestu` m nad terenem, ze schodkami o równych stopniach
 * nie wyższych niż `stopnie.maksWysokosc`. Taras wschodni przylega do szczytu wschodniego (`szerokosc` od lica szczytu,
 * `dlugosc` wzdłuż niego) i kończy się na linii ściany południowej. Ma dach jednospadowy opadający od szczytu
 * na wschód: `wysokoscPrzyScianie` to spód dachu przy licu szczytu nad ±0,00, a `grubosc` to cały dach, z blachą
 * `gruboscBlachy` na drewnianym deskowaniu, na krokwiach nie rzadziej niż co `krokwie.maksRozstaw` i na słupach
 * wzdłuż wschodniej krawędzi (`zastrzal` to wysięg zastrzału w poziomie i w pionie). Taras południowy biegnie wzdłuż
 * ściany południowej od `odNaroznikaZachodniego` do wschodniej krawędzi tarasu wschodniego.
 */
export function wczytajTarasy(c: Czytnik) {
  const katDachu = c.liczba("tarasy.wschodni.dach.kat", "nieujemna");
  if (katDachu >= 90) {
    throw new Error(`Parametr tarasy.wschodni.dach.kat musi być mniejszy niż 90°, a jest: ${katDachu}`);
  }
  const liczbaSlupow = c.liczba("tarasy.wschodni.slupy.liczba");
  if (!Number.isInteger(liczbaSlupow) || liczbaSlupow < 2) {
    throw new Error(`Parametr tarasy.wschodni.slupy.liczba musi być liczbą całkowitą nie mniejszą niż 2, a jest: ${liczbaSlupow}`);
  }
  return {
    wysokoscPodestu: c.liczba("tarasy.wysokoscPodestu"),
    stopnie: { maksWysokosc: c.liczba("tarasy.stopnie.maksWysokosc"), glebokosc: c.liczba("tarasy.stopnie.glebokosc") },
    poludniowy: {
      odNaroznikaZachodniego: c.liczba("tarasy.poludniowy.odNaroznikaZachodniego", "nieujemna"),
      glebokosc: c.liczba("tarasy.poludniowy.glebokosc"),
      schody: wczytajSchody(c, "tarasy.poludniowy.schody"),
    },
    wschodni: {
      szerokosc: c.liczba("tarasy.wschodni.szerokosc"),
      dlugosc: c.liczba("tarasy.wschodni.dlugosc"),
      schody: wczytajSchody(c, "tarasy.wschodni.schody"),
      dach: {
        wysokoscPrzyScianie: c.liczba("tarasy.wschodni.dach.wysokoscPrzyScianie"),
        kat: katDachu,
        wysieg: c.liczba("tarasy.wschodni.dach.wysieg", "nieujemna"),
        grubosc: c.liczba("tarasy.wschodni.dach.grubosc"),
        gruboscBlachy: c.liczba("tarasy.wschodni.dach.gruboscBlachy"),
      },
      krokwie: {
        przekroj: c.liczba("tarasy.wschodni.krokwie.przekroj"),
        maksRozstaw: c.liczba("tarasy.wschodni.krokwie.maksRozstaw"),
      },
      slupy: {
        liczba: liczbaSlupow,
        przekroj: c.liczba("tarasy.wschodni.slupy.przekroj"),
        zastrzal: c.liczba("tarasy.wschodni.slupy.zastrzal"),
      },
    },
  };
}
export type Tarasy = ReturnType<typeof wczytajTarasy>;

