import { describe, expect, it } from "vitest";
import { celOrbity, STEROWANIE_ORBITY, TRYBY, poleWidzenia, PRZEKROJE, zdjete } from "./tryby";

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

describe("pole widzenia", () => {
  /** Poziomy kąt widzenia w stopniach z pionowego i proporcji ekranu. */
  const poziome = (pionowe: number, proporcja: number) => (2 * Math.atan(Math.tan((pionowe * Math.PI) / 360) * proporcja) * 180) / Math.PI;

  it("w Spacerze ma ok. 80° w poziomie na komputerze i na telefonie w pionie i w poziomie", () => {
    for (const proporcja of [16 / 9, 4 / 3, 375 / 812, 812 / 375]) {
      expect(poziome(poleWidzenia("spacer", proporcja), proporcja)).toBeCloseTo(80, 5);
    }
  });

  it("w Orbicie zostaje jak było: 45° w pionie i co najmniej 55° w poziomie na wąskim ekranie", () => {
    expect(poleWidzenia("orbita", 16 / 9)).toBe(45);
    expect(poziome(poleWidzenia("orbita", 375 / 812), 375 / 812)).toBeCloseTo(55, 5);
  });
});

describe("Przekrój", () => {
  it("ma przełącznik Całość, Poddasze, Parter w tej kolejności", () => {
    expect(PRZEKROJE.map((p) => p.nazwa)).toEqual(["Całość", "Poddasze", "Parter"]);
  });

  it("Całość niczego nie zdejmuje, Poddasze zdejmuje dach, a Parter dach i poddasze ponad stropem", () => {
    expect(zdjete("calosc", 3)).toEqual({ dach: false, poddasze: false, ponad: Infinity });
    expect(zdjete("poddasze", 3)).toEqual({ dach: true, poddasze: false, ponad: Infinity });
    expect(zdjete("parter", 3)).toEqual({ dach: true, poddasze: true, ponad: 3 });
  });
});
