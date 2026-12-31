# Remek House

Trójwymiarowy Model domu na Działce (POC). Specyfikacja: [docs/spec.md](docs/spec.md), pojęcia: [GLOSSARY.md](GLOSSARY.md), budowa kodu i jak dodać nowy rodzaj mebla czy Wystroju: [docs/architektura.md](docs/architektura.md).

## Zmiana Modelu

Model powstaje z jednego pliku parametrów: [model/parametry.json](model/parametry.json) ([ADR 0001](docs/adr/0001-model-generowany-z-parametrow.md)). Wymiary są w metrach, a kąty w stopniach. Żeby zmienić Model, zmień wartość, zatwierdź zmianę i wypchnij ją na `main`. Workflow sprawdzi parametry testami i opublikuje stronę ponownie.

### Otwory, okna dachowe i komin

- `otwory`: okna i drzwi w ścianach. `sciana` to `polnocna`, `poludniowa`, `wschodnia` albo `zachodnia`, jak na Rzucie (północ u góry). `srodek` to odległość środka otworu od narożnika na licu zewnętrznym: w ścianach północnej i południowej od narożnika zachodniego, w szczytach od narożnika północnego. `parapet` to spód otworu nad ±0,00. `rodzaj`: `okno`, `drzwi` (pełne skrzydło) albo `przeszklenie` (szkło do podłogi).
- `oknaDachowe`: `polac` to `polnocna` albo `poludniowa`, `srodek` liczy się od narożnika zachodniego, a `odSciany` to odległość środka okna w poziomie od lica ściany pod okapem. `dlugosc` mierzy się wzdłuż spadku dachu.
- `komin`: komin przy Piecu kuchennym, w połaci północnej. `srodek` liczy się od narożnika zachodniego, a `odScianyPolnocnej` od lica ściany północnej. We wnętrzach trzon jest otynkowany i w Przekroju należy do swojej kondygnacji, a nad połacią jest z cegły.

- `przejscie` (opcjonalne): część otworu sięgającego podłogi, przez którą wchodzi się Spacerem. `srodek` i `szerokosc` liczy się jak w otworze. Ze `skrzydlo` przejście zamyka skrzydło obracające się o 90°: `zawias` to koniec otworu przy zawiasach, a `otwieraDo` to strona ściany, w którą się otwiera (`polnoc`, `poludnie`, `wschod`, `zachod`). Bez `skrzydlo` to drzwi przesuwne, których tafla odsuwa się za dłuższą część stałą otworu. Otwór bez `przejscie` jest zamknięty. Gdy przesuwasz otwór z przejściem, przesuń też jego `przejscie.srodek`.

Wszystkie drzwi ze skrzydłem albo taflą przesuwną (także w ścianach działowych) są na starcie zamknięte. W Spacerze otwiera się je i zamyka z odległości do ok. 2 m kliknięciem, stuknięciem albo klawiszem `E`. Skrzydło nie zamknie się na kimś, kto stoi w jego zasięgu.

Stolarka (ościeżnice, ramy skrzydeł z fazami, płyciny drzwi, szyby) powstaje z wymiarów otworów, więc zmiana szerokości okna nie zniekształca ram. Klamki i zawiasy to gotowe modele o stałym rozmiarze w [public/wystroj/okucia](public/wystroj/okucia) (CC0, zobacz [LICENCJA.md](public/wystroj/LICENCJA.md)); generuje je `npm run okucia`.

Przykład: żeby przesunąć okno kuchni o 50 cm na zachód, zmniejsz jego `srodek` o `0.5`. Gdy otwór nie mieści się w ścianie albo zachodzi na inny otwór, strona i testy pokażą błąd z jego nazwą.

### Wnętrza parteru

Położenia na Rzucie parteru zapisuje się jako `[u, v]`: `u` to odległość od lica zewnętrznego ściany zachodniej na wschód, a `v` od lica ściany północnej na południe, w metrach.

