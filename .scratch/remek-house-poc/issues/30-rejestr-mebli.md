# 30: Rejestr mebli

**What to build:** Każdy rodzaj mebla z Rzutu (`szafa`, `szafka`, `stolik`, `zabudowa`, `lodowka`, `lozko`, `sofa`, `fotel`, `stol`, `krzeslo`, `hoker`, `piec`, `prysznic`, `wanna`, `wc`, `umywalka`, `pralka`, `kociol`) to jeden wpis w rejestrze w `src/meble/`: wczytanie z Parametrów (z `Czytnikiem`), geometria, opcjonalna przeszkoda dla Spaceru i flagi (np. czy potrzebuje `tyl`). Rodzaj z własną logiką ma własny plik, a proste bryły jeden wspólny.

Unia `RodzajMebla`, `MEBLE_Z_TYLEM` i `switch` po rodzaju w `parter.ts` znikają: wynikają z rejestru. Materiały zostają centralnie w `wyglad`; wpis tylko wskazuje, których elementów używa.

Dodanie rodzaju mebla to jeden wpis w rejestrze, test i opis w README. Refaktor bez zmian widocznych dla Klienta.

Uwaga z realizacji: osobnej przeszkody we wpisie nie ma, bo każdy mebel blokuje przejście swoim obrysem. Rura dymowa pieca jest we wpisie `piec` (`rura`). README nie wymienia już rodzajów `zabudowa` i `lodowka`, których nie było w kodzie.

**Blocked by:** 29

**Status:** done

- [x] Każdy rodzaj mebla jest w rejestrze; nie ma `switch` po rodzaju mebla poza rejestrem.
- [x] Lista dozwolonych rodzajów i komunikat o nieznanym rodzaju wynikają z rejestru.
- [x] Każdy wpis ma test wczytania i geometrii.
- [x] Wszystkie ujęcia kontrolne są identyczne co do piksela z zestawem referencyjnym.
- [x] Testy i `npm run build` przechodzą.
