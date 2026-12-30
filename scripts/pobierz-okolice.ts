/**
 * Jednorazowy skrypt danych Okolicy, uruchamiany lokalnie: `npm run okolica`.
 *
 * Pobiera z GUGiK granicę Działki (ULDK), numeryczny model terenu z LiDAR (NMT, siatka 1 m),
 * ortofotomapę i numeryczny model pokrycia terenu (NMPT, siatka 0,5 m) dla Okolicy w promieniu 200 m
 * od granic Działki. Z NMPT wykrywa drzewa, a ich rodzaj (iglaste albo liściaste) rozpoznaje z archiwalnych
 * ortofotomap: jesiennej i bezlistnej. Sąsiednie budynki bierze z modeli LOD2 GUGiK, a tam, gdzie ich nie ma,
 * buduje bryły z obrysów BDOT10k z wysokością z NMPT. Wynik zapisuje w model/okolica/ jako statyczne pliki.
 * Strona korzysta tylko z tych plików, bez łączenia się z API.
 *
 * Każde uruchomienie dla tych samych danych GUGiK tworzy te same pliki.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import type { Budynek } from "../src/budynki.ts";
import { budynkiLod2, budynkiZObrysow, kolorDachu, obrysyBdot } from "./budynki.ts";
import { okolica, wysokoscTerenu } from "../src/okolica.ts";
import { odczytajPng } from "./png.ts";
import { rozpoznajRodzaje } from "./rodzajDrzew.ts";
import { wykryjDrzewa, type Nmpt } from "./wykrywanieDrzew.ts";
import { plikiZZip } from "./zip.ts";

const DZIALKA = "247001_1.0003.1448";
/** Promień Okolicy od granic Działki, w metrach; prostokąt Okolicy obejmuje go z każdej strony. */
const PROMIEN = 200;
/** Krawędzie Okolicy zaokrąglone do pełnych 10 m układu PL-1992. */
const ZAOKRAGLENIE = 10;
/** Najdłuższy bok ortofotomapy w pikselach. */
const ORTOFOTOMAPA_PX = 4096;
const KATALOG = new URL("../model/okolica/", import.meta.url);

const ULDK = "https://uldk.gugik.gov.pl/";
const NMT_WCS = "https://mapy.geoportal.gov.pl/wss/service/PZGIK/NMT/GRID1/WCS/DigitalTerrainModelFormatTIFF";
const NMT_POKRYCIE = "DTM_PL-KRON86-NH_TIFF";
const NMPT_WCS = "https://mapy.geoportal.gov.pl/wss/service/PZGIK/NMPT/GRID1/WCS/DigitalSurfaceModel";
const NMPT_POKRYCIE = "DSM_PL-KRON86-NH";
const ORTO_WMS = "https://mapy.geoportal.gov.pl/wss/service/PZGIK/ORTO/WMS/HighResolution";
/** Archiwalne ortofotomapy z datą nalotu; daty to najbliższe dostępne nad Działką zdjęcia jesienne i bez liści. */
const ORTO_ARCHIWUM_WMS = "https://mapy.geoportal.gov.pl/wss/service/PZGIK/ORTO/WMS/HighResolutionTime";
const ORTO_JESIEN = "2017-11-01";
const ORTO_BEZ_LISCI = "2022-04-01";
/** Powiat Działki (TERYT z identyfikatora Działki) i województwo: GUGiK wydaje LOD2 i BDOT10k w paczkach powiatowych. */
const POWIAT = DZIALKA.slice(0, 4);
const LOD2_ZIP = `https://integracja.gugik.gov.pl/Budynki3D/pobierz.php?plik=powiaty/${POWIAT}_gml.zip`;
const BDOT10K_ZIP = `https://opendata.geoportal.gov.pl/bdot10k/schemat2021/${POWIAT.slice(0, 2)}/${POWIAT}_GML.zip`;

type Punkt = [wschod: number, polnoc: number];
interface Zasieg {
  zachod: number;
  poludnie: number;
  wschod: number;
  polnoc: number;
}

async function pobierz(url: string): Promise<Buffer> {
  const odpowiedz = await fetch(url);
  if (!odpowiedz.ok) throw new Error(`${url} zwrócił ${odpowiedz.status} ${odpowiedz.statusText}`);
  return Buffer.from(await odpowiedz.arrayBuffer());
}

