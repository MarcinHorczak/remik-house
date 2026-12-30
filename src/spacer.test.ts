import { describe, expect, it } from "vitest";
import plik from "../model/parametry.json";
import { bryla } from "./bryla";
import { wczytajParametry } from "./parametry";
import { kierunekRuchu, krok, obrocWzrok, opisDomu, stopyNaStart, swiatSpaceru, wychylenieJoysticka, wzrokNaCel, type Stopy } from "./spacer";

const plaski = () => -0.3;

describe("Spacer po terenie", () => {
  it("krok przesuwa stopy i stawia je na terenie", () => {
    const swiat = swiatSpaceru({ teren: plaski });

    expect(krok(swiat, { x: 0, y: -0.3, z: 0 }, [1, -2])).toEqual({ x: 1, y: -0.3, z: -2 });
  });

  it("na stoku stopy podążają za spadkiem terenu", () => {
    const swiat = swiatSpaceru({ teren: (x) => 0.1 * x });

    expect(krok(swiat, { x: 0, y: 0, z: 0 }, [0.5, 0]).y).toBeCloseTo(0.05);
  });
});

describe("Spacer przy ścianach", () => {
  // Dom 12 × 7,4 m ze środkiem w (0, 0).
  const dom: [number, number][] = [
    [-6, -3.7],
    [6, -3.7],
    [6, 3.7],
    [-6, 3.7],
  ];
  const swiat = swiatSpaceru({ teren: plaski, przeszkody: [dom] });

  it("nie da się wejść w ścianę", () => {
    const przedScianaPolnocna = { x: 0, y: -0.3, z: -4.1 };

    expect(krok(swiat, przedScianaPolnocna, [0, 0.5])).toEqual(przedScianaPolnocna);
  });

  it("idąc ukośnie na ścianę, przesuwa się wzdłuż niej", () => {
    const po = krok(swiat, { x: 0, y: -0.3, z: -4.1 }, [0.3, 0.3]);

    expect(po.x).toBeCloseTo(0.3);
    expect(po.z).toBeCloseTo(-4.1);
  });

  it("zatrzymuje się z odstępem od lica, a nie dopiero na nim", () => {
    expect(krok(swiat, { x: 0, y: -0.3, z: -4.1 }, [0, 0.25]).z).toBe(-4.1);
  });
});

describe("Spacer po tarasie", () => {
  const prostokat = (x0: number, z0: number, x1: number, z1: number): [number, number][] => [
    [x0, z0],
    [x1, z0],
    [x1, z1],
    [x0, z1],
  ];
  // Podest 30 cm nad terenem i dwa stopnie po 10 cm przy jego południowej krawędzi, od x = 1 do x = 2.
  const swiat = swiatSpaceru({
    teren: plaski,
    podesty: [
      { obrys: prostokat(0, 0, 4, 2), wierzch: 0 },
      { obrys: prostokat(1, 2, 2, 2.3), wierzch: -0.1 },
      { obrys: prostokat(1, 2, 2, 2.6), wierzch: -0.2 },
    ],
  });
  const naprzod = (stopy: { x: number; y: number; z: number }, kroki: number, ruch: [number, number]) => {
    for (let i = 0; i < kroki; i++) stopy = krok(swiat, stopy, ruch);
    return stopy;
  };

  it("z boku nie da się wejść na podest", () => {
    const przedPodestem = naprzod({ x: 3, y: -0.3, z: 3 }, 20, [0, -0.1]);

    expect(przedPodestem.y).toBeCloseTo(-0.3);
    expect(przedPodestem.z).toBeGreaterThan(2);
  });

  it("po schodkach wchodzi się na podest", () => {
    const naPodescie = naprzod({ x: 1.5, y: -0.3, z: 3.5 }, 30, [0, -0.1]);

    expect(naPodescie.z).toBeLessThan(1);
    expect(naPodescie.y).toBeCloseTo(0);
  });

  it("z podestu schodzi się z powrotem na teren", () => {
    const naTerenie = naprzod({ x: 3, y: 0, z: 1 }, 30, [0, 0.1]);

    expect(naTerenie.z).toBeGreaterThan(3);
    expect(naTerenie.y).toBeCloseTo(-0.3);
  });
});

