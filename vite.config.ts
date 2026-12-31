import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { defineConfig, type Plugin } from "vite";

/**
 * Zapis zrzutów ujęć kontrolnych (ticket 26) w `.zrzuty/<zestaw>/<nazwa>.png`; działa tylko w `npm run dev`.
 * Strona wysyła zrzuty funkcją `zrzutyKontrolne(zestaw)` z konsoli przeglądarki.
 */
const zapisZrzutow = (): Plugin => ({
  name: "zapis-zrzutow",
  apply: "serve",
  configureServer(serwer) {
    serwer.middlewares.use("/__zrzut", (zadanie, odpowiedz) => {
      const adres = new URL(zadanie.url ?? "", "http://localhost");
      const [zestaw, nazwa] = [adres.searchParams.get("zestaw") ?? "", adres.searchParams.get("nazwa") ?? ""];
      if (zadanie.method !== "POST" || !/^[\w-]+$/.test(zestaw) || !/^[\w-]+$/.test(nazwa)) {
        odpowiedz.statusCode = 400;
        odpowiedz.end();
        return;
      }
      /** Odpowiada błędem z opisem, żeby `zrzutyKontrolne` w przeglądarce go zgłosiło, zamiast czekać bez końca. */
      const blad = (e: unknown) => {
        odpowiedz.statusCode = 500;
        odpowiedz.end(e instanceof Error ? e.message : String(e));
      };
      const czesci: Buffer[] = [];
      zadanie.on("data", (c: Buffer) => czesci.push(c));
      zadanie.on("error", blad);
      zadanie.on("end", () => {
        try {
          const katalog = join(serwer.config.root, ".zrzuty", zestaw);
          mkdirSync(katalog, { recursive: true });
          writeFileSync(join(katalog, `${nazwa}.png`), Buffer.concat(czesci));
          odpowiedz.end();
        } catch (e) {
          blad(e);
        }
      });
    });
  },
});

// Względna ścieżka bazowa: strona działa pod dowolnym adresem GitHub Pages
// (np. https://<konto>.github.io/<repozytorium>/).
export default defineConfig({
  base: "./",
  plugins: [zapisZrzutow()],
});
