import * as THREE from "three";
import type { ElementDomu, Faktura, Material } from "./parametry";

/**
 * Materiały three.js dla elementów Modelu, z kolorem z parametrów i fakturą rysowaną w przeglądarce.
 * Tekstury są w odcieniach szarości blisko bieli, więc kolor materiału decyduje o barwie.
 *
 * Współrzędne tekstur są w metrach: na licach ścian (u, v) lica, na połaciach v biegnie wzdłuż kalenicy,
 * a prostopadłościany dostają je z `metryczneUV`. Wzór `rabek` zmienia się wzdłuż v (rąbki biegną ze spadkiem dachu),
 * `deska` wzdłuż u (deski pionowe).
 */
export function materialyElementow(
  wyglad: Record<ElementDomu, Material>,
  anizotropia: number,
): Record<ElementDomu, THREE.Material> {
  const pamiec = new Map<string, THREE.Material>();
  const wynik = {} as Record<ElementDomu, THREE.Material>;
  for (const [element, m] of Object.entries(wyglad) as [ElementDomu, Material][]) {
    const klucz = JSON.stringify(m);
    if (!pamiec.has(klucz)) pamiec.set(klucz, utworz(m, anizotropia));
    wynik[element] = pamiec.get(klucz)!;
  }
  return wynik;
}

