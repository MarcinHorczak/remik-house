import { describe, expect, it } from "vitest";
import plik from "../model/parametry.json";
import { wczytajParametry } from "./parametry";

describe("plik parametrów", () => {
  it("zawiera wartości ze specyfikacji", () => {
    const p = wczytajParametry(plik);

    expect(p.obrys).toEqual({ dlugosc: 12.0, szerokosc: 7.4 });
    expect(p.parter.wysokoscWSwietle).toBe(2.7);
    expect(p.strop.grubosc).toBe(0.3);
    expect(p.scianaKolankowa.wysokosc).toBe(0.5);
    expect(p.dach.kat).toBe(45);
  });

  it("odrzuca brakującą wartość i podaje jej nazwę", () => {
    const bezKata = structuredClone(plik) as Record<string, any>;
    delete bezKata.dach.kat;

    expect(() => wczytajParametry(bezKata)).toThrow("dach.kat");
  });

  it("odrzuca wartość, która nie jest dodatnią liczbą", () => {
    const zlaSzerokosc = structuredClone(plik) as Record<string, any>;
    zlaSzerokosc.obrys.szerokosc = "7,40";

    expect(() => wczytajParametry(zlaSzerokosc)).toThrow("obrys.szerokosc");
  });

  it("odrzuca kąt dachu spoza zakresu 0–90°", () => {
    const plaski = structuredClone(plik) as Record<string, any>;
    plaski.dach.kat = 90;

    expect(() => wczytajParametry(plaski)).toThrow("dach.kat");
  });
});

describe("otwory w pliku parametrów", () => {
  it("parter ma otwory z Rzutu: wejście i dwa inne od północy, przeszklenia na oba tarasy", () => {
    const p = wczytajParametry(plik);
    const parter = p.otwory.filter((o) => o.parapet < p.parter.wysokoscWSwietle);
    const na = (sciana: string) => parter.filter((o) => o.sciana === sciana);

    expect(na("polnocna").map((o) => o.nazwa)).toEqual([
      "drzwi kotłowni",
      "okno łazienki",
      "wejście",
      "okno kuchni",
    ]);
    expect(na("polnocna").find((o) => o.nazwa === "wejście")).toMatchObject({ rodzaj: "drzwi", parapet: 0 });
    expect(na("zachodnia")).toEqual([]);
    expect(na("wschodnia")).toEqual([expect.objectContaining({ rodzaj: "przeszklenie", szerokosc: 2.6 })]);
    expect(na("poludniowa").filter((o) => o.rodzaj === "przeszklenie" && o.parapet === 0)).toHaveLength(3);
  });

  it("szczyt wschodni ma dwa wysokie okna, a zachodni jedno", () => {
    const p = wczytajParametry(plik);
    const wSzczycie = (sciana: string) =>
      p.otwory.filter((o) => o.sciana === sciana && o.parapet > p.parter.wysokoscWSwietle);

    expect(wSzczycie("wschodnia")).toHaveLength(2);
    for (const okno of wSzczycie("wschodnia")) expect(okno.wysokosc).toBeGreaterThanOrEqual(2);
    expect(wSzczycie("zachodnia")).toHaveLength(1);
  });

  it("odrzuca otwór w nieistniejącej ścianie i podaje jego nazwę", () => {
    const zly = structuredClone(plik) as Record<string, any>;
    zly.otwory[0].sciana = "północno-zachodnia";

    expect(() => wczytajParametry(zly)).toThrow(/otwory\[0\]\.sciana.*drzwi kotłowni/);
  });

  it("odrzuca otwór bez szerokości", () => {
    const zly = structuredClone(plik) as Record<string, any>;
    delete zly.otwory[1].szerokosc;

    expect(() => wczytajParametry(zly)).toThrow("otwory[1].szerokosc");
  });
});

describe("okna dachowe w pliku parametrów", () => {
  it("są trzy w połaci północnej i dwa w południowej, jak na Rzucie poddasza", () => {
    const p = wczytajParametry(plik);

    expect(p.oknaDachowe.filter((o) => o.polac === "polnocna")).toHaveLength(3);
    expect(p.oknaDachowe.filter((o) => o.polac === "poludniowa")).toHaveLength(2);
  });

  it("odrzuca okno dachowe w nieistniejącej połaci", () => {
    const zly = structuredClone(plik) as Record<string, any>;
    zly.oknaDachowe[0].polac = "wschodnia";

    expect(() => wczytajParametry(zly)).toThrow("oknaDachowe[0].polac");
  });
});

