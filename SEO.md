# SEO i Search Console

## Uruchomienie

1. W [Google Search Console](https://search.google.com/search-console/) dodaj usługę typu **Domena** i wpisz `winahandlowca.pl`.
2. Google poda rekord TXT zaczynający się od `google-site-verification=`. W DNS Cloudflare dodaj go dla `@`, z TTL **Auto**, a następnie kliknij **Weryfikuj** na tym samym koncie Google. Zachowaj rekord po weryfikacji.
3. Po wdrożeniu tej gałęzi sprawdź, czy [mapa produkcyjna](https://winahandlowca.pl/sitemap.xml) zwraca HTTP 200. W Search Console otwórz **Mapy witryn** i prześlij ten adres.
4. W **Sprawdzanie adresu URL** sprawdź stronę główną, `/zabawy/` i jedną opublikowaną historię. Jeśli test bieżącej wersji zwraca poprawny URL kanoniczny, możesz poprosić o zindeksowanie. Przejrzyj raport **Indeksowanie stron** po zebraniu danych.

[Weryfikacja własności](https://support.google.com/webmasters/answer/9008080) · [Tworzenie i przesyłanie map witryn](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)

## Tematy i miejsca w serwisie

| Adres | Intencja i przykładowe zapytania |
|---|---|
| `/` | Historie z życia handlowca, humor o sprzedaży, anegdoty z pracy w sprzedaży |
| `/zabawy/` | Tłumacz korpomowy, zabawy dla handlowców, generator etykiet |
| `/historia/{id}/` | Szczegółowa sytuacja z historii, np. rabat na ostatnią chwilę lub prognoza sprzedaży w CRM, jeśli faktycznie występuje w tekście |

Frazy są hipotezami redakcyjnymi. Po pierwszych czterech tygodniach z danymi przejrzyj raport **Skuteczność → Wyniki wyszukiwania**, osobno dla zapytań i stron. Szukaj fraz z wyświetleniami, które pasują do treści. Poprawiaj po jednym tytule lub opisie i porównuj kolejne okresy 28 dni. Oceniaj kliknięcia, wyświetlenia i CTR razem, ponieważ zmiana pozycji i struktury zapytań wpływa na CTR.

Płatne kampanie SEM pozostają bez budżetu i ustawień reklamowych. Jeśli kiedyś będą potrzebne, punktem wyjścia będzie podstrona pasująca do reklamy i zdefiniowany cel, np. wysłanie historii. Pomiar płatnych konwersji wymaga osobnego uzgodnienia z właścicielem.

## Jak działa wdrożenie

- `/sitemap.xml` pobiera adresy opublikowanych historii z D1. Zawiera też stronę główną i Zabawy. Zmiany po publikacji mogą być widoczne w mapie z opóźnieniem do pięciu minut wynikającym z nagłówka cache.
- `/robots.txt` wskazuje mapę. Każdy podgląd otrzymuje `X-Robots-Tag: noindex`. Panel redakcji nadal wymaga hasła. Historie i strony z podglądu używają docelowych adresów kanonicznych domeny.
- Główna strona zawiera linki do historii w HTML wysyłanym przez serwer. Po wczytaniu JavaScript tę listę zastępują karty z filtrowaniem.
- Samo przesłanie mapy pomaga Google odkryć adresy. O indeksowaniu i pozycji decyduje Google. [Poradnik SEO Google](https://developers.google.com/search/docs/fundamentals/seo-starter-guide)
