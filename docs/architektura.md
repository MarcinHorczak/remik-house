# Architektura

Jak zbudowany jest kod i gdzie wprowadzać kolejne zmiany. Pojęcia pisane wielką literą są w [GLOSSARY.md](../GLOSSARY.md), a jak zmieniać Model w pliku parametrów, opisuje [README](../README.md).

## Warstwy

Dane płyną w jedną stronę: z pliku parametrów do obrazu na ekranie.

1. **Parametry** ([src/parametry/](../src/parametry/)): `wczytajParametry` sprawdza [model/parametry.json](../model/parametry.json) i rzuca błąd z nazwą parametru. Typy wynikają z funkcji czytających ([ADR 0003](adr/0003-wlasna-walidacja-parametrow.md)), więc nowe pole dopisuje się w jednym miejscu: w funkcji, która je czyta.
2. **Geometria** (`bryla.ts`, `parter.ts`, `poddasze.ts`, `tarasy.ts`, `stolarka.ts`, [src/meble/](../src/meble/), [src/wystroj/](../src/wystroj/), [src/kuchnia/](../src/kuchnia/)): czyste funkcje bez three.js. Z Parametrów robią prostopadłościany, pryzmy, rury i przeszkody Spaceru, w metrach, w układzie domu (x na wschód, z na południe, y w górę od ±0,00). Tu są prawie wszystkie testy.
3. **Logika oglądania** (`spacer.ts`, `drzwi.ts`, `stanWidoku.ts`, `tryby.ts`, `slonce.ts`, `jakosc.ts`): kolizje Spaceru, otwieranie drzwi, tryby, przeloty i Przekrój, położenie Słońca. Też bez three.js i z testami.
4. **Scena** ([src/scena/](../src/scena/), `budowa.ts`, `wyglad.ts`, `oswietlenie.ts`, `scenaOkolicy.ts`): z danych geometrii robi obiekty three.js. `budowa.ts` składa cały Model z Okolicą.
5. **Strona** (`obraz.ts`, `widoki.ts`, `drzwiNaScenie.ts`, [src/ui/](../src/ui/)): renderer i obraz, kamera z Orbitą, Widokiem z góry i Przekrojem, sterowanie Spacerem, drzwi i suwaki Słońca.
6. **Punkt składania** ([src/main.ts](../src/main.ts)): tylko łączy moduły ze sobą i uruchamia pętlę klatek. Nowa funkcja trafia do modułu, a w `main.ts` dochodzi najwyżej jego podłączenie.

Współrzędne geometrii zaokrągla się do 0,1 mm jedną funkcją z [src/zaokraglanie.ts](../src/zaokraglanie.ts) (`zaokraglij`, `bryla3`), żeby styczne powierzchnie z różnych modułów leżały dokładnie na sobie; nie kopiuj jej do nowych modułów. Moduły warstw 1–3 nie importują three.js ani DOM. Moduły strony dostają to, czego potrzebują, jako argumenty (np. `stan: () => widoki.stan`), a nie przez zmienne globalne.

## Rejestry rodzajów

Meble z Rzutu, Wystrój i Moduły kuchni mają rejestry: każdy rodzaj to jeden wpis z wczytaniem parametrów tylko tego rodzaju i bryłą. Lista dozwolonych rodzajów i komunikat o nieznanym rodzaju wynikają z rejestru, a poza nim nie ma `switch` po rodzaju.

| Co | Rejestr | Wpis | Testy |
|---|---|---|---|
| Mebel z Rzutu | [src/meble/index.ts](../src/meble/index.ts) | `WpisMebla`: `zTylem`, `wczytaj`, `czesci`, `rura` | [meble.test.ts](../src/meble/meble.test.ts) |
| Wystrój | [src/wystroj/rejestr.ts](../src/wystroj/rejestr.ts) | `WpisWystroju`: `wczytaj`, `zbuduj` | [rejestr.test.ts](../src/wystroj/rejestr.test.ts) |
| Moduł pod blatem | [src/kuchnia/moduly.ts](../src/kuchnia/moduly.ts) | `WpisModulu`: `zbuduj` | [rejestr.test.ts](../src/kuchnia/rejestr.test.ts) |
| Szafka górna | [src/kuchnia/gorne.ts](../src/kuchnia/gorne.ts) | `WpisGornego`: `szafka`, `led`, `wczytaj`, `zbuduj` | jak wyżej |

