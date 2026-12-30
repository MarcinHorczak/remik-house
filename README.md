# Remek House

Trójwymiarowy Model domu na Działce (POC). Specyfikacja: [docs/spec.md](docs/spec.md), pojęcia: [GLOSSARY.md](GLOSSARY.md).

## Zmiana Modelu

Model powstaje z jednego pliku parametrów: [model/parametry.json](model/parametry.json) ([ADR 0001](docs/adr/0001-model-generowany-z-parametrow.md)). Wymiary są w metrach, a kąty w stopniach. Żeby zmienić Model, zmień wartość, zatwierdź zmianę i wypchnij ją na `main`. Workflow sprawdzi parametry testami i opublikuje stronę ponownie.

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
