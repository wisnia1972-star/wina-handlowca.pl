# Historie i redakcja w Cloudflare Workers

Historie w witrynie pochodzą z bazy D1 przez `/api/historie`. Migracja wnosi
25 dotychczasowych historii z ich identyfikatorami. Data starych wpisów
pozostaje pusta, bo katalog źródłowy jej nie zawiera. Nowe wpisy otrzymują
datę publikacji. Zakładka „Najlepsze” sortuje według sumy reakcji. Czytelnik
może oddać jedną z trzech reakcji na historię.

## Podgląd i logowanie

1. W Cloudflare otwórz **Workers & Pages → wina-handlowca-pl → Previews →
   etap-2-historie**. Podgląd korzysta z osobnej bazy `wina-historie-testowe`.
2. Dodaj do podglądu sekret `EDITOR_PASSWORD` z menedżera haseł (co najmniej
   32 znaki ASCII, unikatowy dla tego podglądu). Jeżeli w panelu jest dostępna
   jedynie konfiguracja buildów, użyj polecenia z katalogu repozytorium po
   zalogowaniu Wranglerem na swoje konto Cloudflare:

   ```sh
   npx wrangler preview secret put EDITOR_PASSWORD --name etap-2-historie
   ```

3. Otwórz ścieżkę `/redakcja/` po HTTPS. W oknie logowania przeglądarki wpisz
   użytkownika `redakcja` i hasło ustawione jako sekret. Panel oraz jego API
   sprawdzają hasło na każdym adresie wdrożenia. Bez sekretu zwracają 401.
4. Wyślij fikcyjny wpis z głównej strony. W panelu użyj „Popraw”, „Publikuj”
   i „Ustaw jako Wino tygodnia”. Pod drugim fikcyjnym wpisem wybierz „Odrzuć”.
   Do wycofania opublikowanego wpisu użyj „Wycofaj”. Podgląd prowadzi do
   własnego adresu historii i pozwala pobrać PNG.

Panel używa uwierzytelnienia HTTP Basic z osobnym sekretem dla każdego
środowiska. Współdziel hasło wyłącznie z uprawnionymi osobami. Po pracy zamknij
okno prywatne, jeśli używasz wspólnego urządzenia.

## Produkcja przed scaleniem

- Baza `wina-historie-produkcyjne` jest przygotowana osobno. Sprawdź migracje
  poleceniem `npx wrangler d1 migrations list STORIES --remote`.
- W ustawieniach produkcyjnego Workera ustaw osobny `EDITOR_PASSWORD`.
  Jeśli starszy licznik używał `VOTE_SECRET`, zachowaj go w produkcji
  podczas migracji. To klucz potrzebny do rozpoznania poprzednich głosów.
  Na nowym środowisku bez wcześniejszych głosów baza posiada własny losowy
  klucz. Nie kopiuj wartości sekretów do repozytorium.
- Uzupełnij dane kontaktowe redakcji i sprawdź ich działanie przed
  publikacją. Link do zgłaszania naruszeń używa publicznego adresu kontaktowego. Formularz przesyłania historii zapisuje tekst w D1.
- Przejrzyj zaktualizowany regulamin i politykę prywatności. Oczekujące
  zgłoszenia wygasają po 90 dniach. Produkcyjny Worker czyści je codziennie
  o 03:17 UTC i dodatkowo przy przyjęciu nowego zgłoszenia.
- Po zakończeniu etapu 1 ustaw bazę pull requestu etapu 2 na `main`.

## Import głosów ze starszego KV

Jeśli poprzedni Worker zapisywał głosy, przed przełączeniem wstrzymaj zapis
na czas eksportu i importu, uwzględniając czas propagacji KV. Zrób kopię kluczy
i zachowaj ją poza repozytorium. Podstaw identyfikator rzeczywistej przestrzeni
produkcyjnej KV jako `WH_LEGACY_KV_ID`.

```sh
npx wrangler kv key list --namespace-id "$WH_LEGACY_KV_ID" --prefix 'v:' --remote > /tmp/wh-legacy-votes.json
node scripts/import-glosy.mjs < /tmp/wh-legacy-votes.json > /tmp/wh-legacy-votes.sql
npx wrangler d1 execute STORIES --remote --file /tmp/wh-legacy-votes.sql
```

Jeśli lista KV jest pusta, pomiń ostatnie polecenie. Skrypt zachowuje
znacznik każdego głosu i zapisuje go jako „Znam to”. Powtórzenie importu
pomija już obecne zapisy. Przed przełączeniem porównaj liczby głosów dla
każdej historii z eksportem. Zachowaj starsze dane KV do czasu potwierdzenia
wyniku migracji.

## Kolejka propozycji do tłumacza w etapie 3

Przed wdrożeniem etapu 3 wykonaj `npx wrangler d1 migrations apply STORIES --remote`.
Migracja `0003_tlumaczenia.sql` dodaje osobną tabelę propozycji. W podglądzie
etapu 3 została zastosowana do bazy testowej. Propozycję prześlesz na stronie
Zabaw w sekcji Tłumacz. Po zalogowaniu do `/redakcja/` otwórz **Propozycje
tłumaczeń**, popraw lub odrzuć wpis, albo opublikuj go i odśwież Tłumacz.
Wygasłe propozycje są usuwane przez codzienne czyszczenie.
