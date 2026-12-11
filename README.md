# 🃏 Karcianka

Webowa gra towarzyska oparta na pytaniach, wyzwaniach oraz kartach zdarzeń specjalnych — działająca w całości po stronie przeglądarki, bez konieczności instalowania czegokolwiek.

---

## ✨ Najważniejsze funkcje

* **6 kategorii kart o rosnącej intensywności:**
  * 🧊 **Na rozgrzewkę** — luźny start bez presji
  * ⚡ **Domówka** — wyzwania i rozkręcenie ekipy
  * 👁️ **Szczere rozmowy** — bardziej osobiste pytania i historie
  * 🤝 **W parach i duetach** — zadania angażujące `{gracz}` i `{cel}`
  * 🔥 **Mocne akcje (`16+`)** — ostrzejsze dylematy i odważniejsze wyzwania
  * 🔞 **Tylko dla dorosłych (`18+`)** — karty wyłącznie dla pełnoletnich (z szybkim filtrem `Wszystkie` / `Bez 18+` / `Bez 16+ i 18+`)
* **Karty zdarzeń specjalnych (`zdarzenia.txt`):**
  * 4 poziomy częstotliwości (`Wył.`, `Mało`, `Średnio`, `Dużo`)
  * Interaktywne elementy: **Ankieta A–D**, **Głosowanie grupy**, **Kradzież punktu**, **Tykanie bomby** (z ukrytym lontem i obsługą pauzy), **Zasada globalna**, **Pauza tur**, **Podwójna stawka** oraz **Wysokie ryzyko** (`LOCK` — odrzucenie kosztuje `-3 pkt` i przy włączonych karach losuje mocną karę)
* **Profile graczy i filtr treści:**
  * Szybkie dodawanie lub tryb zaawansowany (emoji z palety lub własne, kolor nicku, styl czcionki, podgląd na żywo i edycja profili)
  * Wspólny filtr blokujący wulgaryzmy, wyzwiska oraz treści rasistowskie i ekstremistyczne (bez blokowania typowych słów imprezowych i napojów)
* **Kary za odrzucenie:**
  * Włączane niezależnie od punktacji; 41 gotowych presetów podzielonych w konfiguratorze na grupy (*Uniwersalne*, *W domu*, *Na dworze / w plenerze*, *Imprezowe / towarzyskie*) + obsługa własnych kar
  * Dwa tryby doboru: **Wspólna pula** lub **Wg trudności** (`Lekkie`, `Średnie`, `Mocne`) oraz animowane losowanie z możliwością przelosowania
* **Przerwy etapowe i ręczna pauza:**
  * Przerwy automatyczne (`Wył.`, `Auto`, `10m`, `15m`, `20m`) wyzwalane między turami z mini-podsumowaniem i pauzą zegara
  * Ręczna pauza w dowolnym momencie (`Pauza` na pasku / w panelu bocznym lub klawisz `P`) zatrzymująca zegar partii, stoper i lont bomby z powrotem dokładnie do przerwanej tury
* **Silnik dźwiękowy (`Web Audio API`) i 3 poziomy animacji:**
  * Proceduralne dźwięki interfejsu, obrotu kart, kategorii, serii (`🔥`), zdarzeń i fanfary końcowej
  * Tryby animacji: **Włączone**, **Ograniczone** oraz **Wyłączone**
* **Wbudowany edytor `.txt`:**
  * Podgląd, szybkie dodawanie kart ze znacznikami `{gracz}`, `{cel}`, `[30s]` i `[tajne]`, zapis lokalny w przeglądarce (`localStorage`), kopiowanie i pobieranie plików `.txt`
* **Strażnik blokerów skryptów:**
  * Strona nie zawiera żadnych reklam ani trackerów; wbudowany strażnik informuje o zablokowanych modułach i prosi o dodanie strony do wyjątków, aby uniknąć zacięć rozgrywki

---

## 📁 Struktura plików

```text
Karty/
├── index.html      # Szkielet interfejsu, modale i strażnik skryptów
├── style.css       # Układ 16:9 (desktop) oraz dedykowany widok mobilny, motywy i animacje
├── app.js          # Główna logika gry, tury, punkty, podsumowania i edytor .txt
├── players.js      # Zarządzanie graczami, personalizacja i filtr słów
├── audio.js        # Silnik dźwiękowy Web Audio API
├── fx.js           # Silnik animacji, cząsteczek, fal uderzeniowych i tła
├── penalties.js    # System kar za odrzucenie, przerwy etapowe i zegar sesji
├── zdarzenia.js    # Parsowanie i obsługa kart zdarzeń specjalnych
├── chill.txt       # Karty — Na rozgrzewkę
├── impreza.txt     # Karty — Domówka
├── szczere.txt     # Karty — Szczere rozmowy
├── pary.txt        # Karty — W parach i duetach
├── hardcore.txt    # Karty — Mocne akcje (16+)
├── dorosli.txt     # Karty — Tylko dla dorosłych (18+)
└── zdarzenia.txt   # Definicje kart zdarzeń specjalnych
