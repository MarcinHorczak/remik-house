# 01: Pierwsza bryła domu pod publicznym linkiem

**What to build:** Ktoś otwiera publiczny link i widzi prostą bryłę domu, którą może obracać i przybliżać w Orbicie. Bryła to ściany 12,00 × 7,40 m i dach dwuspadowy 45°. Powstaje z jednego pliku parametrów, zgodnie z ADR 0001. Gdy autor zmieni parametr i opublikuje Model ponownie, link pokazuje zmienioną bryłę. Strona jest statyczna i opublikowana na GitHub Pages, a interfejs jest po polsku.

Do opublikowania potrzebne jest publiczne repozytorium na GitHubie, które zakłada autor.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Plik parametrów zawiera wymiary obrysu, wysokość parteru, strop, ściankę kolankową i kąt dachu (wartości ze specyfikacji).
- [ ] Bryła ma wymiary 12,00 × 7,40 m, kalenicę wzdłuż dłuższej osi i dach 45° z kalenicą ok. 8 m nad ±0,00.
- [ ] Orbita działa myszą: obracanie, przybliżanie, przesuwanie.
- [ ] Zmiana kąta dachu w parametrach i ponowna publikacja zmieniają bryłę pod linkiem.
- [ ] Strona działa pod publicznym adresem GitHub Pages bez logowania.