describe("Spacer wokół domu z parametrów", () => {
  const p = wczytajParametry(plik);
  const b = bryla(p);
  const teren = -p.parter.nadTerenem;
  const swiat = swiatSpaceru({ teren: () => teren, ...opisDomu(p, b) });
  const taras = (nazwa: string) => b.tarasy.find((t) => t.nazwa === nazwa)!;
  const idz = (stopy: Stopy, kroki: number, ruch: [number, number]) => {
    for (let i = 0; i < kroki; i++) stopy = krok(swiat, stopy, ruch);
    return stopy;
  };

  it("schodkami tarasu południowego wchodzi się na podest, ale nie dalej, do domu", () => {
    const najnizszy = taras("poludniowy").stopnie.at(-1)!;
    const x = (najnizszy.od[0] + najnizszy.do[0]) / 2;

    const stopy = idz({ x, y: teren, z: najnizszy.do[2] + 1 }, 100, [0, -0.1]);

    expect(stopy.y).toBeCloseTo(teren + p.tarasy.wysokoscPodestu);
    expect(stopy.z).toBeGreaterThan(p.obrys.szerokosc / 2);
  });

  it("obok schodków nie wchodzi się na taras południowy", () => {
    const podest = taras("poludniowy").podest;
    const stopy = idz({ x: podest.do[0] - 0.5, y: teren, z: podest.do[2] + 2 }, 50, [0, -0.1]);

    expect(stopy.y).toBeCloseTo(teren);
    expect(stopy.z).toBeGreaterThan(podest.do[2]);
  });

  it("schodkami tarasu wschodniego wchodzi się na podest, a słupy zadaszenia zatrzymują", () => {
    const najnizszy = taras("wschodni").stopnie.at(-1)!;
    const z = (najnizszy.od[2] + najnizszy.do[2]) / 2;

    const naPodescie = idz({ x: najnizszy.do[0] + 1, y: teren, z }, 100, [-0.1, 0]);

    expect(naPodescie.y).toBeCloseTo(teren + p.tarasy.wysokoscPodestu);
    expect(naPodescie.x).toBeGreaterThan(p.obrys.dlugosc / 2);
    const slup = taras("wschodni").zadaszenie!.slupy[0]!;
    const przySlupie = idz(
      { x: (slup.od[0] + slup.do[0]) / 2, y: teren + p.tarasy.wysokoscPodestu, z: slup.od[2] - 1 },
      20,
      [0, 0.1],
    );
    expect(przySlupie.z).toBeLessThan(slup.od[2]);
  });

  it("dookoła domu da się obejść, ale nie wejść do środka przez ścianę", () => {
    const przyPolnocnej = idz({ x: 0, y: teren, z: -p.obrys.szerokosc / 2 - 2 }, 50, [0, 0.1]);

    expect(przyPolnocnej.z).toBeLessThan(-p.obrys.szerokosc / 2);
    const przyZachodniej = idz({ x: -p.obrys.dlugosc / 2 - 2, y: teren, z: 0 }, 50, [0.1, 0]);
    expect(przyZachodniej.x).toBeLessThan(-p.obrys.dlugosc / 2);
  });
});

