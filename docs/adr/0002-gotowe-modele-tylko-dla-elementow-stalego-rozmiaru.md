# Gotowe modele tylko dla elementów o stałym rozmiarze

Klient chce wnętrz z Wystrojem i lepszej stolarki. Gotowe modele glTF (CC0) wyglądają lepiej niż bryły z kodu, ale nie dają się zmieniać parametrami. Dlatego wyjątek od [ADR 0001](0001-model-generowany-z-parametrow.md) obejmuje tylko elementy, których rozmiar nie zależy od parametrów domu: klamki, zawiasy, lampy, rośliny i drobny Wystrój. Stolarka (ościeżnice, ramy, skrzydła, panele drzwi), meble z Rzutu i regały dalej powstają w kodzie z parametrów, bo Uwagi Klienta zmieniają ich wymiary.

## Considered Options

- **Gotowe modele okien i drzwi z katalogów producentów albo bibliotek**: wyglądają najlepiej, ale po rozciągnięciu do wymiaru z parametrów mają zniekształcone ramy, a zmiana typu „okno 20 cm szersze” przestaje być edycją jednej wartości.
- **Wszystko w kodzie**: zgodne z ADR 0001, ale rośliny, lampy i drobiazgi z Wizualizacji wychodzą w kodzie wyraźnie gorzej.

## Consequences

- Gotowe modele leżą w repozytorium jako statyczne pliki z licencją CC0 i są skalowane tylko proporcjonalnie, nigdy rozciągane.