- `parter.pomieszczenia`: pomieszczenia z Rzutu jako lista prostokątów `prostokaty` (`od` to narożnik północno-zachodni, `do` południowo-wschodni), w świetle ścian. Okno oświetla tylko pomieszczenie, do którego wpada, więc światło nie przechodzi przez ściany działowe. Pomieszczenie bez okna (np. kotłownia) dostaje tylko trochę rozproszonego światła. `posadzka: "plytki"` kładzie w pomieszczeniu płytki zamiast deski.
- `parter.scianyDzialowe`: ściana od ±0,00 do stropu wzdłuż osi od `od` do `do` (pozioma albo pionowa na Rzucie), grubości `grubosc`.
- `parter.drzwi`: drzwi w ścianie działowej `sciana` (jej `nazwa`). `srodek` to `u` środka drzwi w ścianie poziomej albo `v` w pionowej. `skrzydlo` jak w `przejscie` otworu; bez niego to samo Przejście z ościeżnicą. `obrobka: "tunel"` (tylko bez `skrzydlo`) zamiast ościeżnicy daje tunel na całą grubość ściany z płaskimi opaskami po obu stronach.
- `parter.schody`: schody dwubiegowe zabiegowe w prostokącie od `od` do `do`. Bieg wschodni zaczyna się od północy i prowadzi na południe, cztery stopnie zabiegowe zawracają przy ścianie południowej, a bieg zachodni prowadzi na północ, na poddasze. Każdy bieg ma `stopnieWBiegu` stopni, a podniesienia są równe; ostatnie prowadzi na podłogę poddasza. Strop i podłoga poddasza mają nad schodami otwór.
- `parter.meble`: mebel w prostokącie od `od` (narożnik północno-zachodni) do `do`. `rodzaj`: `szafa`, `szafka`, `stolik`, `lozko`, `sofa`, `fotel`, `stol`, `krzeslo`, `hoker`, `piec`, `prysznic`, `wanna`, `wc`, `umywalka`, `pralka` albo `kociol`. Łóżko, sofa, fotel, krzesło, WC i piec potrzebują `tyl`: strony wezgłowia, oparcia, zbiornika albo (piec) tyłu z rurą do komina. `wysokosc` zmienia domyślną wysokość.
- `piec`: Piec kuchenny w stylu kuchni na drewno MAJA 7,1 kW (0,84 × 0,52 × 0,92 m), z paleniskiem po lewej i piekarnikiem po prawej, patrząc na front. `rura` to średnica rury dymowej: wychodzi z płyty z prawej z tyłu, 0,4 m w górę i kolanem w stronę `tyl` do komina. Piec stoi tylko na parterze. Gdy rura nie trafia w komin, strona i testy pokażą błąd.
- `parter.przedWejsciem`: podest na wysokości ±0,00 przed otworem `otwor` (z przejściem), `szerokosc` wzdłuż ściany i `glebokosc` od jej lica, ze stopniami jak przy tarasach.

Przykład: żeby przesunąć sofę o 30 cm na wschód, zwiększ o `0.3` oba `u` jej `od` i `do`. Gdy ściana, drzwi albo mebel wyjdą poza wnętrze domu, strona i testy pokażą błąd z nazwą.

### Wnętrza poddasza

Podłoga poddasza leży na stropie, 3,00 m nad ±0,00. Położenia zapisuje się tak jak na parterze, w `[u, v]` od lic zewnętrznych ścian zachodniej i północnej.

- `poddasze.pomieszczenia`, `poddasze.scianyDzialowe`, `poddasze.drzwi`, `poddasze.meble`: jak na parterze. Ściana działowa sięga od podłogi do obicia skosu, a w poprzek kalenicy załamuje się pod nią. Mebel i drzwi muszą zmieścić się pod obiciem skosu.
- `poddasze.barierka`: barierka przy otworze schodów nad biegiem wschodnim (`wysokosc` nad podłogą poddasza i `grubosc`); ścianka między biegami schodów sięga od ±0,00 do jej wierzchu.
- `poddasze.skosy.obicie`: grubość desek pod połaciami, od ścianek kolankowych do kalenicy.
- `poddasze.skosy.krokwie`: odsłonięte krokwie pod obiciem, o przekroju `przekroj` i w równych odstępach nie większych niż `maksRozstaw`. Na oknach dachowych i na kominie krokwi nie ma.
- `poddasze.skosy.jetki`: jętki między parami krokwi, o przekroju `przekroj`, spodem `nadPodloga` m nad podłogą poddasza (co najmniej 1,9 m, żeby dało się pod nimi przejść).

Okna dachowe mają otwory w połaci i w obiciu, więc wpada przez nie światło. Stanowisko schodów na Rzucie poddasza jest narysowane ok. 0,45 m dalej na wschód niż na Rzucie parteru; w Modelu otwór schodów i ściany wokół niego stoją nad schodami z parteru, a łazienka sięga do ściany schodów. Garderoba i łazienka zastępują zamknięte pomieszczenia z Rzutu (zobacz spec).

Przykład: żeby jętki były wyżej, zwiększ `poddasze.skosy.jetki.nadPodloga`, np. do `2.8`.

### Wystrój

`wystroj.parter` i `wystroj.poddasze` to Wystrój kondygnacji, z położeniami w `[u, v]` jak meble. Każdy element ma `nazwa` i `rodzaj`:

- `regal`: regał z książkami w prostokącie `od`–`do`, plecami do strony `tyl`, o wysokości `wysokosc` i z `polki` rzędami książek. Książki różnią się grubością, wysokością i kolorem grzbietu z listy `wystroj.grzbietyKsiazek`, a przy każdym wczytaniu są takie same. Regały w biblioteczce stoją wzdłuż ścianek kolankowych, czego nie ma na Rzucie.
- `dywan`: dywan w prostokącie `od`–`do`; chodzi się po nim w Spacerze.
- `wieszak`: wieszak z ubraniami w prostokącie `od`–`do`, z drążkiem wzdłuż dłuższego boku na wysokości `wysokosc`. Ubrania różnią się długością, grubością i kolorem, a przy każdym wczytaniu są takie same.
- `polana`: stojak z polanami w czarnej ramie, w prostokącie `od`–`do`, wysoki na `wysokosc`.
- `pufa`, `koc`, `obraz`, `lustro`, `recznik`: bryły w prostokącie `od`–`do`, od wysokości `nad` nad podłogą (pufa stoi na podłodze), o wysokości `wysokosc`. Koc przewiesza się przez podłokietnik. Obraz, lustro i ręcznik wiszą na ścianie: ich prostokąt jest cienki i dotyka lica ściany.
- `lampaStojaca` (w punkcie `miejsce`, o wysokości `wysokosc`) i `lampkaNocna` (w punkcie `miejsce` na meblu wysokości `nad`).
- `model`: gotowy model z [public/wystroj](public/wystroj) (CC0, katalog o nazwie `model`), postawiony środkiem podstawy w `miejsce`, `nad` m nad podłogą (np. na blacie, `0.9`), przeskalowany proporcjonalnie do wysokości `wysokosc` i obrócony o `obrot` stopni. Z `"swiatlo": true` świeci jak lampa.

W Spacerze nie wchodzi się w regały, pufy, lampy stojące i modele stojące na podłodze. Gdy słońce zajdzie (suwak godziny po zachodzie), lampy włączają się ciepłym światłem, które oświetla tylko ich pomieszczenie i nie rzuca cieni. Element, który wychodzi poza dom albo nie mieści się pod stropem lub skosem, daje błąd z jego nazwą.

Przykład: żeby postawić roślinę w rogu sypialni na poddaszu, dodaj do `wystroj.poddasze` `{ "nazwa": "roślina w sypialni", "rodzaj": "model", "model": "potted_plant_02", "miejsce": [2.6, 6.6], "wysokosc": 0.7 }`.

### Tarasy

- `parter.nadTerenem`: o ile ±0,00 parteru leży nad wyrównanym terenem pod domem i tarasami.
- `tarasy.wysokoscPodestu`: wierzch podestów nad terenem. Schodki mają równe stopnie nie wyższe niż `stopnie.maksWysokosc`.
- `tarasy.wschodni`: przylega do szczytu wschodniego i kończy się na linii ściany południowej. `szerokosc` mierzy się od lica szczytu, `dlugosc` wzdłuż szczytu. `dach.wysokoscPrzyScianie` to spód dachu przy szczycie nad ±0,00, `dach.wysieg` to wysięg poza krawędź tarasu, a `slupy.zastrzal` to wysięg zastrzału w poziomie i w pionie. `dach.grubosc` to cały dach: blacha `dach.gruboscBlachy` na drewnianym deskowaniu. Dach leży na krokwiach (`krokwie.przekroj`, nie rzadziej niż co `krokwie.maksRozstaw`), opartych na belce przy ścianie i na oczepie na słupach.
- `tarasy.poludniowy`: biegnie wzdłuż ściany południowej od `odNaroznikaZachodniego` do wschodniej krawędzi tarasu wschodniego.
- `schody.srodek` liczy się jak `srodek` otworu: przy tarasie południowym od narożnika zachodniego domu, przy wschodnim od narożnika północnego.

Gdy dach tarasu zasłania okno w szczycie albo schodki nie mieszczą się przy krawędzi, strona i testy pokażą błąd.

### Materiały, okładzina i rynny