describe("sterowanie Spacerem", () => {
  it("naprzód to kierunek patrzenia w rzucie, a w bok to w prawo od niego", () => {
    const [x, z] = kierunekRuchu(0, 1, 0, 2);
    expect(x).toBeCloseTo(0);
    expect(z).toBeCloseTo(-2);
    const [xl, zl] = kierunekRuchu(Math.PI / 2, 1, 0, 1);
    expect(xl).toBeCloseTo(-1);
    expect(zl).toBeCloseTo(0);
    const [xb, zb] = kierunekRuchu(0, 0, 1, 1);
    expect(xb).toBeCloseTo(1);
    expect(zb).toBeCloseTo(0);
  });

  it("idąc ukośnie, nie idzie szybciej niż prosto", () => {
    expect(Math.hypot(...kierunekRuchu(0.3, 1, 1, 1.4))).toBeCloseTo(1.4);
  });

  it("wzrok skierowany na cel: przed siebie wzdłuż −z, w lewo wzdłuż −x, w górę pod kątem", () => {
    expect(wzrokNaCel([0, 0, 0], [0, 0, -5])).toEqual({ odchylenie: 0, pochylenie: 0 });
    expect(wzrokNaCel([0, 0, 0], [-5, 0, 0]).odchylenie).toBeCloseTo(Math.PI / 2);
    expect(wzrokNaCel([0, 0, 0], [0, 5, -5]).pochylenie).toBeCloseTo(Math.PI / 4);
  });

  it("przeciągnięcie przesuwa widok razem z palcem: w prawo obraca w lewo, w dół podnosi wzrok", () => {
    const po = obrocWzrok({ odchylenie: 0, pochylenie: 0 }, 50, 50);

    expect(po.odchylenie).toBeGreaterThan(0);
    expect(po.pochylenie).toBeGreaterThan(0);
  });

  it("nie da się spojrzeć dalej niż pionowo w górę albo w dół", () => {
    expect(obrocWzrok({ odchylenie: 0, pochylenie: 0 }, 0, 100000).pochylenie).toBeLessThan(Math.PI / 2);
    expect(obrocWzrok({ odchylenie: 0, pochylenie: 0 }, 0, -100000).pochylenie).toBeGreaterThan(-Math.PI / 2);
  });

  it("joystick wychylony w górę to naprzód, w prawo to w bok, najwyżej pełne wychylenie", () => {
    expect(wychylenieJoysticka(0, -40, 40)).toEqual({ naprzod: 1, wBok: 0 });
    const wPrawo = wychylenieJoysticka(20, 0, 40);
    expect(wPrawo.naprzod).toBeCloseTo(0);
    expect(wPrawo.wBok).toBeCloseTo(0.5);
    const daleko = wychylenieJoysticka(300, -300, 40);
    expect(Math.hypot(daleko.naprzod, daleko.wBok)).toBeCloseTo(1);
  });

  it("joystick ledwo poruszony palcem stoi", () => {
    expect(wychylenieJoysticka(2, -3, 40)).toEqual({ naprzod: 0, wBok: 0 });
  });
});

describe("wejście w Spacer i granica Okolicy", () => {
  const p = wczytajParametry(plik);
  const b = bryla(p);
  const teren = -p.parter.nadTerenem;
  const obszar: [number, number][] = [
    [-100, -100],
    [100, -100],
    [100, 100],
    [-100, 100],
  ];
  const swiat = swiatSpaceru({ teren: () => teren, obszar, ...opisDomu(p, b) });

  it("na tarasie staje się na podeście", () => {
    const podest = b.tarasy.find((t) => t.nazwa === "poludniowy")!.podest;
    const stopy = stopyNaStart(swiat, (podest.od[0] + podest.do[0]) / 2, (podest.od[2] + podest.do[2]) / 2);

    expect(stopy?.y).toBeCloseTo(teren + p.tarasy.wysokoscPodestu);
  });

  it("w domu i poza Okolicą nie da się zacząć Spaceru", () => {
    expect(stopyNaStart(swiat, 0, 0)).toBeNull();
    expect(stopyNaStart(swiat, 150, 0)).toBeNull();
    expect(stopyNaStart(swiat, 20, 20)).toEqual({ x: 20, y: teren, z: 20 });
  });

  it("nie da się wyjść poza Okolicę", () => {
    let stopy: Stopy = { x: 99, y: teren, z: 0 };
    for (let i = 0; i < 30; i++) stopy = krok(swiat, stopy, [0.1, 0]);

    expect(stopy.x).toBeLessThanOrEqual(100);
  });
});