/** Granica Działki z ULDK jako zamknięty pierścień bez powtórzonego ostatniego punktu, w EPSG:2180 (wschód, północ). */
async function granicaDzialki(id: string): Promise<Punkt[]> {
  const tekst = (await pobierz(`${ULDK}?request=GetParcelById&id=${id}&result=geom_wkt&srid=2180`)).toString("utf8");
  const [status, wkt] = tekst.trim().split("\n");
  const wspolrzedne = wkt?.match(/POLYGON\(\(([^)]+)\)\)/)?.[1];
  if (status !== "0" || !wspolrzedne) throw new Error(`ULDK nie zwróciło granicy Działki ${id}: ${tekst}`);
  const punkty = wspolrzedne.split(",").map((para) => para.trim().split(/\s+/).map(Number) as Punkt);
  const [pierwszy, ostatni] = [punkty[0]!, punkty.at(-1)!];
  if (pierwszy[0] === ostatni[0] && pierwszy[1] === ostatni[1]) punkty.pop();
  return punkty.map(([e, n]) => [Math.round(e * 1000) / 1000, Math.round(n * 1000) / 1000]);
}

function zasiegOkolicy(granica: Punkt[]): Zasieg {
  const e = granica.map(([x]) => x);
  const n = granica.map(([, y]) => y);
  const wDol = (x: number) => Math.floor(x / ZAOKRAGLENIE) * ZAOKRAGLENIE;
  const wGore = (x: number) => Math.ceil(x / ZAOKRAGLENIE) * ZAOKRAGLENIE;
  return {
    zachod: wDol(Math.min(...e) - PROMIEN),
    poludnie: wDol(Math.min(...n) - PROMIEN),
    wschod: wGore(Math.max(...e) + PROMIEN),
    polnoc: wGore(Math.max(...n) + PROMIEN),
  };
}

/**
 * Odczytuje NMT z GeoTIFF zwracanego przez WCS GUGiK: jedno pasmo float32, bez kompresji, w pasach.
 * Sprawdza, że lewy górny róg i krok siatki zgadzają się z zamówionym zasięgiem.
 */
function odczytajNmt(tiff: Buffer, z: Zasieg): { kolumny: number; wiersze: number; wysokosci: Float32Array } {
  const dv = new DataView(tiff.buffer, tiff.byteOffset, tiff.byteLength);
  if (tiff.toString("latin1", 0, 2) !== "II") throw new Error("NMT: oczekiwano TIFF little-endian");
  const ifd = dv.getUint32(4, true);
  const rozmiar: Record<number, number> = { 3: 2, 4: 4, 12: 8 };
  const tagi = new Map<number, number[]>();
  for (let i = 0; i < dv.getUint16(ifd, true); i++) {
    const wpis = ifd + 2 + i * 12;
    const [tag, typ, liczba] = [dv.getUint16(wpis, true), dv.getUint16(wpis + 2, true), dv.getUint32(wpis + 4, true)];
    const bajty = rozmiar[typ];
    if (!bajty) continue;
    const poczatek = bajty * liczba <= 4 ? wpis + 8 : dv.getUint32(wpis + 8, true);
    const czytaj = (p: number) => (typ === 3 ? dv.getUint16(p, true) : typ === 4 ? dv.getUint32(p, true) : dv.getFloat64(p, true));
    tagi.set(tag, Array.from({ length: liczba }, (_, k) => czytaj(poczatek + k * bajty)));
  }
  const tag = (t: number) => tagi.get(t) ?? [];
  const [kolumny, wiersze] = [tag(256)[0]!, tag(257)[0]!];
  if (tag(258)[0] !== 32 || tag(339)[0] !== 3 || (tag(259)[0] ?? 1) !== 1) {
    throw new Error("NMT: oczekiwano nieskompresowanych wartości float32");
  }
  const [skalaX, skalaY] = tag(33550);
  const [, , , x0, y0] = tag(33922);
  if (skalaX !== 1 || skalaY !== 1 || x0 !== z.zachod || y0 !== z.polnoc) {
    throw new Error(`NMT: siatka nie zgadza się z zasięgiem Okolicy (róg ${x0}, ${y0}, krok ${skalaX} × ${skalaY})`);
  }
  if (kolumny !== z.wschod - z.zachod || wiersze !== z.polnoc - z.poludnie) {
    throw new Error(`NMT: rozmiar ${kolumny} × ${wiersze} nie zgadza się z zasięgiem Okolicy`);
  }
  const wysokosci = new Float32Array(kolumny * wiersze);
  let i = 0;
  for (const [k, pas] of tag(273).entries()) {
    for (let p = pas; p < pas + tag(279)[k]!; p += 4) wysokosci[i++] = dv.getFloat32(p, true);
  }
  if (i !== wysokosci.length) throw new Error(`NMT: odczytano ${i} z ${wysokosci.length} wartości`);
  for (const h of wysokosci) {
    if (!(h > 0 && h < 2000)) throw new Error(`NMT: nieprawidłowa wysokość ${h}`);
  }
  return { kolumny, wiersze, wysokosci };
}