- `wyglad.materialy`: nazwane materiały. `kolor` w zapisie `#rrggbb`, `faktura` to `gladka`, `tynk`, `rabek` (blacha na rąbek), `deska` (okładzina bez łączeń), `deskaTarasowa` (z łączeniami czołowymi), `drewno`, `cegla`, `szklo` albo `kruszywo`. Przy `rabek`, `deska`, `deskaTarasowa` i `cegla` trzeba podać `rozstaw` w metrach: odstęp rąbków, szerokość deski albo wysokość warstwy cegły. Deski tarasów biegną równolegle do ściany, przy której leży taras.
- `wyglad.elementy`: który materiał ma każdy element (`sciany`, `okladzina`, `dach`, `rynny`, `stolarka`, `szyby`, `podbitka`, `wiazar`, `komin`, `podesty`, `slupy`, `dachTarasu`, `cokol`, `dojazd`, `podloga`, `meble`, `tapicerka`, `ceramika`, `obicieSkosow`, `krokwie`, `zeliwo` i `stal` dla Pieca kuchennego i kuchenki gazowej, i inne z pliku parametrów). Szyby są przezroczyste: przez okna widać wnętrza z zewnątrz i Okolicę z wnętrz.
- `okladzina`: pionowa deska na fragmencie ściany południowej od `poludniowa.od` do `poludniowa.do` m od narożnika zachodniego w trójkącie szczytu zachodniego od `szczytZachodniOd` m nad ±0,00, a na szczycie wschodnim od dachu tarasu w górę.
- `rynny.rurySpustowe`: rury przy ścianie `polnocna` albo `poludniowa`, `srodek` liczy się od narożnika zachodniego.

Przykład: żeby dach był czerwony, zmień `wyglad.materialy.blachaNaRabek.kolor`. Żeby ściany były z deski zamiast tynku, ustaw `wyglad.elementy.sciany` na `deskaModrzewiowa`. Gdy krawędź okładziny przecina otwór albo rura spustowa trafia na otwór, strona i testy pokażą błąd.

### Dom na Działce

- `posadowienie.wschod` i `posadowienie.polnoc`: środek obrysu domu w układzie PL-1992 (EPSG:2180), w metrach. Te same współrzędne pokazuje np. Geoportal.
- `posadowienie.obrot`: azymut kalenicy od szczytu zachodniego do wschodniego z Rzutu, w stopniach od północy. Przy 125° kalenica jest równoległa do granic Działki, a ściana południowa z Rzutu i taras patrzą na południowy zachód.
- ±0,00 parteru to średnia wysokość terenu z NMT pod obrysem domu + `parter.nadTerenem`. Teren pod domem i tarasami jest wyrównany z zapasem `wyrownanie.margines` m, a dalej na szerokości `wyrownanie.skarpa` m łagodnie przechodzi w teren z NMT.
- `posadowienie.buforDrzew`: drzew nie ma w obrysie domu i tarasów ani bliżej niż tyle metrów od niego. Po przesunięciu domu drzewa znikają w nowym miejscu, a w starym wracają.

Przykład: żeby przesunąć dom o 5 m na północ, zwiększ `posadowienie.polnoc` o `5`. Gdy dom albo taras wyjdzie poza Działkę, strona i testy pokażą błąd.

### Dojazd

- `dojazd.przebieg`: oś drogi jako lista punktów `[wschód, północ]` w układzie PL-1992 (EPSG:2180), jak `posadowienie`. Pierwszy punkt leży na ul. Długiej, kolejne prowadzą istniejącą gruntową drogą i wąskim klinem Działki od północnego wschodu, a ostatni jest przy wejściu do domu.
- `dojazd.promienLuku`: w każdym wewnętrznym punkcie przebiegu droga skręca łukiem o tym promieniu w metrach. Gdy odcinek jest za krótki, łuk jest ciaśniejszy.
- `dojazd.szerokosc`: szerokość drogi w metrach. Droga leży na terenie i podąża za jego spadkiem. Na drodze i w pasie 1 m przy niej nie ma drzew.
- Klin ma ok. 6,4 m szerokości przy głównej części Działki i zwęża się do zera przy końcu, więc droga szerokości 5 m mieści się w nim tylko na pierwszych kilku metrach. Dalej wychodzi na gruntową drogę do ul. Długiej.

Przykład: żeby droga skręcała do domu dalej od tarasu, przesuń przedostatni punkt `dojazd.przebieg`. Żeby skręty były łagodniejsze, zwiększ `dojazd.promienLuku`. Punkty łatwo odczytać z Geoportalu.

### Słońce

Suwaki dnia i godziny ustawiają prawdziwe położenie słońca nad Działką: szerokość i długość geograficzną liczy się z PL-1992 dla środka domu, godzina to czas urzędowy w Polsce (z czasem letnim), a położenie słońca to algorytm NOAA. Cienie rzucają dom, tarasy, drzewa, sąsiednie budynki i teren w kwadracie ok. 260 × 260 m wokół domu. Na telefonie mapa cieni jest mniejsza, a krawędzie cieni ostre.

