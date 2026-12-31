# 32: Moduły kuchni w rejestrze, styl frontów i opis architektury

**What to build:** Rodzaje Modułów (`szuflady`, `drzwi`, `cargo`, `zmywarka`, `zlew`, `kuchenkaGazowa`, `slepy`) i szafek górnych (`drzwi`, `przeszklona`, `okap`, `przerwa`) to wpisy w rejestrze, w tym samym kształcie co meble. Stałe stylu Verdi (front, płycina, ramka, szczelina, występ blatu, listwa, cofnięcie cokołu, okładzina) są jednym obiektem „styl frontów” w kodzie, tak żeby inny styl był osobnym obiektem obok. Styl nie jest parametrem, dopóki Klient nie poprosi o inną kuchnię.

`docs/architektura.md` opisuje warstwy (Parametry → geometria → scena → UI), rejestry, jak dodać rodzaj mebla, Wystroju i Modułu, oraz ujęcia kontrolne i zrzuty. README linkuje do niego.

Refaktor bez zmian widocznych dla Klienta.

**Blocked by:** 31

**Status:** done

- [x] Każdy rodzaj Modułu i szafki górnej jest w rejestrze.
- [x] Stałe stylu Verdi są w jednym obiekcie; `kuchnia.ts` nie ma rozsianych stałych wymiarów frontów.
- [x] `docs/architektura.md` istnieje i jest podlinkowany w README.
- [x] Wszystkie ujęcia kontrolne są identyczne co do piksela z zestawem referencyjnym.
- [x] Testy i `npm run build` przechodzą.