/**
 * Odczytuje NMPT z siatki ESRI ASCII (image/x-aaigrid) zwracanej przez WCS GUGiK w odpowiedzi multipart.
 * Sprawdza, że lewy dolny róg i rozmiar zgadzają się z zamówionym zasięgiem.
 */
function odczytajNmpt(odpowiedz: Buffer, z: Zasieg): Nmpt {
  const tekst = odpowiedz.toString("latin1");
  const naglowek = (klucz: string) => {
    const wartosc = tekst.match(new RegExp(`^${klucz}\\s+(\\S+)`, "m"))?.[1];
    if (wartosc === undefined) throw new Error(`NMPT: brak ${klucz} w odpowiedzi WCS: ${tekst.slice(0, 300)}`);
    return Number(wartosc);
  };
  const [kolumny, wiersze, krok] = [naglowek("ncols"), naglowek("nrows"), naglowek("cellsize")];
  if (naglowek("xllcorner") !== z.zachod || naglowek("yllcorner") !== z.poludnie) {
    throw new Error("NMPT: róg siatki nie zgadza się z zasięgiem Okolicy");
  }
  if (kolumny * krok !== z.wschod - z.zachod || wiersze * krok !== z.polnoc - z.poludnie) {
    throw new Error(`NMPT: rozmiar ${kolumny} × ${wiersze} po ${krok} m nie zgadza się z zasięgiem Okolicy`);
  }
  const poczatek = tekst.indexOf("\n", tekst.search(/^cellsize/m));
  const koniec = tekst.indexOf("--wcs", poczatek);
  const wartosci = tekst.slice(poczatek, koniec < 0 ? undefined : koniec).trim().split(/\s+/).map(Number);
  if (wartosci.length !== kolumny * wiersze) throw new Error(`NMPT: odczytano ${wartosci.length} z ${kolumny * wiersze} wartości`);
  for (const h of wartosci) {
    if (!(h > 0 && h < 2000)) throw new Error(`NMPT: nieprawidłowa wysokość ${h}`);
  }
  return { zachod: z.zachod, polnoc: z.polnoc, kolumny, wiersze, krok, wysokosci: Float32Array.from(wartosci) };
}

const granica = await granicaDzialki(DZIALKA);
const zasieg = zasiegOkolicy(granica);
const { zachod, poludnie, wschod, polnoc } = zasieg;
console.log(`Działka ${DZIALKA}: ${granica.length} punktów granicy; Okolica ${wschod - zachod} × ${polnoc - poludnie} m`);

const nmt = odczytajNmt(
  await pobierz(
    `${NMT_WCS}?SERVICE=WCS&REQUEST=GetCoverage&VERSION=2.0.1&COVERAGEID=${NMT_POKRYCIE}&FORMAT=image/tiff` +
      `&SUBSET=x(${zachod},${wschod})&SUBSET=y(${poludnie},${polnoc})`,
  ),
  zasieg,
);

