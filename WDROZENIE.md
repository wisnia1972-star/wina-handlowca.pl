# Wina Handlowca — od pliku ZIP do działającej strony

Bieżąca konfiguracja historii, moderacji i migracji głosów w Workers
jest opisana w [instrukcji etapu 2](ETAP-2.md). Sekcje poniżej dokumentują
także wcześniejszą wersję, w której katalog był plikiem publicznym,
głosy zapisywał KV, a zgłoszenia trafiały do Formspree.

> Obecna domena korzysta z Workera `wina-handlowca-pl`. Plik
> `wrangler.jsonc` udostępnia katalog `public`, a `worker.js` przekazuje
> żądania API do tych samych funkcji, których używa Pages. Instrukcja Pages
> poniżej dotyczy osobnego wdrożenia w Pages.
>
> Workers Builds tworzy podgląd gałęzi poleceniem `npx wrangler preview`.
> Podgląd ma osobny magazyn `wina-glosy-testowe` podpięty w sekcji
> `previews` pliku `wrangler.jsonc`. Do testu zapisu głosu i formularza
> ustaw w podglądzie `VOTE_SECRET` oraz `FORMSPREE_ID`, używając osobnego
> sekretu i formularza testowego. Po ustawieniu danych kontaktowych
> wykonaj próby z punktu 6. Produkcyjne powiązania i sekrety skonfiguruj
> oddzielnie przed wdrożeniem produkcyjnym.

Do pierwszego uruchomienia wystarczą przeglądarka, skrzynka odbiorcza i konta w GitHub, Cloudflare oraz Formspree. Zacznij od podglądu na adresie Cloudflare. Własną domenę podepniesz po sprawdzeniu, że głosy się zapisują, a przykładowa historia faktycznie przychodzi e-mailem.

## 1. Rozpakuj stronę i wpisz dane kontaktowe

1. Rozpakuj ZIP na komputerze. Otwórz katalog, w którym obok siebie widzisz foldery **public**, **functions** i **functions-lib**. Wszystkie trzy są potrzebne.
2. Otwórz w edytorze tekstowym plik **public/data/serwis.json**. Możesz też edytować go później przez ikonę ołówka w GitHub. Zapisuj w kodowaniu UTF-8.
3. W polu `administrator` wpisz pełną nazwę lub imię i nazwisko podmiotu faktycznie prowadzącego stronę. Uzupełnij odpowiednie dane identyfikujące usługodawcę, w tym adres, jeśli świadczysz usługę w ramach działalności. W polu `email` wpisz publiczny adres do kontaktu i zgłaszania naruszeń. W `retentionDays` wpisana jest liczba dni przechowywania zgłoszeń. Przy wartości 90 zaplanuj usuwanie oryginałów najpóźniej po 90 dniach. Tekst wpisuj między podwójnymi cudzysłowami, liczbę pozostaw bez cudzysłowów.
4. Przeczytaj strony Regulamin i Polityka Prywatności. Uzgodnij faktyczne okresy przechowywania z osobą obsługującą skrzynkę. Sprawdź warunki przetwarzania danych u dostawcy poczty, w Cloudflare i Formspree. Publikuj po uzupełnieniu rzeczywistych informacji o administratorze. W tym pliku są wyłącznie informacje publiczne.

## 2. Umieść projekt w GitHub

