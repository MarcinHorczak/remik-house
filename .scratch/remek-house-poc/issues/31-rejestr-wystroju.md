# 31: Rejestr Wystroju

**What to build:** Każdy rodzaj Wystroju (`regal`, `dywan`, `wieszak`, `polana`, `pufa`, `koc`, `obraz`, `lustro`, `recznik`, `lampaStojaca`, `lampkaNocna`, `model`) to jeden wpis w rejestrze w `src/wystroj/`, w tym samym kształcie co rejestr mebli: wczytanie, geometria (bryły, książki, gotowy model), przeszkoda dla Spaceru i miejsce światła lampy.

Unia `ElementWystrojuParametrow` i `switch` po rodzaju w `wystroj.ts` znikają: wynikają z rejestru. Refaktor bez zmian widocznych dla Klienta.

**Blocked by:** 30

**Status:** done

- [x] Każdy rodzaj Wystroju jest w rejestrze; nie ma `switch` po rodzaju Wystroju poza rejestrem.
- [x] Lista dozwolonych rodzajów i komunikat o nieznanym rodzaju wynikają z rejestru.
- [x] Każdy wpis ma test wczytania i geometrii.
- [x] Wszystkie ujęcia kontrolne są identyczne co do piksela z zestawem referencyjnym.
- [x] Testy i `npm run build` przechodzą.
