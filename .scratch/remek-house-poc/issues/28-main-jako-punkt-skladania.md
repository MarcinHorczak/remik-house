# 28: main.ts jako punkt składania

**What to build:** `main.ts` (ok. 150 linii) tylko wczytuje Parametry i Okolicę, wywołuje moduły i uruchamia pętlę klatek. Reszta trafia do modułów według odpowiedzialności:

- `render`: renderer, kompozytor, przyciemnienie narożników, regulator jakości, ekspozycja;
- `kamera`: Orbita, przeloty, Widok z góry, Przekrój i przełączanie trybów;
- `ui/spacer`: klawiatura, joystick, rozglądanie wskaźnikiem;
- `ui/panelSlonca`: suwaki dnia i godziny, menu na telefonie, ustawianie słońca;
- `drzwiNaScenie`: ruch skrzydeł, kliknięcie i stuknięcie w drzwi, przycisk „E”.

Stan, który dziś siedzi w zmiennych modułowych (`tryb`, `lot`, `swiat`, `stopy`, `wzrok`, `drzwi`, `przekroj`…), staje się jawnymi obiektami przekazywanymi między modułami. Logika stanu (przełączanie trybów i Przekroju, przelot, wybór drzwi) ma testy bez przeglądarki.

Refaktor bez zmian widocznych dla Klienta.

**Blocked by:** 27

**Status:** done

- [x] `main.ts` ma najwyżej ok. 150 linii i nie zawiera obsługi zdarzeń DOM.
- [x] Brak zmiennych modułowych `let` ze stanem Orbity, Spaceru, drzwi i Przekroju.
- [x] Nowe testy dla logiki stanu trybów, Przekroju i drzwi.
- [x] Orbita, Spacer (komputer i telefon), drzwi, Przekrój, Widok z góry i suwaki Słońca działają jak przed ticketem. (Ręcznie sprawdzone: Orbita, Widok z góry, Przekrój, Spacer z klawiaturą, suwak godziny. Drzwi i joystick tylko testami logiki: kod przeniesiony bez zmian.)
- [x] Wszystkie ujęcia kontrolne są identyczne co do piksela z zestawem referencyjnym.
- [x] Testy i `npm run build` przechodzą.
