/**
 * Porównuje dwa zestawy zrzutów ujęć kontrolnych z `.zrzuty/` (ticket 26) piksel po pikselu.
 * Użycie: `npm run zrzuty -- <zestaw odniesienia> <zestaw do sprawdzenia>`. Kończy się kodem 1, gdy choć jedno
 * ujęcie się różni albo brakuje go w którymś zestawie.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { odczytajPng } from "./png.ts";

const [odniesienie, sprawdzany] = process.argv.slice(2);
if (!odniesienie || !sprawdzany) {
  console.error("Użycie: npm run zrzuty -- <zestaw odniesienia> <zestaw do sprawdzenia>");
  process.exit(2);
}
const katalog = (zestaw: string) => join(".zrzuty", zestaw);
for (const zestaw of [odniesienie, sprawdzany]) {
  if (!existsSync(katalog(zestaw))) {
    console.error(`Brak zestawu ${katalog(zestaw)}`);
    process.exit(2);
  }
}
const nazwy = [...new Set([odniesienie, sprawdzany].flatMap((z) => readdirSync(katalog(z)).filter((p) => p.endsWith(".png"))))].sort();
let rozne = 0;
for (const nazwa of nazwy) {
  const [a, b] = [odniesienie, sprawdzany].map((z) => join(katalog(z), nazwa));
  if (!existsSync(a!) || !existsSync(b!)) {
    console.log(`${nazwa}: brak w ${existsSync(a!) ? sprawdzany : odniesienie}`);
    rozne++;
    continue;
  }
  const [obrazA, obrazB] = [odczytajPng(readFileSync(a!)), odczytajPng(readFileSync(b!))];
  if (obrazA.szerokosc !== obrazB.szerokosc || obrazA.wysokosc !== obrazB.wysokosc) {
    console.log(`${nazwa}: inny rozmiar`);
    rozne++;
    continue;
  }
  let piksele = 0;
  for (let i = 0; i < obrazA.piksele.length; i += 3) {
    if (obrazA.piksele[i] !== obrazB.piksele[i] || obrazA.piksele[i + 1] !== obrazB.piksele[i + 1] || obrazA.piksele[i + 2] !== obrazB.piksele[i + 2]) piksele++;
  }
  console.log(`${nazwa}: ${piksele === 0 ? "identyczny" : `${piksele} różnych pikseli`}`);
  if (piksele > 0) rozne++;
}
process.exit(rozne > 0 ? 1 : 0);
