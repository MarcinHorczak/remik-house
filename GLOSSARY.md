# Remek House

Trójwymiarowa symulacja planowanego domu na jego działce i w okolicy, udostępniana klientowi do oglądania i komentowania.

## Źródła

**Projekt**:
Komplet materiałów, z których powstaje **Model**: **Rzuty** i **Wizualizacje**.
_Avoid_: dokumentacja, plany

**Rzut**:
Rysunek kondygnacji w skali. Rozstrzyga o geometrii: wymiarach, układzie ścian i położeniu otworów.
_Avoid_: plan, projekt 2D

**Wizualizacja**:
Poglądowy obraz domu z **Projektu**. Rozstrzyga o wyglądzie (materiały, kolory, detale), a nie o wymiarach.
_Avoid_: render, zdjęcie

## Symulacja

**Model**:
Trójwymiarowe odwzorowanie planowanego domu, z bryłą i wnętrzami, które można zmieniać.
_Avoid_: model 3D, makieta, bryła

**Wystrój**:
Wyposażenie wnętrz **Modelu**, którego nie ma wśród mebli z **Rzutu**: regały z książkami, dywany, lampy, rośliny, tekstylia, obrazy. Jego wygląd wynika z **Wizualizacji**.
_Avoid_: dekoracje, aranżacja, wyposażenie

**Przejście**:
Otwór w ścianie działowej bez skrzydła drzwi, którym przechodzi się między pomieszczeniami. **Drzwi** mają zawsze skrzydło.
_Avoid_: framuga, otwór, drzwi bez skrzydła

**Ciąg kuchenny**:
Rząd szafek kuchennych z **Rzutu** pod wspólnym blatem, przy ścianie albo jako półwysep. Składa się z **Modułów**.
_Avoid_: zabudowa, kuchnia, blat

**Moduł**:
Pojedyncza szafka **Ciągu kuchennego** o jednej szerokości i jednym przeznaczeniu (szuflady, drzwi, zlew, kuchenka gazowa, zmywarka, przeszklenie).
_Avoid_: segment, szafka, element

**Piec kuchenny**:
Wolnostojąca kuchnia na drewno z paleniskiem, piekarnikiem i płytą do gotowania, podłączona do komina. Jedyne palenisko w domu.
_Avoid_: kuchnia, kuchnia węglowa, westfalka, piec, kominek

**Orbita**:
Oglądanie **Modelu** z zewnątrz przez obracanie i przybliżanie wokół domu.
_Avoid_: widok zewnętrzny, tryb kamery, orbit

**Spacer**:
Oglądanie **Modelu** z wysokości oczu, chodząc po **Działce**, **Okolicy** i wnętrzach, bez przechodzenia przez ściany.
_Avoid_: tryb pierwszoosobowy, chodzenie, FPP

**Widok startowy**:
Ujęcie z narożnika wschodniego **Działki** na wysokości oczu, skierowane na dom. Od niego zaczyna się **Orbita** i **Spacer**.
_Avoid_: widok domyślny, kamera startowa

**Przekrój**:
Wybór, ile domu widać: całość, dom bez dachu (widać poddasze) albo dom bez dachu i poddasza (widać parter).
_Avoid_: piętro, warstwa, cięcie

**Widok z góry**:
Ujęcie **Modelu** patrzące pionowo w dół na kondygnację wybraną **Przekrojem**, z wejściem do domu u dołu ekranu. To nie jest **Rzut**: ma perspektywę, meble i **Wystrój**.
_Avoid_: rzut, plan, widok z lotu ptaka

**Działka**:
Działka ewidencyjna, na której ma stanąć dom.
_Avoid_: parcela, posesja, teren

**Okolica**:
Obszar w promieniu 200 m od **Działki**: rzeczywisty teren, zdjęcie lotnicze i sąsiednie budynki.
_Avoid_: otoczenie, sąsiedztwo, kontekst

**Dojazd**:
Planowana droga z ul. Długiej do domu na **Działce**, której jeszcze nie ma w danych o **Okolicy**.
_Avoid_: droga, wjazd, podjazd

## Współpraca

**Klient**:
Osoba, dla której powstaje **Model**. Ogląda go przez link i zgłasza **Uwagi**.
_Avoid_: inwestor, użytkownik

**Uwaga**:
Komentarz **Klienta** do **Modelu**, na podstawie którego **Model** jest zmieniany.
_Avoid_: feedback, komentarz, poprawka