describe("tarasy w pliku parametrów", () => {
  it("mają wartości ze specyfikacji: podesty 0,30 m nad terenem, taras wschodni 2,05 × 6,80 m na 4 słupach", () => {
    const p = wczytajParametry(plik);

    expect(p.parter.nadTerenem).toBe(0.3);
    expect(p.tarasy.wysokoscPodestu).toBe(0.3);
    expect(p.tarasy.wschodni).toMatchObject({ szerokosc: 2.05, dlugosc: 6.8 });
    expect(p.tarasy.wschodni.slupy.liczba).toBe(4);
  });

  it("odrzuca taras wschodni bez szerokości i podaje nazwę parametru", () => {
    const zly = structuredClone(plik) as Record<string, any>;
    delete zly.tarasy.wschodni.szerokosc;

    expect(() => wczytajParametry(zly)).toThrow("tarasy.wschodni.szerokosc");
  });

  it("odrzuca mniej niż 2 słupy pod dachem tarasu", () => {
    const zly = structuredClone(plik) as Record<string, any>;
    zly.tarasy.wschodni.slupy.liczba = 1;

    expect(() => wczytajParametry(zly)).toThrow("tarasy.wschodni.slupy.liczba");
  });
});

describe("wygląd w pliku parametrów", () => {
  it("ma materiały z Wizualizacji: grafitowa blacha na rąbek, biały tynk, deska modrzewiowa, grafitowa stolarka", () => {
    const p = wczytajParametry(plik);

    expect(p.wyglad.dach).toMatchObject({ faktura: "rabek", kolor: "#3a3d40" });
    expect(p.wyglad.dachTarasu.faktura).toBe("rabek");
    expect(p.wyglad.sciany).toMatchObject({ faktura: "tynk", kolor: "#f3eee6" });
    expect(p.wyglad.okladzina.faktura).toBe("deska");
    expect(p.wyglad.stolarka.kolor).toBe(p.wyglad.dach.kolor);
    expect(p.wyglad.podesty.faktura).toBe("deskaTarasowa");
    expect(p.wyglad.slupy.faktura).toBe("drewno");
  });

  it("we wnętrzach ma styl Wizualizacji biblioteczki: ciepła biel, jasny dąb, len, czarne akcenty, płytki i matowe fronty", () => {
    const p = wczytajParametry(plik);

    expect(p.wyglad.podloga.faktura).toBe("deska");
    expect(p.wyglad.tapicerka.faktura).toBe("tkanina");
    expect(p.wyglad.posciel.faktura).toBe("tkanina");
    expect(p.wyglad.plytki.faktura).toBe("plytki");
    expect(p.wyglad.fronty.faktura).toBe("gladka");
    expect(parseInt(p.wyglad.akcenty.kolor.slice(1), 16)).toBeLessThan(0x303030);
  });

  it("zmiana koloru materiału zmienia wygląd wszystkich elementów z tego materiału", () => {
    const inny = structuredClone(plik) as Record<string, any>;
    inny.wyglad.materialy.blachaNaRabek.kolor = "#7a2f2a";

    const p = wczytajParametry(inny);

    expect(p.wyglad.dach.kolor).toBe("#7a2f2a");
    expect(p.wyglad.dachTarasu.kolor).toBe("#7a2f2a");
  });

  it("podmiana materiału elementu zmienia jego wygląd", () => {
    const inny = structuredClone(plik) as Record<string, any>;
    inny.wyglad.elementy.sciany = "deskaModrzewiowa";

    const p = wczytajParametry(inny);

    expect(p.wyglad.sciany).toEqual(p.wyglad.okladzina);
  });

  it("odrzuca element z nieistniejącym materiałem i podaje oba", () => {
    const zly = structuredClone(plik) as Record<string, any>;
    zly.wyglad.elementy.komin = "granit";

    expect(() => wczytajParametry(zly)).toThrow(/wyglad\.elementy\.komin.*granit/);
  });

  it("odrzuca kolor, który nie jest zapisem #rrggbb", () => {
    const zly = structuredClone(plik) as Record<string, any>;
    zly.wyglad.materialy.tynk.kolor = "biały";

    expect(() => wczytajParametry(zly)).toThrow("wyglad.materialy.tynk.kolor");
  });

  it("odrzuca nieznaną fakturę", () => {
    const zly = structuredClone(plik) as Record<string, any>;
    zly.wyglad.materialy.tynk.faktura = "marmur";

    expect(() => wczytajParametry(zly)).toThrow("wyglad.materialy.tynk.faktura");
  });
});

describe("materiały bez elementu", () => {
  it("odrzuca błędny kolor także w materiale, którego żaden element nie używa", () => {
    const zly = structuredClone(plik) as Record<string, any>;
    zly.wyglad.materialy.zapasowy = { kolor: "red", faktura: "gladka" };

    expect(() => wczytajParametry(zly)).toThrow("wyglad.materialy.zapasowy.kolor");
  });
});

