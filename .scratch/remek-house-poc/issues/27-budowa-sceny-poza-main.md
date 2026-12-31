# 27: Budowa sceny poza main.ts

**What to build:** Kod, który z danych geometrii (bryła, wnętrza, tarasy, Wystrój, okucia, Dojazd) robi obiekty three.js, przenosi się z `main.ts` do `src/scena/`: `sciana`, `taras`, `belka`, `plyta`, `rura`, `oknoDachowe`, `stopien`, `wnetrza`, `skosy`, `obiektDrzwi`, `wystrojKondygnacji`, `nawierzchnia` i wspólne `siatka`/`prostopadloscian`. Moduły dostają materiały i wczytane modele jako argumenty, a nie przez zmienne modułowe `main.ts`.

Refaktor bez zmian widocznych dla Klienta.

**Blocked by:** 26

**Status:** done

- [x] `src/scena/` buduje cały dom (z `dachem` i `poddaszem` do zdejmowania Przekrojem) z Parametrów, materiałów i wczytanych modeli.
- [x] `main.ts` nie zawiera już funkcji budujących siatki.
- [x] Moduły w `src/scena/` nie czytają zmiennych modułowych `main.ts`.
- [x] Wszystkie ujęcia kontrolne są identyczne co do piksela z zestawem referencyjnym.
- [x] Testy i `npm run build` przechodzą.
