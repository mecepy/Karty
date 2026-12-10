# KARCIANKA — MECEPY

Webowa gra karciana **Pytania i Wyzwania** rozbudowana o **Karty Zdarzeń Specjalnych**, tag prywatności **`[tajne]`**, dynamiczne dźwięki **Web Audio API**, animacje dopasowane do poziomu trudności, wyrównanie szans oraz rozbudowane podsumowanie partii ze statystykami.

---

## Struktura projektu

| Plik | Rola |
| :--- | :--- |
| `index.html` | Główny interfejs gry — lobby, wybór kategorii i graczy, ustawienia, ekran rozgrywki, wysuwane ustawienia, historia kart, podsumowanie partii oraz edytor `.txt` z zapisem w `localStorage` |
| `zdarzenia.js` | Silnik **Kart Zdarzeń Specjalnych** — obsługa `zdarzenia.txt`, interaktywnych widżetów (ankiety A/B/C/D, głosowania, bomba, kradzież punktów, pauzy, zasady globalne) oraz dedykowanych dźwięków zdarzeń |
| `zdarzenia.txt` | Baza kart zdarzeń specjalnych w formacie tekstowym |
| `chill.txt` | Talia **Na rozgrzewkę** (poziom 1) — luźne pytania i proste zadania na start |
| `impreza.txt` | Talia **Domówka** (poziom 2) — wyzwania i rozkręcenie spotkania |
| `szczere.txt` | Talia **Szczere rozmowy** (poziom 3) — głębsze pytania i historie |
| `pary.txt` | Talia **W parach i duetach** (poziom 4) — zadania i pytania w dwójkach |
| `hardcore.txt` | Talia **Mocne akcje** (`16+`, poziom 5) — ostrzejsze pytania i odważniejsze wyzwania |
| `dorosli.txt` | Talia **Tylko dla dorosłych** (`18+`, poziom 6) — najostrzejsze karty dla pełnoletnich |

---

## Najważniejsze funkcje

### 1. Kategorie kart, filtry i ustawienia
* **6 kategorii głównych** z własną kolorystyką, emblematem, animacją wejścia i odznakami wiekowymi (`16+`, `18+`).
* **Szybki filtr wieku w lobby:** `Wszystkie`, `Bez 18+` oraz `Tylko bez 16+ i 18+`.
* **Tryb wyboru karty:** ręczny wybór (`Pytanie` / `Wyzwanie` / `Losuj w ciemno`) albo pełne losowanie.
* **Kolejność graczy:** `Po kolei` lub `Losowo` (z automatycznym pomijaniem graczy na pauzie).
* **Punktacja (`+1 pkt`)** z tabelą wyników i podglądem aktualnego lidera (`👑`).
* **Wyrównanie szans (`🛡️`):** przy włączonej opcji, minimum **3 graczach** oraz minimum **2 wybranych kategoriach**, gracz z najmniejszą liczbą punktów dostaje karty z najniższego dostępnego poziomu trudności, dopóki nie wyprzedzi innych (lub nie zrówna się z resztą).
* **Ogranicz animacje (`🎬`):** przełącznik w głównym menu (zapisywany w `localStorage`), który wyłącza ruch tła, pochylenie 3D, animacje kart oraz iskry.

### 2. Karty Zdarzeń Specjalnych (`zdarzenia.js` + `zdarzenia.txt`)
W ustawieniach gry można wybrać częstotliwość kart zdarzeń: `Wył.`, `Czasem` lub `Często`. Obsługiwane typy w `zdarzenia.txt`:
* `ALL | Treść` — zadanie lub pytanie dla wszystkich graczy naraz.
* `LOCK | Treść` — wyzwanie **bez przycisku „Odrzucam”** (obowiązkowe).
* `ABCD | Pytanie || Opcja A ; Opcja B ; Opcja C ; Opcja D` — interaktywna ankieta z wyborem opcji A–D.
* `VOTE | Treść` — głosowanie grupy z przyciskami graczy.
* `RULE | [3r] Treść` — zasada globalna przypinana nad kartą i odliczająca pozostałe rundy.
* `PAUSE | [2r] Treść` — pauzuje `{gracz}` na określoną liczbę jego tur.
* `STEAL | Treść` — pozwala zabrać 1 punkt od `{cel}` i dodać go `{gracz}`.
* `DOUBLE | Treść` — podwójna stawka (`+2 pkt` za wykonanie, `-1 pkt` za odrzucenie przy włączonej punktacji).
* `BOMB | [18s] Treść` — gorący ziemniak z ukrytym/losowym odliczaniem, przyspieszającym tykaniem i wybuchem.

### 3. Tag `[tajne]` i inne znaczniki w plikach `.txt`
* `[tajne]` — działa w zwykłych taliach i w `zdarzenia.txt`; po odkryciu karty wyświetla ekran ostrzegawczy (żeby nie pokazywać ekranu reszcie i nie czytać na głos — idealne np. do kalamburów czy tajnych misji), a treść odkrywa dopiero po kliknięciu przycisku przez wskazaną osobę.
* `[15s]`, `[20s]`, `[30s]`, `[60s]` — stoper z paskiem postępu i ostrzeżeniem w ostatnich 5 sekundach.
* `{gracz}` — imię aktualnego gracza.
* `{cel}` — imię innej losowej osoby z gry (z możliwością przelosowania przyciskiem `🔄 Zmień {cel}`).

### 4. Dźwięki, tempo gry, podsumowanie i edytor kart
* **Syntezator dźwięku (Web Audio API):** osobne brzmienia odkrycia dla poszczególnych poziomów trudności oraz osobne dźwięki dla udanego/nieudanego wyzwania i pytania (bez zewnętrznych plików audio).
* **Pasek tempa i liczniki w trakcie gry:** czas partii (`00:00`), aktualna seria (`🔥 Seria`), średnie tempo na kartę oraz szacowany czas do końca puli.
* **Wysuwane ustawienia (`⚙️ Ustawienia`) i historia (`🕒 Historia`):** zmiana zasad w locie bez przerywania rozgrywki oraz podgląd ostatnich 8 kart.
* **Zakończenie partii (przytrzymanie + potwierdzenie) i podsumowanie:** przytrzymanie przycisku `🏁 Zakończ` przez 1,2 s otwiera potwierdzenie, po czym wyświetla pełne podsumowanie: czas gry, liczbę kart, średnie tempo, najlepszą serię, ranking oraz wyróżnienia dla graczy (m.in. **Najbardziej odważny**, **Mistrz Wyzwań**, **Szczery do bólu**, **Najbardziej ostrożny**).
* **Wbudowany panel kart (`Karty`):** pozwala dodawać karty (również z przyciskiem `+ [tajne]`), zapisywać zmiany lokalnie w `localStorage`, kopiować treść `.txt` na GitHuba, pobierać pliki lub przywracać je z serwera.

---

## Jak edytować lub dodawać karty

1. Kliknij **Karty** na górnym pasku, wybierz zakładkę talii albo **⚡ Zdarzenia**.
2. Dodaj własną linijkę (jedna linijka = jedna karta) i kliknij **Zapisz u siebie**, aby przetestować od razu w przeglądarce.
3. Aby zapisać zmiany na stałe w repozytorium, kliknij **Kopiuj na GitHuba** (lub **Pobierz .txt**) i wklej treść do odpowiedniego pliku `.txt`.

---

## Prawa autorskie

© 2026 Mecepy. Wszelkie prawa zastrzeżone.  
Zakaz kopiowania oraz wykorzystywania plików, grafik i treści w celach komercyjnych i marketingowych.
