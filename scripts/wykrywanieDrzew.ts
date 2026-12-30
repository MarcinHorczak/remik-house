/**
 * Wykrywanie drzew z numerycznego modelu pokrycia terenu (NMPT z LiDAR) na tle NMT.
 *
 * Wysokość nad terenem (NMPT − NMT) pokazuje wszystko, co wystaje ponad grunt. Dachy są gładkie,
 * a korony drzew nierówne, więc gładkie, większe płaty razem z pasem wokół nich (ściany, okapy) to budynki.
 * Drzewo stoi w najwyższym punkcie korony: lokalnym maksimum wysokości nad terenem w promieniu
 * rosnącym z wysokością drzewa.
 */

/** Siatka NMPT: `wysokosci[w * kolumny + k]` to wysokość środka komórki w wierszu w (od północy) i kolumnie k (od zachodu). */
export interface Nmpt {
  zachod: number;
  polnoc: number;
  kolumny: number;
  wiersze: number;
  krok: number;
  wysokosci: Float32Array;
}

/** Drzewo: [wschód, północ] w PL-1992, wysokość nad terenem i promień korony, w metrach. */
export type Drzewo = [wschod: number, polnoc: number, wysokosc: number, promienKorony: number];

/** Najniższe drzewo, w metrach nad terenem. */
const MIN_WYSOKOSC = 3;
/** Wszystko niższe nad terenem to grunt albo niska roślinność. */
const NAD_TERENEM = 2;
/** Średnie odchylenie NMPT od płaszczyzny w oknie 5 × 5 komórek, poniżej którego powierzchnia jest gładka (dach). */
const GLADKOSC = 0.3;
/** Najmniejszy gładki płat uznany za dach, w m². */
const MIN_DACH = 15;
/** Pas wokół dachu (ściany, okapy, krawędzie), w którym nie szuka się drzew, w metrach. */
const PAS_BUDYNKU = 2;
/** Najdalszy zasięg korony od szczytu, w metrach. */
const MAKS_PROMIEN = 8;

export function wykryjDrzewa(nmpt: Nmpt, nmt: (e: number, n: number) => number): Drzewo[] {
  const { kolumny: K, wiersze: W, krok, wysokosci } = nmpt;
  const srodek = (w: number, k: number): [number, number] => [nmpt.zachod + (k + 0.5) * krok, nmpt.polnoc - (w + 0.5) * krok];
  const wSiatce = (w: number, k: number) => w >= 0 && k >= 0 && w < W && k < K;

  const nad = new Float32Array(K * W);
  for (let w = 0; w < W; w++) {
    for (let k = 0; k < K; k++) nad[w * K + k] = Math.max(0, wysokosci[w * K + k]! - nmt(...srodek(w, k)));
  }

  const budynki = pasBudynkow(nmpt, nad);
  const roslinnosc = (i: number) => nad[i]! > NAD_TERENEM && !budynki[i];

  // Wysokość nad terenem wygładzona filtrem 3 × 3, żeby nierówności korony nie dawały kilku szczytów.
  const gladka = new Float32Array(K * W);
  for (let w = 0; w < W; w++) {
    for (let k = 0; k < K; k++) {
      let [suma, wagi] = [0, 0];
      for (let a = -1; a <= 1; a++) {
        for (let b = -1; b <= 1; b++) {
          if (!wSiatce(w + a, k + b)) continue;
          const waga = (2 - Math.abs(a)) * (2 - Math.abs(b));
          suma += nad[(w + a) * K + k + b]! * waga;
          wagi += waga;
        }
      }
      gladka[w * K + k] = suma / wagi;
    }
  }

  const drzewa: Drzewo[] = [];
  for (let w = 0; w < W; w++) {
    for (let k = 0; k < K; k++) {
      const i = w * K + k;
      const h = gladka[i]!;
      if (h < MIN_WYSOKOSC || !roslinnosc(i)) continue;
      // Szczyt korony: najwyższy w promieniu 1–3 m (rośnie z wysokością), wśród roślinności.
      // Wysokość drzewa to najwyższy punkt NMPT w tym promieniu.
      const r = Math.round(Math.min(3, Math.max(1, 0.6 + 0.06 * h)) / krok);
      let [szczyt, zielone, wszystkie, wierzcholek] = [true, 0, 0, 0];
      for (let a = -r; a <= r && szczyt; a++) {
        for (let b = -r; b <= r; b++) {
          if (a * a + b * b > r * r || !wSiatce(w + a, k + b)) continue;
          const j = (w + a) * K + k + b;
          wszystkie++;
          if (roslinnosc(j)) zielone++;
          wierzcholek = Math.max(wierzcholek, nad[j]!);
          if (gladka[j]! > h || (gladka[j] === h && j < i)) {
            szczyt = false;
            break;
          }
        }
      }
      if (!szczyt || zielone < wszystkie / 2) continue;

      // Promień korony: średnia z 8 kierunków, do spadku poniżej połowy wysokości albo wzrostu ku innej koronie.
      let suma = 0;
      for (let kierunek = 0; kierunek < 8; kierunek++) {
        const [dk, dw] = [Math.cos((kierunek * Math.PI) / 4), Math.sin((kierunek * Math.PI) / 4)];
        let [poprzednia, s] = [h, 1];
        for (; s <= MAKS_PROMIEN / krok; s++) {
          const [ww, kk] = [Math.round(w + dw * s), Math.round(k + dk * s)];
          if (!wSiatce(ww, kk)) break;
          const v = gladka[ww * K + kk]!;
          if (v < h / 2 || v > poprzednia + 0.3) break;
          poprzednia = Math.min(poprzednia, v);
        }
        suma += (s - 0.5) * krok;
      }
      const [e, n] = srodek(w, k);
      drzewa.push([e, n, wierzcholek, suma / 8]);
    }
  }
  return drzewa;
}

