import { describe, expect, it } from "vitest";
import { przelot } from "./przelot";
import type { Ujecie } from "./widok";

const z: Ujecie = { miejsce: [0, 10, 0], cel: [0, 3, 0] };
const na: Ujecie = { miejsce: [40, 2, 0], cel: [40, 2, -20] };

describe("przelot kamery między ujęciami", () => {
  it("zaczyna się w ujęciu wyjściowym i kończy dokładnie w docelowym", () => {
    expect(przelot(z, na, 0)).toEqual(z);
    expect(przelot(z, na, 1)).toEqual(na);
  });

  it("w połowie czasu jest w połowie drogi", () => {
    expect(przelot(z, na, 0.5)).toEqual({ miejsce: [20, 6, 0], cel: [20, 2.5, -10] });
  });

  it("rusza i hamuje łagodnie, bez skoku na początku i na końcu", () => {
    expect(przelot(z, na, 0.05).miejsce[0]).toBeLessThan(40 * 0.05 * 0.5);
    expect(przelot(z, na, 0.95).miejsce[0]).toBeGreaterThan(40 - 40 * 0.05 * 0.5);
  });

  it("poza czasem przelotu stoi w ujęciu wyjściowym albo docelowym", () => {
    expect(przelot(z, na, -1)).toEqual(z);
    expect(przelot(z, na, 2)).toEqual(na);
  });
});