### Jak dodać rodzaj

1. Dopisz wpis w pliku obok podobnych rodzajów (np. nowy mebel do siedzenia w [src/meble/siedziska.ts](../src/meble/siedziska.ts)) i dodaj go do obiektu rejestru. Kolejność w rejestrze to kolejność w komunikacie o błędzie.
2. Parametry tylko tego rodzaju czyta `wczytaj` wpisu, z `Czytnikiem` i z nazwą elementu w komunikacie (`opis`).
3. Bryłę składaj z części (`CzescWnetrza`) z elementem domu, np. `"meble"` albo `"tapicerka"`. Materiały są wspólne dla wszystkich rodzajów i zmienia się je w `wyglad` pliku parametrów, więc nowy rodzaj nie dostaje własnego materiału, chyba że naprawdę potrzebuje nowego elementu w `ELEMENTY_DOMU`.
4. Dopisz rodzaj do testu rejestru (domyślna wysokość albo wierzch brył) i opisz go w README.

Gotowe modele glTF dodaje się bez kodu: katalog w [public/wystroj/](../public/wystroj/) i element `rodzaj: "model"` w Wystroju ([ADR 0002](adr/0002-gotowe-modele-tylko-dla-elementow-stalego-rozmiaru.md)).

## Styl kuchni

Wymiary frontów, szczelin, blatu, listew i okładziny są w jednym obiekcie `StylFrontow` ([src/kuchnia/styl.ts](../src/kuchnia/styl.ts)); kuchnia używa stylu `VERDI`. Inny styl kuchni to nowy obiekt obok i zmiana stałej `STYL` w [src/kuchnia/index.ts](../src/kuchnia/index.ts). Styl nie jest parametrem, dopóki Klient nie poprosi o inną kuchnię. Kolory frontów i blatu są w `wyglad` pliku parametrów.

## Sprawdzanie, że refaktor nie zmienia obrazu

Testy nie widzą obrazu, więc przy zmianach bez zmian dla Klienta porównuje się zrzuty ujęć kontrolnych ([src/ujeciaKontrolne.ts](../src/ujeciaKontrolne.ts)): Widok startowy, salon, kuchnia, piec, biblioteczka, Widok z góry na parter i salon po zmroku.

1. Na kodzie przed zmianą, w `npm run dev`, w konsoli przeglądarki: `await zrzutyKontrolne("przed")`.
2. Po zmianie, po przeładowaniu strony: `await zrzutyKontrolne("po")`.
3. `npm run zrzuty -- przed po` porównuje zestawy z `.zrzuty/` piksel po pikselu i kończy się błędem, gdy któreś ujęcie się różni.

Zrzuty mają stały rozmiar i jakość, a dzień i godzina Słońca są z parametrów, więc na tej samej maszynie i w tej samej przeglądarce wychodzą identyczne. Przy otwartych drzwiach `zrzutyKontrolne` odmawia, bo ujęcia pokazują dom z zamkniętymi drzwiami. Furtka `zrzutyKontrolne` ([src/dev/zrzuty.ts](../src/dev/zrzuty.ts)) działa tylko w `npm run dev`; w zbudowanej stronie jej nie ma. W tej samej furtce `staniWSpacerze(miejsce, cel)` stawia oglądającego w Spacerze w punkcie `[x, oko, z]` układu domu z wzrokiem na `cel`, np. przed drzwiami wiatrołapu: `staniWSpacerze([-0.3, 1.65, -0.25], [-0.3, 1.2, -0.955])`. Dzięki temu drzwi da się sprawdzić kliknięciem, klawiszem E i przyciskiem bez chodzenia przez pół Działki. Po przeniesieniu pliku do katalogu o tej samej nazwie (np. `kuchnia.ts` do `kuchnia/index.ts`) dev-serwer trzeba uruchomić od nowa.