1. Zaloguj się do [GitHub](https://github.com/). Wybierz **New repository**, wpisz nazwę, np. `wina-handlowca`, zaznacz **Private** i dodaj początkowy plik README, żeby od razu powstała gałąź `main`. Wybierz **Create repository**.
2. W repozytorium wybierz **Add file → Upload files**. Przeciągnij do okna przeglądarki **zawartość** rozpakowanego katalogu. Na liście ścieżek od razu mają być widoczne m.in. `public/index.html` i `functions/api/glosy.js`. Jeśli oba zaczynają się jeszcze od nazwy zewnętrznego katalogu, wróć i przeciągnij jego zawartość.
3. Wybierz **Commit changes**. To zapis aktualnej wersji projektu. Dostęp do prywatnego repozytorium ma jego właściciel i aplikacje lub osoby, którym go przyzna.

## 3. Utwórz projekt Cloudflare Pages

1. Zaloguj się do [panelu Cloudflare](https://dash.cloudflare.com/). Otwórz **Workers & Pages → Create application**, przejdź do opcji **Pages** i wybierz **Connect to Git** lub **Import an existing Git repository**. Opcja **Direct Upload** w panelu służy do innych wdrożeń i nie instaluje folderu `functions/`.
2. Połącz GitHub i przyznaj aplikacji Cloudflare dostęp do repozytorium strony. Wybierz je z listy.
3. Ustaw poniższe wartości. Polecenie `exit 0` wklejasz do pola w przeglądarce.

   | Pole w panelu | Wartość |
   |---|---|
   | Production branch | `main` |
   | Framework preset | `None` |
   | Build command | `exit 0` |
   | Build output directory | `public` |
   | Root directory | pozostaw puste, jeżeli `public` i `functions` znajdują się na pierwszym poziomie repozytorium |

4. Kliknij **Save and Deploy**. Po zakończeniu znajdziesz adres kończący się na `.pages.dev`. Ten główny adres korzysta z ustawień **Production**. Adres testowy dla gałęzi **Preview** utworzysz poniżej. Do podglądu bez serwera służy osobny plik **Wina_Handlowca_podglad.html** z dostawy. Pobierz go i otwórz w przeglądarce. Zawiera etykietę, historie i zabawy. Wersja produkcyjna korzysta z plików w repozytorium.

[Konfiguracja Pages dla statycznego HTML](https://developers.cloudflare.com/pages/framework-guides/deploy-anything/) · [Wdrażanie Pages Functions](https://developers.cloudflare.com/pages/functions/get-started/)

## 4. Podłącz magazyny głosów

1. W panelu Cloudflare wyszukaj **Workers KV** lub **KV** w sekcji pamięci danych. Kliknij **Create instance** / **Create namespace**. Utwórz dwie zwykłe przestrzenie KV o nazwach `wina-glosy-produkcyjne` i `wina-glosy-testowe`. Pozostaw obie puste. Brak wpisów oznacza zero głosów.
2. Wróć do **Workers & Pages → Twój projekt → Settings → Bindings**. Wybierz środowisko **Production**, potem **Add → KV namespace**. W polu **Variable name** wpisz dokładnie `VOTES`, a z listy wybierz **wina-glosy-produkcyjne**. Zapisz.
3. Przełącz środowisko na **Preview** i powtórz, wybierając **wina-glosy-testowe**. Nazwa zmiennej również ma brzmieć `VOTES`. Sprawdź uwagę panelu o zastosowaniu zmian po ponownym wdrożeniu.
4. W **Settings → Variables and Secrets** wybierz **Production** i dodaj `VOTE_SECRET`, typ **Secret** lub opcja **Encrypt**. Jako wartość użyj unikalnego losowego ciągu 64 liter i cyfr z generatora w menedżerze haseł. Zachowaj go w menedżerze haseł. Tak samo dodaj drugi, różny sekret dla **Preview**. Zachowaj wartość między kolejnymi aktualizacjami strony, aby wcześniej wydane identyfikatory nadal dawały się rozpoznać. Sekrety należą do panelu Cloudflare, poza plikami serwisu.

[Utworzenie przestrzeni KV](https://developers.cloudflare.com/kv/get-started/) · [Połączenia i sekrety w Pages](https://developers.cloudflare.com/pages/functions/bindings/) · [Bieżące limity darmowego KV](https://developers.cloudflare.com/kv/platform/pricing/)

## 5. Połącz formularz ze skrzynką

1. Załóż konto w [Formspree](https://formspree.io/). Dodaj projekt i formularz **Dolej swoją winę**. Wybierz i potwierdź adres, na który mają trafiać zgłoszenia. Ten adres może różnić się od publicznego adresu do zgłoszeń naruszeń.
2. W ustawieniach wysyłki formularza (**Workflow → Email**, w starszym panelu **Settings**) sprawdź odbiorcę. W **Settings → Spam protection** wyłącz reCAPTCHA dla tego formularza, jeśli jest włączona. Strona wysyła zgłoszenie z serwera i już sprawdza pole-pułapkę. Dostawca nie może wymagać od tego serwera rozwiązania zagadki w przeglądarce.
3. Znajdź na ekranie integracji **Form endpoint** w postaci `https://formspree.io/f/IDENTYFIKATOR`. Skopiuj tylko rzeczywisty fragment po `/f/`.
4. W Cloudflare otwórz **Twój projekt Pages → Settings → Variables and Secrets**, wybierz **Production** i dodaj `FORMSPREE_ID` z tym identyfikatorem. W **Preview** ustaw identyfikator drugiego formularza testowego dostarczającego pocztę do Twojej skrzynki. Oba formularze na jednym koncie korzystają z jego wspólnego limitu. Sprawdź odbiorcę również dla formularza testowego.
5. W projekcie Pages przejdź do **Deployments**, wybierz aktualną wersję głównej gałęzi, menu **… → Retry deployment**. Równie dobrze możesz wprowadzić drobną zmianę w GitHub i wybrać **Commit changes**. Powtórz wdrożenie po każdej zmianie połączeń lub sekretów. Po zakończeniu kliknij adres nowej wersji.
6. Plan Free przewiduje 50 zgłoszeń miesięcznie. Po przekroczeniu limitu Formspree może zapisać zgłoszenia w **Submissions → Over Limit**, wstrzymując powiadomienia. Monitoruj limit oraz foldery **Inbox**, **Spam** i **Over Limit**. Gdy limit się odnowi, wybierz **Reprocess** przy oczekującej wiadomości. Sam komunikat o przyjęciu formularza nie potwierdza, że powiadomienie jest już w skrzynce. Link zgłoszenia naruszenia otwiera zwykłą pocztę i działa niezależnie od Formspree.

[Ustawienie odbiorcy](https://help.formspree.io/articles/form-and-project-settings/changing-a-form-email-address) · [Ustawienia reCAPTCHA](https://help.formspree.io/articles/form-and-project-settings/recaptcha-settings) · [Limity konta](https://help.formspree.io/articles/account-management/account-limits) · [Obsługa zgłoszeń ponad limit](https://help.formspree.io/articles/form-and-project-settings/over-limit-submissions/)

## 6. Sprawdź podgląd przed podpięciem domeny

1. W GitHub otwórz repozytorium. Z listy gałęzi przy nazwie **main** utwórz gałąź **proba**. Na tej gałęzi popraw np. jedno słowo w dokumencie wdrożeniowym, zapisz zmianę i otwórz **Pull requests → New pull request**, wybierając `main` jako bazę i `proba` jako zmiany. W Pages pod **Deployments** wybierz pozycję typu **Preview** dla `proba` i jej adres. Podgląd może być osiągalny dla osoby mającej jego link. Nie wprowadzaj prawdziwych danych klientów.
2. Na telefonie dotknij butelki raz i sprawdź, czy historia pojawi się po około siedmiu sekundach. Zamknij butelkę, otwórz ponownie i dotknij kilka razy, aby przyspieszyć otwarcie do trzech sekund. Użyj przycisku „Nalej następną” i sprawdź, czy historia się nie powtarza w obrębie cyklu. W Piwniczce przełączaj pięć szczepów i otwórz link udostępniony z butelki.
3. Z dwóch różnych profili przeglądarki dolej do tej samej historii, a następnie odśwież stronę. Każdy profil powinien mieć jeden głos. W zwykłym i prywatnym oknie upewnij się, że przeglądarki nie dzielą danych. Suma w KV może odświeżyć się z opóźnieniem. Ponowne wyświetlenie tej historii w butelce i w Piwniczce powinno pokazać ten sam stan reakcji.
4. Otwórz zakładkę „Zabawy” i wygeneruj etykietę z polskimi znakami i długą nazwą. Pobierz PNG i otwórz go w galerii. Zakręć kołem przyciskiem i gestem. Sprawdź wyjaśnienie tłumacza i skopiuj wymówkę do pustej wiadomości.
5. Na prawdziwym adresie podglądu spróbuj wysłać pusty formularz i formularz bez akceptacji. Następnie prześlij krótki fikcyjny wpis z wyróżniającym go słowem. Sprawdź tę samą treść w panelu testowego formularza oraz w swojej skrzynce, także w Spamie. Usuń próbkę z obu miejsc. Otwórz **Zgłoś naruszenie** przy historii i sprawdź, czy e-mail ma właściwego odbiorcę i wskazuje właściwy wpis.
6. Sprawdź, czy obie strony prawne pokazują Twoje poprawne dane i okres retencji. Przy dobrej wersji wybierz w GitHub **Merge pull request**. Zmiany trafią do gałęzi produkcyjnej. Otwórz główny adres `.pages.dev`. Liczniki mają zaczynać się od zera. Po uruchomieniu produkcji sprawdź także rzeczywisty odbiór zgłoszenia przez formularz produkcyjny. Oznacz je w treści jako próbne.

## 7. Podłącz winahandlowca.pl

1. Dodaj domenę **winahandlowca.pl** do tego samego konta Cloudflare, jeśli jeszcze jej tam nie ma. Zapisz kopię dotychczasowej strefy DNS i porównaj rekordy zaimportowane przez Cloudflare z listą u dotychczasowego operatora. Zwróć uwagę na usługi pocztowe — rekordy MX, wpisy SPF, DKIM i DMARC oraz host serwera poczty. Rekordy kierujące na serwer poczty mają działać w trybie **DNS only**. Strona nie wymaga włączania Cloudflare Email Routing.
2. Jeżeli domena dotąd używała serwerów nazw innego dostawcy, wykonaj kroki migracji wyświetlane przez Cloudflare, łącznie z obsługą DNSSEC, jeśli jest włączony. U rejestratora domeny wpisz dwa serwery nazw przydzielone Twojej strefie. Poczekaj na status **Active**. Jeśli domena już działa na tym koncie Cloudflare, przejdź od razu do następnego kroku.
3. Wejdź do **Workers & Pages → Twój projekt → Custom domains → Set up a domain**. Wpisz **winahandlowca.pl** i zatwierdź rekord proponowany przez panel. Jeżeli pod tą domeną działa poprzednia witryna, to jest moment przełączenia ruchu. Zapisz poprzedni rekord i cel hostingu, aby w razie potrzeby móc powrócić.
4. Po uzyskaniu statusu **Active** otwórz **https://winahandlowca.pl** na telefonie poza domowym Wi-Fi. Sprawdź polską pisownię nazwy w podglądzie linku, połączenie HTTPS i działanie poczty domeny przez zewnętrzną wiadomość do Twojej skrzynki.

[Domena główna w Pages](https://developers.cloudflare.com/pages/configuration/custom-domains/) · [Dodawanie domeny do Cloudflare](https://developers.cloudflare.com/fundamentals/manage-domains/add-site/) · [DNS poczty](https://developers.cloudflare.com/dns/troubleshooting/email-issues/)

## 8. Dopisz historię, popraw literówkę albo wycofaj wpis

1. W GitHub otwórz **public → data → historie.json → ołówek**. Lista `categories` opisuje pięć szczepów, a lista `stories` przechowuje historie.
2. Wybierz wpis w odpowiednim szczepie. Skopiuj jego obiekt od `{` do `}` i wstaw jako kolejny element `stories`. Oddziel sąsiednie elementy przecinkiem; po ostatnim elemencie, przed `]`, przecinka nie ma. Jako wzoru możesz użyć poniższej propozycji.

   ```json
   {
     "id": "cabernet-kalendarz-zakupow",
     "category": "cabernet",
     "title": "Zgodziła się data.",
     "body": "Klient zaprosił mnie na rozmowę w piątek. Wpisałem piątek jako datę podpisu. W piątek ustaliliśmy termin rozmowy."
   }
   ```

3. `id` to nowy, unikalny zapis małymi literami bez polskich znaków, z cyframi i łącznikami. `category` przyjmuje jedną z wartości `pinot`, `cabernet`, `riesling`, `merlot`, `prosecco`. `title` to nagłówek, `body` to historia. W tekście możesz używać polskich cudzysłowów „ ”. Zewnętrzne cudzysłowy w składni JSON pozostają proste i podwójne.
4. Przy korekcie historii poprawiaj `title` lub `body`, zachowując `id` przypisane do linku i głosów. Przy usuwaniu wpisu redakcyjnego usuń cały obiekt oraz odpowiedni przecinek. Przy trwałym wycofaniu usuń w KV zapisy tej historii zgodnie z opisem utrzymania poniżej.
5. Wybierz **Commit changes** i zapisz najpierw na osobnej gałęzi, jak w punkcie 6. Otwórz podgląd, wybierz szczep i sprawdź nową historię oraz reakcję. Scal zmianę z `main`. Historia będzie dostępna po zakończeniu automatycznego wdrożenia. Gdy pojawia się błąd całej listy, cofnij edycję i sprawdź przecinki oraz cudzysłowy.

## 9. Odbieranie i usuwanie zgłoszeń

- Raz w tygodniu otwórz skrzynkę oraz **Formspree → Submissions**, w tym foldery **Spam** i **Over Limit**. Usuń kopie przesłane już do skrzynki i zatwierdź usunięcie. W darmowym planie wiadomości starsze niż 30 dni mogą zniknąć z widoku bez fizycznego usunięcia. Gdy kopia przestała być dostępna z panelu, skontaktuj się z pomocą Formspree w sprawie jej usunięcia.
- Historie czytaj w skrzynce. Odrzuć wpis z danymi umożliwiającymi identyfikację lub usuń takie szczegóły przed publikacją. Publikuj wyłącznie zredagowaną wersję. Usuń wiadomość roboczą po decyzji. Pilnuj daty granicznej podanej w polityce także dla zgłoszeń czekających na decyzję. Opróżnij również kosz skrzynki i uwzględnij harmonogram kopii zapasowych dostawcy.
- W razie zgłoszenia naruszenia znajdź historię po jej linku lub identyfikatorze. Rozpatrz prośbę, wprowadź korektę lub usuń wpis i odpisz zgłaszającemu. Przy wycofaniu sprawdź, czy starsze, osobno dostępne podglądy lub deploymenty nadal zawierają materiał — usuń takie kopie z panelu po zachowaniu bezpiecznej wersji głównej. Usuń z KV wyłącznie rekordy jednoznacznie przypisane do wycofanej historii; użyj filtra jej identyfikatora w zakładce **KV Pairs** i sprawdź pełną nazwę każdego klucza.
- Przy przekroczeniu limitu zapisów KV sprawdź **Workers KV → wybrana przestrzeń → Analytics** i bieżące limity planu. W przypadku braku konfiguracji lub awarii użytkownik powinien móc ponowić działanie po przywróceniu usługi. Nigdy nie uzupełniaj sum ręcznie, żeby „naprawić” wskaźnik.
- Gdy po aktualizacji strona działa błędnie, otwórz **Pages → Deployments**, znajdź wcześniejsze poprawne wdrożenie produkcyjne i w menu **…** wybierz **Rollback to this deployment**. Następnie popraw źródła w GitHub. Powrót do poprzedniej wersji plików nie cofa danych z KV ani wiadomości e-mail.

[Historia wersji i powrót do poprzedniego wdrożenia](https://developers.cloudflare.com/pages/configuration/rollbacks/)

## Podstawa opracowania dokumentów publicznych

- [RODO, w szczególności art. 6, 13, 15–22 i 77](https://eur-lex.europa.eu/eli/reg/2016/679/oj?locale=PL)
- [Ustawa o świadczeniu usług drogą elektroniczną, m.in. art. 5 i 8](https://eli.gov.pl/eli/DU/2002/1204)
- [Prawo komunikacji elektronicznej, art. 399](https://eli.gov.pl/eli/DU/2024/1221/ogl/pol)
- [UODO — jak wnieść skargę](https://uodo.gov.pl/pl/138/155)
- [Zasady przetwarzania w Formspree](https://formspree.io/legal/privacy-policy/) · [Standardowe klauzule umowne Cloudflare](https://www.cloudflare.com/cloudflare-customer-scc/)