describe("Dojazd w pliku parametrów", () => {
  it("ma 5 m szerokości i przebieg z ul. Długiej do domu jako łamaną w PL-1992", () => {
    const p = wczytajParametry(plik);

    expect(p.dojazd.szerokosc).toBe(5);
    expect(p.dojazd.przebieg.length).toBeGreaterThanOrEqual(2);
    for (const punkt of p.dojazd.przebieg) expect(punkt).toHaveLength(2);
  });

  it("odrzuca przebieg z jednym punktem", () => {
    const krotki = structuredClone(plik) as Record<string, any>;
    krotki.dojazd.przebieg = [krotki.dojazd.przebieg[0]];

    expect(() => wczytajParametry(krotki)).toThrow("dojazd.przebieg");
  });

  it("odrzuca punkt przebiegu, który nie jest parą współrzędnych, i podaje jego miejsce", () => {
    const zlyPunkt = structuredClone(plik) as Record<string, any>;
    zlyPunkt.dojazd.przebieg[1] = [516200];

    expect(() => wczytajParametry(zlyPunkt)).toThrow("dojazd.przebieg[1]");
  });

  it("odrzuca promień łuku mniejszy niż połowa szerokości drogi", () => {
    const ciasny = structuredClone(plik) as Record<string, any>;
    ciasny.dojazd.promienLuku = 2;

    expect(() => wczytajParametry(ciasny)).toThrow("dojazd.promienLuku");
  });
});

describe("Widok startowy w pliku parametrów", () => {
  it("jest jeden: narożnik wschodni Działki, na wysokości oczu", () => {
    const p = wczytajParametry(plik);

    expect(p.widokStartowy.miejsce).toEqual([516170.8, 256138.2]);
    expect(p.widokStartowy.nadTerenem).toBe(1.65);
    expect(p).not.toHaveProperty("punktyWidokowe");
  });

  it("odrzuca cel, który nie jest parą współrzędnych, i podaje jego miejsce", () => {
    const zlyCel = structuredClone(plik) as Record<string, any>;
    zlyCel.widokStartowy.cel = [516200];

    expect(() => wczytajParametry(zlyCel)).toThrow("widokStartowy.cel");
  });
});

describe("Słońce w pliku parametrów", () => {
  it("ustawia suwaki na start na dzień i godzinę z parametrów", () => {
    const zDnia = structuredClone(plik) as Record<string, any>;
    zDnia.slonce = { dzien: "06-21", godzina: "15:30" };

    expect(wczytajParametry(zDnia).slonce).toEqual({ miesiac: 6, dzien: 21, minuty: 15 * 60 + 30 });
  });

  it("odrzuca dzień albo godzinę spoza kalendarza i zegara", () => {
    for (const [dzien, godzina, sciezka] of [
      ["02-30", "12:00", "slonce.dzien"],
      ["6-21", "12:00", "slonce.dzien"],
      ["06-21", "24:00", "slonce.godzina"],
      ["06-21", "12:5", "slonce.godzina"],
    ]) {
      const zly = structuredClone(plik) as Record<string, any>;
      zly.slonce = { dzien, godzina };
      expect(() => wczytajParametry(zly)).toThrow(sciezka);
    }
  });
});

describe("wnętrza parteru w pliku parametrów", () => {
  it("mają pomieszczenia z Rzutu parteru: ściany działowe, drzwi, schody i meble", () => {
    const p = wczytajParametry(plik);

    expect(p.parter.scianyDzialowe.length).toBeGreaterThanOrEqual(7);
    expect(p.parter.drzwi.map((d) => d.nazwa)).toEqual(
      expect.arrayContaining(["drzwi łazienki", "drzwi wiatrołapu", "drzwi pokoju"]),
    );
    expect(p.parter.meble.map((m) => m.rodzaj)).toEqual(
      expect.arrayContaining(["lozko", "sofa", "stol", "hoker", "piec", "prysznic", "wc"]),
    );
    expect(p.parter.kuchnia.ciagi.map((c) => c.nazwa)).toEqual(["ciąg północny", "ciąg wschodni", "półwysep"]);
    expect(p.parter.schody.stopnieWBiegu).toBeGreaterThan(0);
  });

  it("przejście mają wszystkie drzwi zewnętrzne z Rzutu: kotłowni, wejściowe i tarasowe", () => {
    const p = wczytajParametry(plik);
    const zPrzejsciem = p.otwory.filter((o) => o.przejscie).map((o) => o.nazwa);

    expect(zPrzejsciem).toEqual([
      "drzwi kotłowni",
      "wejście",
      "drzwi na taras z doświetlem",
      "przeszklenie salonu na taras",
      "przeszklenie na taras zadaszony",
    ]);
  });

  it("odrzuca drzwi w nieistniejącej ścianie działowej i podaje obie nazwy", () => {
    const zle = structuredClone(plik) as Record<string, any>;
    zle.parter.drzwi[0].sciana = "nie ma takiej";

    expect(() => wczytajParametry(zle)).toThrow(/parter\.drzwi\[0\]\.sciana.*nie ma takiej/);
  });

  it("odrzuca nieznany rodzaj mebla i mebel z oparciem bez strony oparcia", () => {
    const nieznany = structuredClone(plik) as Record<string, any>;
    nieznany.parter.meble[0].rodzaj = "fortepian";
    expect(() => wczytajParametry(nieznany)).toThrow("parter.meble[0].rodzaj");

    const bezTylu = structuredClone(plik) as Record<string, any>;
    const sofa = bezTylu.parter.meble.findIndex((m: { rodzaj: string }) => m.rodzaj === "sofa");
    delete bezTylu.parter.meble[sofa].tyl;
    expect(() => wczytajParametry(bezTylu)).toThrow(`parter.meble[${sofa}].tyl`);
  });

  it("odrzuca skrzydło drzwi z zawiasem w poprzek ściany", () => {
    const zle = structuredClone(plik) as Record<string, any>;
    const wejscie = zle.otwory.find((o: { nazwa: string }) => o.nazwa === "wejście");
    wejscie.przejscie.skrzydlo.zawias = "polnoc";

    expect(() => wczytajParametry(zle)).toThrow("skrzydlo.zawias");
  });
});

