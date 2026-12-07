# 🃏 KARCIANKA — Pytania i Wyzwania

Darmowa, przeglądarkowa gra imprezowa „Prawda czy Wyzwanie” dla znajomych — stworzona z myślą o telefonach, z animacją kart 3D, stoperem, punktacją i prostą edycją kart w plikach `.txt`.

👉 **Zagraj tutaj:** `https://TWOJANAZWA.github.io/karcianka/`

---

## ✨ Funkcje gry

* **4 poziomy trudności** z własnymi kolorami, poświatą i rewersami kart:
  * 🧊 **Chill** (`chill.txt`) — lekka rozgrzewka na start
  * ⚡ **Impreza** (`impreza.txt`) — klasyczne wyzwania i śmiech
  * 👁️ **Bez Filtra** (`szczere.txt`) — głębsze i szczere pytania
  * 🔥 **Hardcore** (`hardcore.txt`) — ostre wyzwania i trudne prawdy
* **System graczy** — wpisywanie imion, kolejność po kolei lub losowa oraz automatyczne wstawianie imion w treść kart.
* **Tryby rozgrywki** — wybór (Pytanie / Wyzwanie / Losuj w ciemno) lub pełna losowość.
* **Wbudowany stoper i dźwięki** — automatyczne odliczanie na kartach czasowych i lekkie efekty dźwiękowe z możliwością wyciszenia.
* **Tabela wyników** — opcjonalne naliczanie punktów za wykonane zadania.
* **Panel Kart (`⚙️ Karty`)** — szybkie dodawanie własnych kart bezpośrednio w grze oraz kopiowanie gotowej listy na GitHuba.

---

## 📁 Struktura plików

| Plik | Opis |
| :--- | :--- |
| `index.html` | Cały kod gry (wygląd, logika, animacje i panel kart) |
| `chill.txt` | Baza kart dla poziomu 1 (Chill) |
| `impreza.txt` | Baza kart dla poziomu 2 (Impreza) |
| `szczere.txt` | Baza kart dla poziomu 3 (Bez Filtra) |
| `hardcore.txt` | Baza kart dla poziomu 4 (Hardcore) |

---

## ✍️ Jak dopisywać nowe pytania i wyzwania

Każda linijka w plikach `.txt` to jedna osobna karta. Aby dodać nowe karty na stałe dla wszystkich znajomych, otwórz wybrany plik `.txt` na GitHubie, kliknij ikonę ołówka (Edytuj), dopisz nowe linijki na dole i zatwierdź przyciskiem **Commit changes**.

### Zasady zapisu:
* `P |` — oznacza **Pytanie**
* `W |` — oznacza **Wyzwanie**
* `{gracz}` — gra sama wstawi imię aktualnego gracza
* `{cel}` — gra sama wylosuje inną osobę ze stołu
* `[30s]` — dodaje na karcie klikalny stoper (możesz wpisać dowolną liczbę sekund, np. `[15s]`, `[60s]`)
* `#` na początku linijki — komentarz (gra pomija taką linijkę)

### Przykłady:
```text
P | Jaki był najbardziej absurdalny zakup w Twoim życiu?
W | {gracz}, zamień się z {cel} jedną rzeczą na 3 kolejne rundy.
W | [30s] {gracz}, wymień 10 rzeczy, których nie wolno powiedzieć na pierwszej randce.
```

---

## 📱 Instalacja na telefonie jak aplikacja

1. Otwórz link do gry w przeglądarce na telefonie (Chrome / Safari).
2. Otwórz menu przeglądarki (trzy kropki lub ikona udostępniania).
3. Wybierz **Dodaj do ekranu głównego**.

Gra pojawi się jako ikona na pulpicie i będzie uruchamiać się na pełnym ekranie.
