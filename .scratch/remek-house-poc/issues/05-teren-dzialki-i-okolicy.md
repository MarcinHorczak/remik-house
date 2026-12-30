# 05: Teren Działki i Okolicy z posadowionym domem

**What to build:** Dom stoi na swojej Działce (247001_1.0003.1472), na prawdziwym terenie Okolicy ok. 200 × 200 m. Jednorazowy skrypt, uruchamiany lokalnie, pobiera granice Działki (ULDK), numeryczny model terenu z LiDAR i ortofotomapę z GUGiK i zapisuje je jako statyczne pliki. Strona w trakcie działania nie łączy się z żadnym API.

Teren, ze stromym zalesionym stokiem od południa, jest pokazany dokładnie według danych, z nałożoną ortofotomapą, a granica Działki jest zaznaczona na terenie. Dom stoi na płaskiej, północnej części Działki, z kalenicą równoległą do granic (ok. 125°/305°) i tarasem od południowego zachodu. ±0,00 parteru to średnia wysokość terenu pod obrysem domu + 0,30 m, a teren pod domem i tarasami jest lokalnie wyrównany. Położenie i obrót domu są parametrami.

**Blocked by:** 01 (Pierwsza bryła domu pod publicznym linkiem)

**Status:** ready-for-agent

- [ ] Skrypt danych da się uruchomić ponownie i za każdym razem tworzy te same statyczne pliki.
- [ ] Teren obejmuje ok. 100 m od Działki w każdą stronę, a wysokości zgadzają się z NMT (narożnik południowy ok. 259,7 m, część północna ok. 251–253 m).
- [ ] Ortofotomapa jest nałożona na teren, a granica Działki widoczna.
- [ ] Dom stoi w północnej części Działki, obrócony równolegle do granic, z tarasem od południowego zachodu.
- [ ] ±0,00 = średnia wysokość terenu pod obrysem + 0,30 m, a pod domem i tarasami teren jest wyrównany.
- [ ] Zmiana położenia lub obrotu w parametrach przesuwa dom na Działce.