const skala = ORTOFOTOMAPA_PX / Math.max(wschod - zachod, polnoc - poludnie);
const [szerokoscPx, wysokoscPx] = [Math.round((wschod - zachod) * skala), Math.round((polnoc - poludnie) * skala)];
const ortofotomapa = await pobierz(
  `${ORTO_WMS}?SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&LAYERS=Raster&STYLES=&SRS=EPSG:2180` +
    `&BBOX=${zachod},${poludnie},${wschod},${polnoc}&WIDTH=${szerokoscPx}&HEIGHT=${wysokoscPx}&FORMAT=image/jpeg`,
);
if (ortofotomapa.toString("latin1", 0, 2) !== "\xff\xd8") throw new Error("Ortofotomapa: WMS nie zwrócił obrazu JPEG");

const nmpt = odczytajNmpt(
  await pobierz(
    `${NMPT_WCS}?SERVICE=WCS&REQUEST=GetCoverage&VERSION=2.0.1&COVERAGEID=${NMPT_POKRYCIE}&FORMAT=image/x-aaigrid` +
      `&SUBSET=x(${zachod},${wschod})&SUBSET=y(${poludnie},${polnoc})`,
  ),
  zasieg,
);
const teren = okolica({ zasieg, granica, teren: { kolumny: nmt.kolumny, wiersze: nmt.wiersze, krok: 1 } }, nmt.wysokosci);
/** Archiwalna ortofotomapa Okolicy z danego miesiąca jako PNG po 0,5 m/px. */
const archiwalna = async (data: string) =>
  odczytajPng(
    await pobierz(
      `${ORTO_ARCHIWUM_WMS}?SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&LAYERS=Image&STYLES=&SRS=EPSG:2180` +
        `&BBOX=${zachod},${poludnie},${wschod},${polnoc}&WIDTH=${(wschod - zachod) * 2}&HEIGHT=${(polnoc - poludnie) * 2}` +
        `&FORMAT=image/png&TIME=${data}T00:00:00.000Z`,
    ),
  );
const wykryte = wykryjDrzewa(nmpt, (e, n) => wysokoscTerenu(teren, [e, n]));
const rodzaje = rozpoznajRodzaje(wykryte, { jesien: await archiwalna(ORTO_JESIEN), bezLisci: await archiwalna(ORTO_BEZ_LISCI) }, zasieg);

/** Czy środek obrysu leży w zasięgu Okolicy. */
const wOkolicy = (obrys: Punkt[]) => {
  const [e, n] = [obrys.reduce((s, [x]) => s + x, 0) / obrys.length, obrys.reduce((s, [, y]) => s + y, 0) / obrys.length];
  return e >= zachod && e <= wschod && n >= poludnie && n <= polnoc;
};
// Arkusze LOD2, których zasięg nie zachodzi na Okolicę, są pomijane bez parsowania.
const lod2 = plikiZZip(await pobierz(LOD2_ZIP), /\.gml$/i).flatMap(([, plik]) => {
  const gml = plik.toString("utf8");
  const rog = (nazwa: string) => gml.match(new RegExp(`<gml:${nazwa}>([^<]*)<`))?.[1]?.trim().split(/\s+/).map(Number);
  const [dol, gora] = [rog("lowerCorner"), rog("upperCorner")];
  if (dol && gora && (gora[0]! < zachod || dol[0]! > wschod || gora[1]! < poludnie || dol[1]! > polnoc)) return [];
  return budynkiLod2(gml).filter((b) => wOkolicy(b.obrys));
});
const [[, bubd] = []] = plikiZZip(await pobierz(BDOT10K_ZIP), /OT_BUBD_A\.xml$/);
if (!bubd) throw new Error("BDOT10k: brak warstwy budynków OT_BUBD_A w paczce powiatu");
const zObrysow = budynkiZObrysow(
  obrysyBdot(bubd.toString("utf8")).filter((b) => wOkolicy(b.obrys)),
  lod2,
  nmpt,
  (e, n) => wysokoscTerenu(teren, [e, n]),
);
// Kolory dachów z bieżącej ortofotomapy po 0,25 m/px, w PNG, żeby odczytać piksele bez strat kompresji.
const ortoDachow = odczytajPng(
  await pobierz(
    `${ORTO_WMS}?SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&LAYERS=Raster&STYLES=&SRS=EPSG:2180` +
      `&BBOX=${zachod},${poludnie},${wschod},${polnoc}&WIDTH=${(wschod - zachod) * 4}&HEIGHT=${(polnoc - poludnie) * 4}&FORMAT=image/png`,
  ),
);
const cm = (x: number) => Math.round(x * 100) / 100;
const wCm = (pierscienie: Budynek["sciany"]) => pierscienie.map((p) => p.map(([e, n, h]) => [cm(e), cm(n), cm(h)]));
const budynki = [...lod2, ...zObrysow].map((b) => {
  const kolor = kolorDachu(b.obrys, ortoDachow, zasieg);
  return {
    zrodlo: b.zrodlo,
    grunt: cm(b.grunt),
    obrys: b.obrys.map(([e, n]) => [cm(e), cm(n)]),
    sciany: wCm(b.sciany),
    dachy: wCm(b.dachy),
    ...(kolor ? { kolorDachu: kolor } : {}),
  };
});