- `slonce.dzien`: dzień roku w zapisie `"MM-DD"`, na który suwak jest ustawiony na start.
- `slonce.godzina`: godzina w zapisie `"GG:MM"`, na którą suwak jest ustawiony na start.

Przykład: żeby strona otwierała się zimowym południem, ustaw `slonce.dzien` na `"12-21"`, a `slonce.godzina` na `"12:00"`.

### Spacer

W Spacerze chodzi się po Działce, Okolicy, parterze i poddaszu z oczami 1,65 m nad terenem, podestem albo podłogą. Nie da się przejść przez ściany, zamknięte okna i drzwi, meble, słupy zadaszenia tarasu ani sąsiednie budynki. Na podesty tarasów i przed wejściem wchodzi się tylko po stopniach (do 20 cm), a do domu przez otwory z `przejscie`: wejście i drzwi tarasowe. Schodami wchodzi się na poddasze; pod stropem staje się tylko tam, gdzie nad stopami jest co najmniej 1,9 m, a pod skosem tam, gdzie w zasięgu oglądającego (0,3 m) skos jest co najmniej 1,6 m nad podłogą. Barierka i ścianka przy schodach nie pozwalają spaść z poddasza do otworu schodów. Spacer zaczyna się w Widoku startowym, więc musi dać się w nim stanąć; jeśli się nie da, strona pokaże błąd. Na komputerze chodzi się klawiszami W, S, A, D albo strzałkami (z Shift szybciej) i rozgląda przeciągnięciem myszy. Na telefonie chodzi się wirtualnym joystickiem, a rozgląda przeciągnięciem palca.

## Dane Okolicy

Teren (NMT z LiDAR), ortofotomapa, granica Działki i drzewa leżą jako statyczne pliki w [model/okolica/](model/okolica/). Strona nie łączy się z żadnym API. Pliki tworzy jednorazowo skrypt [scripts/pobierz-okolice.ts](scripts/pobierz-okolice.ts), który pobiera dane z GUGiK (ULDK, WCS NMT, WCS NMPT, WMS ortofotomapy).

Drzewa (`drzewa.json`: wschód, północ, wysokość nad terenem i promień korony) skrypt wykrywa z NMPT na tle NMT ([scripts/wykrywanieDrzew.ts](scripts/wykrywanieDrzew.ts)): drzewo stoi w najwyższym punkcie korony, a gładkie płaty dachów razem z pasem 2 m wokół nich są pomijane.

Sąsiednie budynki (`budynki.json`) skrypt bierze z paczek powiatu Działki ([scripts/budynki.ts](scripts/budynki.ts)): modele LOD2 GUGiK (z dachami, stan z nalotu 2011 r.), a budynki, których w LOD2 nie ma, buduje jako bryły z obrysów BDOT10k z płaskim dachem na wysokości z NMPT. Wysokość bryły jest nie mniejsza niż 3 m i nie większa niż 3 m na kondygnację z BDOT10k + 4 m, żeby korony drzew nad budynkiem jej nie zawyżały. Kolor dachu skrypt odczytuje z bieżącej ortofotomapy: medianę z jaśniejszej połowy pikseli wnętrza obrysu (połać w słońcu), z pominięciem koron drzew nad dachem. Na stronie spód ścian schodzi 0,3 m pod najniższy teren przy budynku, a wszystkie budynki są jedną siatką.

### Budynki w kolorze

Dachy wszystkich budynków mają kolor z ortofotomapy.

- `budynkiWKolorze.scianyOdDzialki`: budynki, których obrys jest najwyżej tyle metrów od granicy Działki, mają ściany w kolorze `budynkiWKolorze.sciany`. Ściany dalszych są szare, żeby dom się wyróżniał.
- `budynkiWKolorze.sciany`: kolor ścian w zapisie `#rrggbb`. Dane GUGiK nie mają kolorów ścian, więc jest jeden wspólny.

Przykład: żeby jasne ściany miała cała Okolica, ustaw `budynkiWKolorze.scianyOdDzialki` na `250`.

```bash
npm run okolica
```

Skrypt można uruchamiać ponownie; dla tych samych danych GUGiK tworzy te same pliki.

## Praca lokalna

```bash
npm install
npm run dev        # podgląd z przeładowaniem
npm test           # testy
npm run build      # typy + build do dist/
```

## Publikacja na GitHub Pages (jednorazowo)

1. Repozytorium musi być **publiczne**.
2. W repozytorium wejdź w **Settings → Pages** i w **Source** wybierz **GitHub Actions**.
3. Wypchnij `main`. Workflow [pages.yml](.github/workflows/pages.yml) opublikuje stronę pod `https://<konto>.github.io/<repozytorium>/`.
