import * as THREE from "three";
import { describe, expect, it } from "vitest";
import type { Sciana } from "./parametry";
import { celOrbity, STEROWANIE_ORBITY, TRYBY, poleWidzenia, PRZEKROJE, przekrojZGory, ujecieZGory, zdjete } from "./tryby";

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

describe("Widok z góry", () => {
  it("zmienia Przekrój Całość na Poddasze, żeby od razu widać było wnętrza; Poddasze i Parter zostawia", () => {
    expect(przekrojZGory("calosc")).toBe("poddasze");
    expect(przekrojZGory("poddasze")).toBe("poddasze");
    expect(przekrojZGory("parter")).toBe("parter");
  });

  const obrys = { dlugosc: 12, szerokosc: 7.4 };
  const [L, W] = [obrys.dlugosc / 2, obrys.szerokosc / 2];
  /** Środek każdej ściany zewnętrznej w układzie domu: północ to −z, wschód to +x. */
  const srodekSciany: Record<Sciana, [number, number]> = {
    polnocna: [0, -W],
    poludniowa: [0, W],
    zachodnia: [-L, 0],
    wschodnia: [L, 0],
  };
  /** Punkt (x, y, z) na ekranie kamery ustawionej na ujęcie, jak w przelocie: x, y od −1 do 1 w kadrze. */
  const naEkranie = (wejscie: Sciana, podloga: number, proporcja: number, punkt: [number, number, number]) => {
    const u = ujecieZGory({ obrys, wejscie, podloga, proporcja });
    const kamera = new THREE.PerspectiveCamera(poleWidzenia("orbita", proporcja), proporcja, 0.1, 1000);
    kamera.position.set(...u.miejsce);
    kamera.lookAt(...u.cel);
    kamera.updateMatrixWorld();
    return new THREE.Vector3(...punkt).project(kamera);
  };

  it("patrzy pionowo w dół na środek podłogi kondygnacji", () => {
    const u = ujecieZGory({ obrys, wejscie: "polnocna", podloga: 3.1, proporcja: 16 / 9 });
    const [dx, dy, dz] = [u.miejsce[0] - u.cel[0], u.miejsce[1] - u.cel[1], u.miejsce[2] - u.cel[2]];

    expect(u.cel).toEqual([0, 3.1, 0]);
    expect(dy).toBeGreaterThan(5);
    expect((Math.atan2(Math.hypot(dx, dz), dy) * 180) / Math.PI).toBeLessThan(0.1);
  });

  it("ma wejście u dołu ekranu, przy każdej ścianie", () => {
    for (const wejscie of ["polnocna", "poludniowa", "zachodnia", "wschodnia"] as const) {
      const [x, z] = srodekSciany[wejscie];
      const ekran = naEkranie(wejscie, 0, 16 / 9, [x, 0, z]);

      expect(ekran.y, wejscie).toBeLessThan(-0.3);
      expect(Math.abs(ekran.x), wejscie).toBeLessThan(0.01);
    }
  });

  it("mieści cały obrys domu w kadrze na komputerze i na telefonie w pionie i w poziomie", () => {
    for (const proporcja of [16 / 9, 4 / 3, 375 / 812, 812 / 375]) {
      for (const [x, z] of [[-L, -W], [L, -W], [L, W], [-L, W]] as [number, number][]) {
        const ekran = naEkranie("polnocna", 0, proporcja, [x, 0, z]);

        expect(Math.abs(ekran.x), `${proporcja}`).toBeLessThan(1);
        expect(Math.abs(ekran.y), `${proporcja}`).toBeLessThan(1);
      }
    }
  });

  it("nie oddala się bez potrzeby: obrys zajmuje większą część kadru", () => {
    for (const proporcja of [16 / 9, 375 / 812]) {
      const [a, b] = [naEkranie("polnocna", 0, proporcja, [-L, 0, -W]), naEkranie("polnocna", 0, proporcja, [L, 0, W])];
      const zajete = Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) / 2;

      expect(zajete, `${proporcja}`).toBeGreaterThan(0.6);
    }
  });
});