/** Maska budynków: gładkie płaty wysoko nad terenem, nie mniejsze niż `MIN_DACH`, poszerzone o `PAS_BUDYNKU`. */
function pasBudynkow({ kolumny: K, wiersze: W, krok, wysokosci }: Nmpt, nad: Float32Array): Uint8Array {
  const gladkie = new Uint8Array(K * W);
  for (let w = 2; w < W - 2; w++) {
    for (let k = 2; k < K - 2; k++) {
      if (nad[w * K + k]! <= NAD_TERENEM) continue;
      // Płaszczyzna z = a + b·dx + c·dy dopasowana metodą najmniejszych kwadratów w oknie 5 × 5.
      let [s, sx, sy] = [0, 0, 0];
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const z = wysokosci[(w + dy) * K + k + dx]!;
          [s, sx, sy] = [s + z, sx + dx * z, sy + dy * z];
        }
      }
      const [a, b, c] = [s / 25, sx / 50, sy / 50];
      let reszta = 0;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) reszta += (wysokosci[(w + dy) * K + k + dx]! - a - b * dx - c * dy) ** 2;
      }
      if (Math.sqrt(reszta / 25) < GLADKOSC) gladkie[w * K + k] = 1;
    }
  }

  const dachy = new Uint8Array(K * W);
  const odwiedzone = new Uint8Array(K * W);
  const minKomorek = MIN_DACH / (krok * krok);
  for (let start = 0; start < K * W; start++) {
    if (!gladkie[start] || odwiedzone[start]) continue;
    const [stos, plat] = [[start], [] as number[]];
    odwiedzone[start] = 1;
    while (stos.length) {
      const i = stos.pop()!;
      plat.push(i);
      const [w, k] = [Math.floor(i / K), i % K];
      for (const [ww, kk] of [[w, k + 1], [w, k - 1], [w + 1, k], [w - 1, k]] as const) {
        const j = ww * K + kk;
        if (ww < 0 || kk < 0 || ww >= W || kk >= K || !gladkie[j] || odwiedzone[j]) continue;
        odwiedzone[j] = 1;
        stos.push(j);
      }
    }
    if (plat.length >= minKomorek) for (const i of plat) dachy[i] = 1;
  }

  const pas = new Uint8Array(K * W);
  const r = Math.round(PAS_BUDYNKU / krok);
  for (let w = 0; w < W; w++) {
    for (let k = 0; k < K; k++) {
      if (!dachy[w * K + k]) continue;
      for (let a = -r; a <= r; a++) {
        for (let b = -r; b <= r; b++) {
          const [ww, kk] = [w + a, k + b];
          if (a * a + b * b <= r * r && ww >= 0 && kk >= 0 && ww < W && kk < K) pas[ww * K + kk] = 1;
        }
      }
    }
  }
  return pas;
}
