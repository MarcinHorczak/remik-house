# 05: Teren Działki i Okolicy z posadowionym domem

**What to build:** Dom stoi na swojej Działce (247001_1.0003.1448), na prawdziwym terenie Okolicy w promieniu 200 m od granic Działki. Jednorazowy skrypt, uruchamiany lokalnie, pobiera granice Działki (ULDK), numeryczny model terenu z LiDAR i ortofotomapę z GUGiK i zapisuje je jako statyczne pliki. Strona w trakcie działania nie łączy się z żadnym API.

Teren jest pokazany dokładnie według danych, z nałożoną ortofotomapą. Widać równomierny spadek Działki z południa na północ i stromy, zalesiony stok na sąsiedniej działce od południowego zachodu. Granica Działki, łącznie z wąskim klinem do ul. Długiej, jest zaznaczona na terenie. Dom stoi w północno-wschodniej połowie głównej części Działki, blisko klina dojazdowego, z kalenicą równoległą do granic (ok. 125°/305°) i tarasem od południowego zachodu. ±0,00 parteru to średnia wysokość terenu pod obrysem domu + 0,30 m, a teren pod domem i tarasami jest lokalnie wyrównany. Położenie i obrót domu są parametrami.

**Blocked by:** 01 (Pierwsza bryła domu pod publicznym linkiem)

**Status:** ready-for-agent

- [ ] Skrypt danych da się uruchomić ponownie i za każdym razem tworzy te same statyczne pliki.
- [ ] Teren obejmuje obszar w promieniu 200 m od granic Działki, a wysokości zgadzają się z NMT (narożnik południowy ok. 252,9 m, narożnik północny ok. 244,4 m).
- [ ] Ortofotomapa jest nałożona na teren, a granica Działki z klinem do ul. Długiej jest widoczna.
- [ ] Dom stoi w północno-wschodniej połowie głównej części Działki, obrócony równolegle do granic, z tarasem od południowego zachodu.
- [ ] ±0,00 = średnia wysokość terenu pod obrysem + 0,30 m, a pod domem i tarasami teren jest wyrównany.
- [ ] Zmiana położenia lub obrotu w parametrach przesuwa dom na Działce.