describe("wnętrza poddasza w pliku parametrów", () => {
  it("odrzuca tunel w drzwiach ze skrzydłem, bo tunel ma tylko Przejście", () => {
    const zly = structuredClone(plik) as Record<string, any>;
    zly.poddasze.drzwi[0].obrobka = "tunel";

    expect(() => wczytajParametry(zly)).toThrow(/poddasze\.drzwi\[0\]\.obrobka.*drzwi sypialni/);
  });

  it("mają pomieszczenia poddasza: sypialnię z garderobą, biblioteczkę i łazienkę, a skosy krokwie i jętki", () => {
    const p = wczytajParametry(plik);

    // Każde pomieszczenie ma wejście: nie ma zamkniętych, pustych schowków.
    expect(p.poddasze.pomieszczenia.map((r) => r.nazwa)).toEqual(["sypialnia", "garderoba", "korytarz i schody", "łazienka", "biblioteczka"]);
    expect(p.poddasze.drzwi.map((d) => d.nazwa)).toEqual(["drzwi sypialni", "przejście do garderoby", "drzwi łazienki na poddaszu", "przejście do biblioteczki"]);
    expect(p.poddasze.meble.map((m) => m.rodzaj)).toEqual(expect.arrayContaining(["lozko", "fotel", "stol", "wc", "umywalka", "prysznic", "wanna"]));
    expect(p.poddasze.skosy.krokwie.maksRozstaw).toBeGreaterThan(0);
    expect(p.wyglad.obicieSkosow.faktura).toBe("deska");
  });

  it("odrzuca mebel poddasza z nieznanym rodzajem i podaje ścieżkę parametru", () => {
    const zle = structuredClone(plik) as Record<string, any>;
    zle.poddasze.meble[0].rodzaj = "fortepian";

    expect(() => wczytajParametry(zle)).toThrow("poddasze.meble[0].rodzaj");
  });

  it("wymaga parametrów skosów", () => {
    const zle = structuredClone(plik) as Record<string, any>;
    delete zle.poddasze.skosy.jetki;

    expect(() => wczytajParametry(zle)).toThrow("poddasze.skosy.jetki");
  });
});

describe("kuchnia w pliku parametrów", () => {
  it("odrzuca Ciąg kuchenny, w którym szerokości Modułów nie sumują się do jego długości, i podaje jego nazwę", () => {
    const zly = structuredClone(plik) as Record<string, any>;
    zly.parter.kuchnia.ciagi[0].moduly[0].szerokosc = 0.4;

    expect(() => wczytajParametry(zly)).toThrow(/parter\.kuchnia\.ciagi\[0\]\.moduly.*ciąg północny/);
  });

  it("odrzuca szafki górne, których szerokości nie sumują się do ich zakresu", () => {
    const zly = structuredClone(plik) as Record<string, any>;
    zly.parter.kuchnia.ciagi[1].gorne.do = 2.4;

    expect(() => wczytajParametry(zly)).toThrow(/parter\.kuchnia\.ciagi\[1\]\.gorne.*ciąg wschodni/);
  });

  it("odrzuca podziały słupka, które nie rosną od cokołu", () => {
    const zly = structuredClone(plik) as Record<string, any>;
    zly.parter.kuchnia.slupki[0].podzialy = [2.06, 0.86];

    expect(() => wczytajParametry(zly)).toThrow(/slupki\[0\]\.podzialy.*słupek lodówki/);
  });
});
