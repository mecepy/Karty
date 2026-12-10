# Karcianka — MECEPY

Interaktywna gra imprezowa oparta na pytaniach i wyzwaniach z obsługą trybu wieloosobowego, stoperów, punktacji, lokalnego zapisu talii oraz integracji z systemem motywów sezonowych `MECEPY`.

## Kategorie kart

Gra obsługuje **6 kategorii** z uproszczonymi nazwami, opisami oraz oznaczeniami wiekowymi przy mocniejszych zestawach:

* **Na rozgrzewkę** (`chill.txt`) — luźne pytania i proste zadania na początek spotkania, bez presji.
* **Domówka** (`impreza.txt`) — klasyczne wyzwania, śmiech i rozkręcenie towarzystwa.
* **Szczere rozmowy** (`szczere.txt`) — pytania, które wyciągają prawdziwe opinie i ciekawe historie.
* **W parach i duetach** (`pary.txt`) — zadania i pytania w dwójkach, wspólne akcje albo mały pojedynek (m.in. zestaw po 200 pytań i 200 wyzwań).
* **Mocne akcje** (`hardcore.txt`, `16+`) — bardziej odważne wyzwania i ostrzejsze pytania dla zgranej ekipy.
* **Tylko dla dorosłych** (`dorosli.txt`, `18+`) — najostrzejsze karty i odważne tematy wyłącznie dla pełnoletnich graczy.

## Format plików `.txt` i znaczniki

Każda niepusta linijka w pliku talii (poza komentarzami zaczynającymi się od `#`) oznacza jedną kartę:

* `P | Treść pytania` — karta typu **Pytanie**.
* `W | Treść wyzwania` — karta typu **Wyzwanie**.
* `{gracz}` — automatycznie podstawia imię aktualnego gracza.
* `{cel}` — automatycznie podstawia imię innej losowej osoby z listy graczy.
* `[15s]`, `[20s]`, `[30s]`, `[60s]` — dodaje wbudowany stoper z odliczaniem na karcie.

## Funkcje rozgrywki i zarządzania

* **Lista graczy:** opcjonalne dodawanie imion zapisywanych w `localStorage` (`karcianka_players`), z możliwością szybkiej gry bez wpisywania osób.
* **Ustawienia tury:** wybór karty ręcznie (`Wybór`) lub w ciemno (`Losowo`), kolejność graczy (`Po kolei` lub `Losowo`) oraz punktacja (`+1 pkt` z tabelą wyników).
* **Panel kart (`.txt`):** podgląd i edycja talii w przeglądarce, szybkie dodawanie kart ze znacznikami i stoperem, zapis lokalny (`localStorage`), kopiowanie zawartości na GitHuba, pobieranie pliku `.txt` oraz przywracanie wersji z serwera.
* **Motywy sezonowe:** podpięcie skryptu `/motywy.js` pozwala podstronie reagować na aktywne motywy sezonowe i dekoracje nagłówka.

## Struktura plików

* `index.html` — główny interfejs lobby, rozgrywki, tabeli wyników i panelu edycji `.txt`.
* `chill.txt`, `impreza.txt`, `szczere.txt`, `pary.txt`, `hardcore.txt`, `dorosli.txt` — pliki z kartami dla poszczególnych kategorii (w przypadku braku pliku gra korzysta z wbudowanego zestawu zapasowego `fallback`).
