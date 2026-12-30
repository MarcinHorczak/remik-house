# Specyfikacja: symulacja domu na Działce (POC)

Pojęcia pisane wielką literą (Model, Działka, Okolica, Dojazd, Klient, Uwaga, Rzut, Wizualizacja) są zdefiniowane w [GLOSSARY.md](../GLOSSARY.md).

## Cel

Interaktywna, trójwymiarowa symulacja **jednego** planowanego domu typu nowoczesna stodoła, stojącego na Działce **247001_1.0003.1448** (Mysłowice, obręb Dziećkowice), razem z Okolicą w promieniu 200 m.

- To POC: publiczny link bez logowania i bez hasła.
- Interfejs tylko po polsku. Model działa na komputerze i na telefonie.
- Klient ogląda Model przez link, a Uwagi przekazuje poza aplikacją (mailem albo telefonem).
- Model zmienia się przez edycję pliku parametrów i ponowną publikację. Na stronie nie ma trybu edycji.
- Zawsze istnieje tylko jedna, aktualna wersja Modelu.

## Źródła

Pliki w [docs/projekt/](projekt/):

| Plik | Zawartość |
|---|---|
| `rzut-parteru-i-poddasza.png` | Rzuty parteru i poddasza, skala 1:100 |
| `wizualizacja-zewnetrzna-pd-wsch.webp` | Widok z zewnątrz od południowego wschodu |
| `wizualizacja-biblioteczka.webp` | Wnętrze poddasza (biblioteczka) |
| `zdjecie-dzialki.webp` | Zdjęcie z najbardziej wysuniętego na południe punktu Działki, w kierunku północnym, z widoczną drogą do ul. Długiej |

**Gdy źródła się różnią:** o geometrii (wymiary, układ ścian, położenie otworów) decyduje Rzut, a o wyglądzie (materiały, kolory, detale) decyduje Wizualizacja. Wyjątek: w szczycie wschodnim są dwa wysokie okna, tak jak na Wizualizacji, a w szczycie zachodnim jedno okno, tak jak na Rzucie.

## Dom

Wszystkie wartości poniżej są parametrami, które można zmienić.

**Bryła**
- Obrys zewnętrzny 12,00 × 7,40 m. Dach dwuspadowy, kalenica wzdłuż dłuższej osi.
- Parter: 2,70 m w świetle. Strop: 0,30 m.
- Ścianka kolankowa: 0,50 m. Dach: 45°, kalenica ok. 8 m nad terenem.
- ±0,00 parteru = średnia wysokość terenu pod obrysem domu + 0,30 m. Teren pod domem i tarasami jest lokalnie wyrównany.
- Okapy: ok. 0,5 m wzdłuż dłuższych ścian i ok. 0,4 m przy szczytach, z drewnianą podbitką. W szczycie ozdobny drewniany wiązar.
- Komin z ciemnej cegły w północnej połaci, nad kominkiem.
- Okna dachowe zgodnie z Rzutem poddasza.

**Tarasy**
- Taras zadaszony od wschodu: 2,05 × 6,80 m, dach jednospadowy z blachy na 4 drewnianych słupach z zastrzałami.
- Taras odkryty od południa, bez zadaszenia.
- Oba tarasy to podest z desek 0,30 m nad terenem, ze schodkami.

**Materiały**
- Dach: grafitowa blacha na rąbek, z rynnami i rurami spustowymi.
- Ściany: biały tynk. Pionowa deska w odcieniu modrzewia na fragmencie ściany południowej i w trójkątach szczytów.
- Stolarka okienna i drzwiowa: grafitowa.

**Wnętrza** (etap 4)
- Ściany działowe, drzwi, schody i podłogi.
- Skosy poddasza z odsłoniętymi krokwiami i jętkami, obite deską.
- Uproszczone meble ustawione według symboli z Rzutu.

## Ustawienie na Działce

- Działka ma ok. 2 360 m².
  - Główna część to czworokąt ok. 35 × 65 m. Dłuższa oś biegnie z południowego zachodu na północny wschód (ok. 35°).
  - Od północnego wschodu odchodzi wąski klin Działki: ok. 6 m szerokości przy głównej części i ok. 36 m długości. Dochodzi do ul. Długiej.
- Sąsiedztwo:
  - od południowego zachodu działka 1472 ze stromym stokiem (do ok. 259,7 m n.p.m.), na którym rośnie tylko kilka niskich drzew;
  - od południowego wschodu i od południa wysoki las (głównie modrzewie, ok. 17 m), tuż za granicą południowo-wschodnią;
  - od północnego zachodu domy sąsiadów.
- Teren według NMT z GUGiK:
  - narożnik południowy: ok. 252,9 m n.p.m.;
  - narożnik zachodni: ok. 246,6 m;
  - narożnik północny: ok. 244,4 m;
  - narożnik wschodni: ok. 245,6 m;
  - koniec klina przy ul. Długiej: ok. 242,9 m.
  - Działka opada równomiernie z południa na północ, o ok. 8–9 m na długości (ok. 13%). Nie ma na niej płaskiej części.
