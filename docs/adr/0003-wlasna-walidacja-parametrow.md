# Własna walidacja parametrów zamiast biblioteki schematów

Plik parametrów sprawdza własny `Czytnik`, a typy parametrów wynikają z funkcji, które je czytają (`ReturnType<…>`), zamiast być pisane drugi raz jako interfejsy. Komunikaty błędów są po polsku i zawierają ścieżkę parametru oraz nazwę elementu (np. otworu albo mebla), a ich treść sprawdzają testy. Biblioteka schematów dałaby jedno źródło typów i walidacji, ale za cenę nowej zależności i przepisania wszystkich komunikatów. Wyprowadzanie typów z funkcji czytających też daje jedno źródło prawdy, bez tych kosztów.

## Considered Options

- **zod albo valibot**: typy i walidacja w jednym schemacie, ale komunikaty po polsku z nazwą elementu trzeba by budować własnymi komunikatami przy każdym polu, a reguły między polami (otwór mieści się w ścianie, rura trafia w komin) i tak zostają w kodzie.
- **Interfejsy pisane obok funkcji czytających** (tak było do ticketu 29): typy i walidacja łatwo się rozjeżdżały przy każdym nowym parametrze.

## Consequences

- Funkcje czytające rodzaj mebla, Wystroju albo Modułu leżą w jego wpisie rejestru, obok geometrii, a nie w jednym pliku `parametry.ts`.
