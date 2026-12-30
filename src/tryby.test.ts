import { describe, expect, it } from "vitest";
import { celOrbity, STEROWANIE_ORBITY, TRYBY } from "./tryby";

describe("tryby oglądania", () => {
  it("mają polskie nazwy: Orbita i Spacer", () => {
    expect(TRYBY.map((t) => t.nazwa)).toEqual(["Orbita", "Spacer"]);
  });
});

describe("sterowanie w Orbicie", () => {
  const s = STEROWANIE_ORBITY;

  it("pozwala obracać, przybliżać i przesuwać wokół domu", () => {
    expect(s.enableZoom).toBe(true);
    expect(s.enablePan).toBe(true);
    expect(s.rotateSpeed).toBeGreaterThan(0);
    expect(s.maxDistance).toBeGreaterThan(100);
  });

  it("nie schodzi kamerą pod horyzont celu", () => {
    expect(s.maxPolarAngle).toBeLessThan(Math.PI / 2);
  });
});

describe("cel Orbity po powrocie ze Spaceru", () => {
  const katBiegunowy = (miejsce: [number, number, number], cel: [number, number, number]) =>
    Math.acos((miejsce[1] - cel[1]) / Math.hypot(miejsce[0] - cel[0], miejsce[1] - cel[1], miejsce[2] - cel[2]));

  it("z góry patrzy na środek domu", () => {
    expect(celOrbity([17, 8.5, 49])).toEqual([0, 3, 0]);
  });

  it("z miejsca niżej niż środek domu obniża cel, żeby kamera nie podskoczyła na granicy Orbity", () => {
    for (const miejsce of [[-17.8, 0, -15.7], [0, 1.7, 5.2], [15.8, -1.6, -48.1]] as [number, number, number][]) {
      const cel = celOrbity(miejsce);

      expect([cel[0], cel[2]]).toEqual([0, 0]);
      expect(katBiegunowy(miejsce, cel)).toBeLessThanOrEqual(STEROWANIE_ORBITY.maxPolarAngle);
    }
  });
});
