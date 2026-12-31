# 29: Typy Parametrów z funkcji czytających

**What to build:** Typy Parametrów wynikają z funkcji, które je czytają (`ReturnType<…>`), a nie z osobnych interfejsów ([ADR 0003](../../../docs/adr/0003-wlasna-walidacja-parametrow.md)). `parametry.ts` (ok. 1000 linii) rozpada się na moduły w `src/parametry/`: `Czytnik`, bryła i otwory, parter, poddasze, kuchnia, tarasy, Wystrój, wygląd, Okolica i Widok startowy. Każdy moduł czyta swój fragment pliku i eksportuje jego typ.

Komunikaty błędów zostają bez zmian (te same teksty, ścieżki i nazwy elementów). Refaktor bez zmian widocznych dla Klienta.

**Blocked by:** 28

**Status:** done

- [x] Żaden typ Parametrów nie jest pisany ręcznie obok funkcji, która go czyta.
- [x] `src/parametry/` zastępuje `parametry.ts`; reszta kodu importuje typy z nowych modułów (przez `src/parametry/index.ts`, więc importy `./parametry` się nie zmieniły).
- [x] Wszystkie istniejące testy komunikatów błędów przechodzą bez zmian w oczekiwanych tekstach.
- [x] Wszystkie ujęcia kontrolne są identyczne co do piksela z zestawem referencyjnym.
- [x] Testy i `npm run build` przechodzą.
