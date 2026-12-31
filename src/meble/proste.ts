import type { WpisMebla } from "./wpis";

/** Meble z kilku prostopadłościanów, bez oparcia ani tyłu. */

export const szafa: WpisMebla = {
  czesci: ({ czesc, wglab, caly, h }) => [czesc(wglab(0.02), 0, 0.06, "akcenty"), czesc(caly, 0.06, h(2.2), "fronty", 0.006)],
};

export const szafka: WpisMebla = {
  czesci: ({ czesc, nogi, caly, h }) => [...nogi(0.08, 0.03, "akcenty", 0.03), czesc(caly, 0.08, h(0.5), "meble", 0.012)],
};

export const stolik: WpisMebla = {
  czesci: ({ czesc, nogi, caly, h }) => [...nogi(h(0.45) - 0.04, 0.03, "akcenty", 0.04), czesc(caly, h(0.45) - 0.04, h(0.45), "meble", 0.015)],
};

export const stol: WpisMebla = {
  czesci: ({ czesc, nogi, caly, h }) => [...nogi(h(0.76) - 0.035, 0.06, "meble", 0.03), czesc(caly, h(0.76) - 0.035, h(0.76), "meble", 0.01)],
};

export const umywalka: WpisMebla = {
  czesci: ({ czesc, caly, h }) => [czesc(caly, 0, h(0.85) - 0.06, "fronty", 0.006), czesc(caly, h(0.85) - 0.06, h(0.85), "ceramika", 0.02)],
};

/** Pralka i kocioł: biała bryła z zaokrąglonymi krawędziami. */
const bialaBryla: WpisMebla = {
  czesci: ({ czesc, caly, h }) => [czesc(caly, 0, h(0.85), "ceramika", 0.02)],
};
export const pralka = bialaBryla;
export const kociol = bialaBryla;

export const prysznic: WpisMebla = {
  czesci: ({ czesc, caly, wglab, h }) => [czesc(caly, 0, 0.08, "ceramika", 0.02), czesc(wglab(0.01), 0.08, h(2.0), "szyby")],
};
