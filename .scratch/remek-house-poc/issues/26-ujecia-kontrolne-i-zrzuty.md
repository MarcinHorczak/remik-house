# 26: Ujęcia kontrolne i zrzuty referencyjne

**What to build:** Narzędzie do sprawdzania, że refaktory 27–32 nie zmieniają niczego, co widzi Klient. W trybie deweloperskim (`import.meta.env.DEV`) strona ma furtkę, która ustawia kamerę, tryb, Przekrój, dzień i godzinę Słońca na jedno z nazwanych ujęć kontrolnych. W zbudowanej stronie tego kodu nie ma.

Ujęcia kontrolne (ok. 6): Widok startowy w Orbicie, Spacer w salonie, kuchnia z Piecem kuchennym, biblioteczka na poddaszu, Widok z góry na parter, wnętrze po zmroku z lampami. Zrzuty leżą lokalnie w `.zrzuty/` (w `.gitignore`), a porównanie dwóch zestawów pokazuje, które ujęcia różnią się choć jednym pikselem.

Użycie: w `npm run dev` w konsoli przeglądarki `await zrzutyKontrolne("nazwa-zestawu")`, a potem `npm run zrzuty -- odniesienie nazwa-zestawu`.

Zrzuty robi się zawsze na tej samej maszynie, w przeglądarce w aplikacji, w tym samym rozmiarze okna. Zrzuty sprzed ticketu 27 są punktem odniesienia dla wszystkich kolejnych kroków.

**Blocked by:** —

**Status:** done

- [x] Furtka działa tylko w `npm run dev`; `npm run build` nie zawiera jej kodu.
- [x] Każde ujęcie kontrolne ma nazwę i daje za każdym razem ten sam obraz (dwa zrzuty z rzędu są identyczne co do piksela).
- [x] `.zrzuty/` jest w `.gitignore`.
- [x] Porównanie zestawów zrzutów zgłasza ujęcia z różnicą i liczbę różniących się pikseli.
- [x] Zestaw referencyjny zrobiony na `main` przed ticketem 27.
- [x] Strona dla Klienta wygląda i działa tak samo jak przed ticketem.
