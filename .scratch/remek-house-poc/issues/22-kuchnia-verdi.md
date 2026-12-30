# 22: Kuchnia w stylu BRW Verdi

**What to build:** Uwaga Klienta: kuchnia na parterze ma wyglądać jak kuchnia modułowa BRW Verdi (https://www.brw.pl/verdi,44290), w wariancie ze zdjęcia głównego. W kuchni ta Uwaga ma pierwszeństwo przed Wizualizacją, a geometria zostaje z Rzutu. Kuchnia ma być wyraźnie szczegółowa, a nie złożona z kilku prostopadłościanów jak teraz.

Styl: matowe fronty w kolorze szałwii z frezowaną ramką i panelem, czarne uchwyty i gałki, dębowy blat grubości 4 cm z teksturą, dębowy cokół, okładzina z dębu nad blatem, listwa wieńcząca u góry, szafki przeszklone ze szprosami.

Układ w kształcie litery U z trzech Ciągów kuchennych pod wspólnym blatem. „Wyspa kuchenna” z parametrów staje się półwyspem połączonym z ciągiem wschodnim, bez obecnej przerwy 15 cm. Szerokości Modułów dolnych w cm:

- **Ciąg północny** (x 8.72–11.05): cargo 33 | zmywarka 45 | zlew 80 pośrodku okna (9.5–10.3) | szuflady 75
- **Ciąg wschodni** (z 0.35–2.30): narożnik 60 | płyta indukcyjna z piekarnikiem pod spodem 60 | szuflady 75
- **Półwysep** (x 9.65–11.65), od strony kuchni: drzwi 70 | szuflady 70 | ślepy narożnik 60 przy ścianie. Prostokąt z Rzutu obejmuje cały blat. Korpus ma głębokość 60, a od południa jest 30 cm nawisu na hokery. Od strony jadalni jest gładka ściana z ramką.

Szafki górne idą od 1.45 m do sufitu (2.70) i mają listwę wieńczącą:

- **Północ**: dwie wąskie szafki przeszklone ze szprosami po obu stronach okna (48 i 45), symetrycznie.
- **Wschód**: narożna 60 | 60 z wbudowanym okapem nad płytą | drzwi 75.

Pod szafkami górnymi jest listwa LED, która świeci po zmroku tak jak lampy z Wystroju. Okładzina z dębu biegnie od blatu do szafek górnych, a pod oknem do parapetu na 1.05 m. Lodówka stoi w słupku do sufitu z lodówką do zabudowy: ma fronty lodówki i zamrażarki oraz niski front na górze, w linii z szafkami górnymi. Przy południowej stronie półwyspu stoją 4 hokery z Rzutu (czarna stal, dębowe siedzisko).

Każdy Ciąg kuchenny ma w parametrach jawną listę Modułów (szerokość i przeznaczenie), więc Uwaga typu „zmywarka obok zlewu” to zmiana kolejności na liście. Korpusy, fronty, blat, listwy, uchwyty i hokery powstają w kodzie (ADR 0001). Zlew, baterię i płytę bierzemy jako gotowe modele CC0 z Poly Haven, jeśli tam są, skalowane tylko proporcjonalnie (ADR 0002). Czego tam nie ma, budujemy w kodzie.

Uwaga Klienta w trakcie: podłoga kuchni (pod ciągami, półwyspem i hokerami) ma jasne płytki jak na zdjęciu Verdi, a nie deskę.

Odstępstwa wynikające z narożnika: narożnik 60 ciągu wschodniego jest ślepy (zasłania go ciąg północny), więc szafka narożna wisi u góry na końcu ciągu północnego, a szafki górne ciągu wschodniego zaczynają się od wąskich drzwi 25 cm. Na Poly Haven nie ma zlewu, baterii ani płyty, więc powstały w kodzie. Listwy LED świecą jednym światłem na ciąg, bo sześć świateł prześwietlało kuchnię.

**Blocked by:** —

**Status:** done

- [x] Kuchnia ma fronty w kolorze szałwii z ramką, czarne uchwyty, dębowy blat, cokół, okładzinę i listwę wieńczącą.
- [x] Ciągi kuchenne składają się z Modułów z listy w parametrach, a suma szerokości Modułów zgadza się z długością ciągu.
- [x] Półwysep łączy się z ciągiem wschodnim wspólnym blatem i ma nawis z 4 hokerami.
- [x] Szafki górne sięgają sufitu, a obok okna są przeszklone ze szprosami.
- [x] Zlew z baterią, płyta, piekarnik, zmywarka, okap i słupek lodówki są na swoich miejscach.
- [x] Listwa LED pod szafkami świeci po zmroku, a w dzień jest wyłączona.
- [x] Obraz na telefonie pozostaje płynny.
