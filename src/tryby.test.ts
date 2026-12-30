import { describe, expect, it } from "vitest";
import { celOrbity, celSterowania, sterowanieWTrybie, TRYBY } from "./tryby";

describe("tryby oglądania", () => {
  it("mają polskie nazwy: Orbita, Punkty widokowe i Spacer", () => {
    expect(TRYBY.map((t) => t.nazwa)).toEqual(["Orbita", "Punkty widokowe", "Spacer"]);
  });
});

describe("sterowanie w Orbicie", () => {
  const s = sterowanieWTrybie("orbita");

  it("pozwala obracać, przybliżać i przesuwać wokół domu", () => {
    expect(s.enableZoom).toBe(true);
    expect(s.enablePan).toBe(true);
    expect(s.rotateSpeed).toBeGreaterThan(0);
    expect(s.maxDistance).toBeGreaterThan(100);
  });

  it("nie schodzi kamerą pod horyzont celu", () => {
    expect(s.maxPolarAngle).toBeLessThan(Math.PI / 2);
  });

  it("obraca wokół celu ujęcia", () => {
    expect(celSterowania("orbita", { miejsce: [30, 5, 0], cel: [0, 3, 0] })).toEqual([0, 3, 0]);
  });
});

describe("sterowanie w Punktach widokowych", () => {
  const s = sterowanieWTrybie("punkty");

  it("pozwala tylko rozglądać się z miejsca Punktu widokowego, bez przybliżania i przesuwania", () => {
    expect(s.enableZoom).toBe(false);
    expect(s.enablePan).toBe(false);
  });

  it("przeciągnięcie przesuwa widok razem z palcem, jak przy rozglądaniu się", () => {
    expect(s.rotateSpeed).toBeLessThan(0);
  });

  it("pozwala spojrzeć w górę i w dół", () => {
    expect(s.minPolarAngle).toBeLessThan(Math.PI / 4);
    expect(s.maxPolarAngle).toBeGreaterThan((3 * Math.PI) / 4);
  });

  it("obraca wokół punktu tuż przed okiem, w stronę celu, więc kamera praktycznie stoi w miejscu", () => {
    const cel = celSterowania("punkty", { miejsce: [10, 2, 0], cel: [10, 2, -50] });

    expect(cel[0]).toBeCloseTo(10, 6);
    expect(cel[1]).toBeCloseTo(2, 6);
    expect(cel[2]).toBeLessThan(0);
    expect(cel[2]).toBeGreaterThan(-0.05);
    expect(Math.abs(cel[2])).toBeGreaterThanOrEqual(s.minDistance);
    expect(Math.abs(cel[2])).toBeLessThanOrEqual(s.maxDistance);
  });
});

describe("cel Orbity po powrocie z Punktu widokowego", () => {
  const katBiegunowy = (miejsce: [number, number, number], cel: [number, number, number]) =>
    Math.acos((miejsce[1] - cel[1]) / Math.hypot(miejsce[0] - cel[0], miejsce[1] - cel[1], miejsce[2] - cel[2]));

  it("z góry patrzy na środek domu", () => {
    expect(celOrbity([17, 8.5, 49])).toEqual([0, 3, 0]);
  });

  it("z miejsca niżej niż środek domu obniża cel, żeby kamera nie podskoczyła na granicy Orbity", () => {
    for (const miejsce of [[-17.8, 0, -15.7], [0, 1.7, 5.2], [15.8, -1.6, -48.1]] as [number, number, number][]) {
      const cel = celOrbity(miejsce);

      expect([cel[0], cel[2]]).toEqual([0, 0]);
      expect(katBiegunowy(miejsce, cel)).toBeLessThanOrEqual(sterowanieWTrybie("orbita").maxPolarAngle);
    }
  });
});

describe("rozglądanie się z celem w miejscu oka", () => {
  it("obraca wokół punktu przed okiem, a nie w samym oku", () => {
    const cel = celSterowania("punkty", { miejsce: [1, 2, 3], cel: [1, 2, 3] });

    expect(Math.hypot(cel[0] - 1, cel[1] - 2, cel[2] - 3)).toBeGreaterThanOrEqual(sterowanieWTrybie("punkty").minDistance);
  });
});
