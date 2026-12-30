import * as THREE from "three";
import type { ElementDomu, Material } from "./parametry";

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
  if (m.faktura === "szklo") return new THREE.MeshPhongMaterial({ color: kolor, shininess: 90, specular: 0x8899aa });
  const tekstura = faktura(m);
  if (!tekstura) return new THREE.MeshLambertMaterial({ color: kolor });
  tekstura.anisotropy = anizotropia;
  return new THREE.MeshLambertMaterial({ color: kolor, map: tekstura });
}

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
    case "deska": {
      // Jedna deska z fugą po lewej i usłojeniem wzdłuż deski; kafel ma szerokość deski i 2 m długości.
      const { canvas, ctx } = plotno(32, 256, 232);
      for (let i = 0; i < 14; i++) {
        ctx.fillStyle = szarosc(205 + Math.floor(los() * 40));
        const x = 3 + Math.floor(los() * 27);
        ctx.fillRect(x, 0, 1 + Math.floor(los() * 2), 256);
      }
      ctx.fillStyle = szarosc(120);
      ctx.fillRect(0, 0, 2, 256);
      return tekstura(canvas, rozstaw, 2);
    }
    case "drewno": {
      // Usłojenie bez fug na kaflu 1 × 1 m.
      const { canvas, ctx } = plotno(128, 128, 232);
      for (let i = 0; i < 40; i++) {
        ctx.fillStyle = szarosc(200 + Math.floor(los() * 50));
        ctx.fillRect(Math.floor(los() * 128), 0, 1, 128);
      }
      return tekstura(canvas, 1, 1);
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
 * Ustawia współrzędne tekstury prostopadłościanu (BoxGeometry bez podziałów) w metrach,
 * żeby faktura miała tę samą skalę na każdej ścianie bryły.
 */
export function metryczneUV(geometria: THREE.BoxGeometry, x: number, y: number, z: number): THREE.BoxGeometry {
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
    const [su, sv] = wymiary[Math.floor(i / 4)]!;
    uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  }
  uv.needsUpdate = true;
  return geometria;
}
