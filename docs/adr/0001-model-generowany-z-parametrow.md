# Model generowany z kodu na podstawie pliku parametrów

Model domu powstaje w kodzie z jednego pliku parametrów (wymiary, wysokości, otwory, materiały), a nie jest modelowany ręcznie w Blenderze. Model zmienia się zdalnie po Uwagach Klienta, więc zmiana typu „okno 50 cm w lewo” albo „dach 40°” ma być edycją jednej wartości i ponowną publikacją, a nie pracą w programie 3D.

## Considered Options

- **Ręczne modelowanie w Blenderze z eksportem do glTF**: większa swoboda w detalach, ale każda zmiana wymaga pracy w Blenderze, a parametry (np. kąt dachu) nie wpływają na resztę bryły.

## Consequences

- Detale z Wizualizacji (ozdobny wiązar w szczycie, zastrzały słupów) też trzeba opisać parametrami albo zbudować w kodzie.
- Eksport do glTF można dodać później, ale plik glTF nie jest źródłem prawdy.