function utworz(m: Material, anizotropia: number): THREE.Material {
  const kolor = new THREE.Color(m.kolor);
  // Przez szybę widać wnętrze z zewnątrz i Okolicę z wnętrza.
  if (m.faktura === "szklo") {
    return new THREE.MeshPhongMaterial({
      color: kolor,
      shininess: 90,
      specular: 0x8899aa,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
  }
  const tekstura = faktura(m);
  if (tekstura) tekstura.anisotropy = anizotropia;
  return new THREE.MeshStandardMaterial({ color: kolor, map: tekstura ?? null, roughness: SZORSTKOSC[m.faktura], metalness: 0 });
}

/** Szorstkość faktur: tynk i kruszywo matowe, drewno i blacha z lekkimi odbiciami. */
const SZORSTKOSC: Record<Faktura, number> = {
  gladka: 0.55,
  polysk: 0.15,
  szklo: 0.05,
  tynk: 0.95,
  rabek: 0.5,
  deska: 0.75,
  deskaTarasowa: 0.85,
  drewno: 0.7,
  kruszywo: 1,
  cegla: 0.9,
  tkanina: 0.95,
  plytki: 0.4,
};

/** Płótno `szer` × `wys` z tłem `tlo` (0–255, szarość). */
function plotno(szer: number, wys: number, tlo: number) {
  const canvas = document.createElement("canvas");
  canvas.width = szer;
  canvas.height = wys;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = szarosc(tlo);
  ctx.fillRect(0, 0, szer, wys);
  return { canvas, ctx };
}

const szarosc = (s: number) => `rgb(${s},${s},${s})`;

/** Deterministyczny szum, żeby wygląd nie zmieniał się między wczytaniami strony. */
function losowe(ziarno: number) {
  let s = ziarno;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Tekstura powtarzana tak, że jeden kafel ma `szer` × `wys` metrów. */
function tekstura(canvas: HTMLCanvasElement, szer: number, wys: number): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / szer, 1 / wys);
  return t;
}

function faktura(m: Material): THREE.CanvasTexture | undefined {
  const los = losowe(7);
  const rozstaw = m.rozstaw ?? 1;
  switch (m.faktura) {
    case "gladka":
    case "polysk":
    case "szklo":
      return undefined;
    case "tynk": {
      // Drobne ziarno tynku na kaflu 1 × 1 m.
      const { canvas, ctx } = plotno(128, 128, 245);
      for (let i = 0; i < 1600; i++) {
        ctx.fillStyle = szarosc(225 + Math.floor(los() * 30));
        ctx.fillRect(Math.floor(los() * 128), Math.floor(los() * 128), 1, 1);
      }
      return tekstura(canvas, 1, 1);
    }
    case "rabek": {
      // Jeden arkusz między rąbkami: jasny rąbek, cień obok niego i lekko falujące pole.
      const { canvas, ctx } = plotno(8, 64, 225);
      ctx.fillStyle = szarosc(255);
      ctx.fillRect(0, 0, 8, 3);
      ctx.fillStyle = szarosc(120);
      ctx.fillRect(0, 3, 8, 3);
      ctx.fillStyle = szarosc(225);
      ctx.fillRect(0, 30, 8, 8);
      return tekstura(canvas, 1, rozstaw);
    }
    case "deska":
      // Okładzina: 12 desek bez łączeń na 3 m długości, wąska ciemna fuga.
      return deski(rozstaw, { liczba: 12, dlugosc: 3, fuga: 2, laczenia: 0, sloje: 0.5 });
    case "deskaTarasowa":
      // Deski tarasowe: szersza szczelina i łączenia czołowe przesunięte między deskami.
      return deski(rozstaw, { liczba: 8, dlugosc: 4, fuga: 3, laczenia: 1, sloje: 0.8 });
    case "drewno": {
      // Usłojenie bez fug na kaflu 1 × 1 m.
      const { canvas, ctx } = plotno(128, 128, 232);
      for (let i = 0; i < 40; i++) {
        ctx.fillStyle = szarosc(200 + Math.floor(los() * 50));
        ctx.fillRect(Math.floor(los() * 128), 0, 1, 128);
      }
      return tekstura(canvas, 1, 1);
    }
    case "kruszywo": {
      // Drobne, nieregularne kamyki w różnych odcieniach na kaflu 1 × 1 m, z ciemniejszymi szczelinami między nimi.
      const { canvas, ctx } = plotno(256, 256, 190);
      for (let i = 0; i < 5000; i++) {
        ctx.fillStyle = szarosc(i % 7 === 0 ? 130 + Math.floor(los() * 40) : 215 + Math.floor(los() * 40));
        ctx.beginPath();
        ctx.ellipse(los() * 256, los() * 256, 0.8 + los() * 1.6, 0.6 + los() * 1.2, los() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
      return tekstura(canvas, 1, 1);
    }
    case "tkanina": {
      // Splot lnu: drobne, nieregularne nitki w obu kierunkach na kaflu 0,25 × 0,25 m.
      const { canvas, ctx } = plotno(128, 128, 238);
      for (let i = 0; i < 128; i += 2) {
        ctx.fillStyle = szarosc(222 + Math.floor(los() * 26));
        ctx.fillRect(0, i, 128, 1);
        ctx.fillStyle = `rgba(255,255,255,${0.15 + los() * 0.2})`;
        ctx.fillRect(i, 0, 1, 128);
      }
      for (let i = 0; i < 300; i++) {
        ctx.fillStyle = szarosc(205 + Math.floor(los() * 30));
        ctx.fillRect(Math.floor(los() * 128), Math.floor(los() * 128), 2 + Math.floor(los() * 4), 1);
      }
      return tekstura(canvas, 0.25, 0.25);
    }
    case "plytki": {
      // Kwadratowe płytki o boku `rozstaw` z jasną fugą i lekko różnym odcieniem; kafel 2 × 2 płytki.
      const { canvas, ctx } = plotno(256, 256, 200);
      for (const [x, y] of [[0, 0], [128, 0], [0, 128], [128, 128]] as const) {
        ctx.fillStyle = szarosc(232 + Math.floor(los() * 18));
        ctx.fillRect(x + 1, y + 1, 126, 126);
        for (let i = 0; i < 120; i++) {
          ctx.fillStyle = `rgba(0,0,0,${0.02 + los() * 0.03})`;
          ctx.fillRect(x + 1 + Math.floor(los() * 124), y + 1 + Math.floor(los() * 124), 3, 3);
        }
      }
      return tekstura(canvas, 2 * rozstaw, 2 * rozstaw);
    }
    case "cegla": {
      // Dwie warstwy cegieł z przesunięciem o pół cegły; cegła ma ok. 3,3 wysokości warstwy.
      const { canvas, ctx } = plotno(128, 64, 140);
      for (const [rzad, przesuniecie] of [
        [0, 0],
        [1, 32],
      ] as const) {
        for (let x = -64; x < 128; x += 64) {
          ctx.fillStyle = szarosc(215 + Math.floor(los() * 40));
          ctx.fillRect(x + przesuniecie + 2, rzad * 32 + 2, 60, 28);
        }
      }
      return tekstura(canvas, rozstaw * 3.4, rozstaw * 2);
    }
  }
}

/**
 * Kafel z `liczba` desek obok siebie (wzdłuż u), każda o długości `dlugosc` m (wzdłuż v).
 * Każda deska ma trochę inny odcień i ciepło, własne usłojenie i sęki, jak naturalne drewno na Wizualizacji.
 * `fuga` to szerokość szczeliny w pikselach (32 px na deskę), `laczenia` to liczba łączeń czołowych na deskę.
 */
function deski(
  rozstaw: number,
  { liczba, dlugosc, fuga, laczenia, sloje }: { liczba: number; dlugosc: number; fuga: number; laczenia: number; sloje: number },
): THREE.CanvasTexture {
  const los = losowe(11);
  const px = 32;
  const wys = 1024;
  const { canvas, ctx } = plotno(liczba * px, wys, 230);
  const barwa = (jasnosc: number, cieplo: number, alfa = 1) =>
    `rgba(${Math.round(jasnosc)},${Math.round(jasnosc * (0.97 - cieplo * 0.05))},${Math.round(jasnosc * (0.93 - cieplo * 0.1))},${alfa})`;

  for (let i = 0; i < liczba; i++) {
    const x0 = i * px;
    const jasnosc = 205 + los() * 50;
    const cieplo = los();
    ctx.fillStyle = barwa(jasnosc, cieplo);
    ctx.fillRect(x0, 0, px, wys);
    // Słoje: cienkie, lekko falujące pasma wzdłuż deski.
    for (let j = 0; j < 10; j++) {
      const x = x0 + fuga + 1 + los() * (px - fuga - 3);
      const faza = los() * Math.PI * 2;
      const amplituda = 0.5 + los() * 1.5;
      ctx.strokeStyle = barwa(jasnosc * (0.8 + los() * 0.15), cieplo + 0.3, sloje * (0.25 + los() * 0.35));
      ctx.lineWidth = 0.6 + los() * 1.2;
      ctx.beginPath();
      for (let y = 0; y <= wys; y += 16) {
        const dx = Math.sin(y / 90 + faza) * amplituda;
        if (y === 0) ctx.moveTo(x + dx, y);
        else ctx.lineTo(x + dx, y);
      }
      ctx.stroke();
    }
    // Sęki: rzadkie, małe, ciemniejsze owale.
    if (los() < 0.5) {
      const y = los() * wys;
      ctx.fillStyle = barwa(jasnosc * 0.6, cieplo + 0.5, 0.7);
      ctx.beginPath();
      ctx.ellipse(x0 + fuga + 4 + los() * (px - fuga - 10), y, 2 + los() * 2, 4 + los() * 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Łączenia czołowe w losowych miejscach, różnych dla sąsiednich desek.
    for (let j = 0; j < laczenia; j++) {
      const y = Math.floor(los() * wys);
      ctx.fillStyle = szarosc(90);
      ctx.fillRect(x0, y, px, 2);
    }
    // Fuga po lewej i jasna krawędź obok niej.
    ctx.fillStyle = szarosc(70);
    ctx.fillRect(x0, 0, fuga, wys);
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ctx.fillRect(x0 + fuga, 0, 1, wys);
  }
  return tekstura(canvas, liczba * rozstaw, dlugosc);
}

/**
 * Ustawia współrzędne tekstury prostopadłościanu (BoxGeometry bez podziałów) w metrach,
 * żeby faktura miała tę samą skalę na każdej ścianie bryły.
 */
export function metryczneUV(
  geometria: THREE.BoxGeometry,
  x: number,
  y: number,
  z: number,
  /** Gdy podany, deski (wzór biegnący wzdłuż v) leżą na wierzchu wzdłuż tej osi, a na bokach poziomo. */
  deskiWzdluz?: "x" | "z",
): THREE.BoxGeometry {
  const uv = geometria.getAttribute("uv") as THREE.BufferAttribute;
  // Kolejność ścian BoxGeometry: +x, −x, +y, −y, +z, −z; po 4 wierzchołki.
  const wymiary: [number, number][] = [
    [z, y],
    [z, y],
    [x, z],
    [x, z],
    [x, y],
    [x, y],
  ];
  for (let i = 0; i < uv.count; i++) {
    const sciana = Math.floor(i / 4);
    const [su, sv] = wymiary[sciana]!;
    const [u, v] = [uv.getX(i) * su, uv.getY(i) * sv];
    // Na wierzchu i spodzie v biegnie wzdłuż z, na bokach w pionie.
    const zamien = deskiWzdluz !== undefined && (sciana === 2 || sciana === 3 ? deskiWzdluz === "x" : true);
    if (zamien) uv.setXY(i, v, u);
    else uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;
  return geometria;
}