- Dom stoi w północno-wschodniej połowie głównej części Działki, blisko klina dojazdowego, przesunięty o 5 m w stronę ul. Słowików (na północny zachód, wzdłuż kalenicy). Szczyt zachodni stoi ok. 12 m od północno-zachodniej granicy Działki.
- Kalenica biegnie równolegle do granic Działki (ok. 125°/305°). Taras jest od południowego zachodu.
- Las od południowego wschodu i stok sąsiedniej działki od południowego zachodu są widoczne za domem, razem z prawdziwymi drzewami.
- Na Działce:
  - drzewa w obrysie domu i tarasów, z buforem 2 m, są usunięte;
  - drzewa w pasie 15 m wzdłuż granicy z lasem (południowo-wschodniej) są usunięte, a sam las za granicą zostaje;
  - pozostałe drzewa na Działce zostają;
  - w granicach Działki widać zdjęcie lotnicze, tak jak w Okolicy (bez trawnika);
  - granica Działki jest zaznaczona na terenie.
- Ogrodzenie, podjazd i reszta zagospodarowania dojdą później.

## Dojazd

- Droga z kruszywa szerokości 5 m.
- Dojazd prowadzi z ul. Długiej wąskim klinem Działki od północnego wschodu do domu.
- Przebieg jest parametrem i można go później dopracować.

## Okolica

Obszar w promieniu 200 m od granic Działki, czyli ok. 470 × 500 m.

- **Teren**: numeryczny model terenu z LiDAR (GUGiK). Stok jest pokazany dokładnie według danych, bez upiększania.
- **Zdjęcie lotnicze**: ortofotomapa nałożona na teren.
- **Budynki**:
  - modele LOD2 z GUGiK tam, gdzie są dostępne;
  - w pozostałych miejscach obrysy z BDOT10k z wysokością wyliczoną z LiDAR (NMPT);
  - w uproszczonej formie, bez tekstur;
  - wszystkie z dachem w kolorze odczytanym z ortofotomapy;
  - w najbliższym sąsiedztwie (do ok. 60 m od granic Działki) z jasnymi ścianami, a dalej ze ścianami szarymi, żeby dom się wyróżniał. Prawdziwych kolorów ścian nie ma w danych GUGiK.
- **Drzewa**: uproszczone drzewa w prawdziwych miejscach i z prawdziwą wysokością z NMPT.

## Oglądanie

- **Orbita**: obracanie i przybliżanie wokół domu.
- **Spacer**:
  - widok z wysokości oczu 1,65 m;
  - nie da się przechodzić przez ściany;
  - schodami można wejść na poddasze;
  - pod skosy niższe niż ok. 1,6 m nie da się wejść.
  - Na telefonie Spacer obsługuje się wirtualnym joystickiem.
- **Słońce**: suwak daty i godziny z prawdziwym położeniem słońca dla Działki i z cieniami.
- **Przełączanie trybów**: między Orbitą a Spacerem.
- **Widok startowy**: ujęcie z narożnika wschodniego Działki, na wysokości oczu, skierowane na dom. Strona otwiera się nim w Orbicie i od niego zaczyna się Spacer.
- **Bez Punktów widokowych**: aplikacja nie ma listy gotowych ujęć; zostały wycofane.
- **Bez tytułu na ekranie**: Model nie ma nad sobą żadnego napisu z tytułem (np. „Dom na Działce”) w rogu ekranu. Tytuł może zostać tylko na karcie przeglądarki.
- **Realizm**: umiarkowany. Prawdziwe materiały (tekstury blachy, deski i tynku), cienie i niebo, bez fotorealistycznego renderingu. Na telefonie jakość automatycznie spada.

## Technika

- Model powstaje w kodzie z jednego pliku parametrów, zobacz [ADR 0001](adr/0001-model-generowany-z-parametrow.md).
- Wyświetlanie: przeglądarka 3D w przeglądarce internetowej.
- Dane Okolicy pobiera i przetwarza jednorazowo skrypt uruchamiany lokalnie. Wynik to statyczne pliki w repozytorium. Strona w trakcie działania nie łączy się z żadnym API.
- Hosting: GitHub Pages z **publicznego** repozytorium, bez serwera i bez backendu.
  - Rzuty, Wizualizacje i identyfikator Działki będą widoczne w repozytorium dla każdego.
  - Repozytorium i konto GitHub zakłada autor.

## Etapy

Każdy etap kończy się wersją, którą można pokazać Klientowi.

1. **Dom i Okolica w Orbicie.** Bryła domu z otworami, tarasami i materiałami, plus teren, ortofotomapa, budynki, drzewa i Dojazd. Strona otwiera się Widokiem startowym z narożnika wschodniego Działki. Etap kończy się publikacją na GitHub Pages.
2. **Przełączanie trybów.** Punkty widokowe zostały zrobione, a potem wycofane.
3. **Słońce**: suwak daty i godziny z cieniami.
4. **Spacer, potem wnętrza.** Chodzenie po Działce, wejście do domu i na poddasze.

## Poza zakresem POC

- Punkty widokowe (lista gotowych ujęć).
- Zgłaszanie Uwag w aplikacji.
- Wersjonowanie Modelu.
- Logowanie i hasła.
- Tryb edycji na stronie.
- Obsługa wielu domów.
- Ogrodzenie i szczegółowe zagospodarowanie Działki.
- Szczegółowy wystrój wnętrz.