const drzewa = wykryte.map(([e, n, wysokosc, promien], i) => [
  Math.round(e * 100) / 100,
  Math.round(n * 100) / 100,
  Math.round(wysokosc * 10) / 10,
  Math.round(promien * 10) / 10,
  rodzaje[i]!,
]);

const opis = {
  zrodla: {
    granica: `ULDK GUGiK, działka ${DZIALKA}`,
    teren: `NMT GUGiK z LiDAR (${NMT_POKRYCIE}), siatka 1 m`,
    ortofotomapa: "Ortofotomapa GUGiK (HighResolution)",
    budynki: `Modele 3D budynków LOD2 GUGiK (CityGML 2.0, powiat ${POWIAT}); pozostałe z obrysów BDOT10k (OT_BUBD_A) z wysokością z NMPT; kolor dachu z ortofotomapy (HighResolution)`,
    drzewa: `NMPT GUGiK z LiDAR (${NMPT_POKRYCIE}), siatka 0,5 m, na tle NMT; rodzaj z ortofotomap ${ORTO_JESIEN.slice(0, 7)} i ${ORTO_BEZ_LISCI.slice(0, 7)}`,
  },
  dzialka: DZIALKA,
  uklad: "PL-1992 (EPSG:2180): [wschód, północ] w metrach; wysokości PL-KRON86-NH",
  zasieg,
  granica,
  teren: {
    plik: "teren.bin",
    format: "float32 little-endian, wiersz po wierszu od północy, w wierszu od zachodu; wartość dla środka komórki",
    kolumny: nmt.kolumny,
    wiersze: nmt.wiersze,
    krok: 1,
  },
  ortofotomapa: { plik: "ortofotomapa.jpg", szerokosc: szerokoscPx, wysokosc: wysokoscPx },
  budynki: {
    plik: "budynki.json",
    format: "zrodlo: lod2 albo bdot; grunt w m n.p.m.; obrys [wschód, północ]; sciany i dachy: pierścienie [wschód, północ, wysokość]; kolorDachu #rrggbb z ortofotomapy",
    lod2: lod2.length,
    bdot: zObrysow.length,
  },
  drzewa: {
    plik: "drzewa.json",
    format: "[wschód, północ, wysokość nad terenem, promień korony] w metrach, rodzaj: iglaste albo lisciaste",
    liczba: drzewa.length,
  },
};

mkdirSync(KATALOG, { recursive: true });
writeFileSync(new URL("okolica.json", KATALOG), `${JSON.stringify(opis, null, 2)}\n`);
writeFileSync(new URL("teren.bin", KATALOG), new Uint8Array(nmt.wysokosci.buffer));
writeFileSync(new URL("ortofotomapa.jpg", KATALOG), ortofotomapa);
writeFileSync(new URL("budynki.json", KATALOG), `[\n${budynki.map((b) => JSON.stringify(b)).join(",\n")}\n]\n`);
writeFileSync(new URL("drzewa.json", KATALOG), `[\n${drzewa.map((d) => JSON.stringify(d)).join(",\n")}\n]\n`);
console.log(
  `Zapisano model/okolica/: okolica.json, teren.bin (${nmt.kolumny} × ${nmt.wiersze}), ` +
    `ortofotomapa.jpg (${szerokoscPx} × ${wysokoscPx} px), drzewa.json (${drzewa.length} drzew, ` +
    `iglastych ${rodzaje.filter((r) => r === "iglaste").length}), ` +
    `budynki.json (${lod2.length} z LOD2, ${zObrysow.length} z BDOT10k)`,
);
