# Remek House

Trójwymiarowy Model domu na Działce (POC). Specyfikacja: [docs/spec.md](docs/spec.md), pojęcia: [GLOSSARY.md](GLOSSARY.md).

## Zmiana Modelu

Model powstaje z jednego pliku parametrów: [model/parametry.json](model/parametry.json) ([ADR 0001](docs/adr/0001-model-generowany-z-parametrow.md)). Wymiary są w metrach, a kąty w stopniach. Żeby zmienić Model, zmień wartość, zatwierdź zmianę i wypchnij ją na `main`. Workflow sprawdzi parametry testami i opublikuje stronę ponownie.

### Otwory, okna dachowe i komin

- `otwory`: okna i drzwi w ścianach. `sciana` to `polnocna`, `poludniowa`, `wschodnia` albo `zachodnia`, jak na Rzucie (północ u góry). `srodek` to odległość środka otworu od narożnika na licu zewnętrznym: w ścianach północnej i południowej od narożnika zachodniego, w szczytach od narożnika północnego. `parapet` to spód otworu nad ±0,00. `rodzaj`: `okno`, `drzwi` (pełne skrzydło) albo `przeszklenie` (szkło do podłogi).
- `oknaDachowe`: `polac` to `polnocna` albo `poludniowa`, `srodek` liczy się od narożnika zachodniego, a `odSciany` to odległość środka okna w poziomie od lica ściany pod okapem. `dlugosc` mierzy się wzdłuż spadku dachu.
- `komin`: `srodek` liczy się od narożnika zachodniego, a `odScianyPolnocnej` od lica ściany północnej.

Przykład: żeby przesunąć okno kuchni o 50 cm na zachód, zmniejsz jego `srodek` o `0.5`. Gdy otwór nie mieści się w ścianie albo zachodzi na inny otwór, strona i testy pokażą błąd z jego nazwą.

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
