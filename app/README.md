# Wie van ons? als app (iPhone en Android)

Dit is de App Store-versie van de website. GitHub bouwt de app op een Mac in de cloud, dus zelf heb je geen Mac nodig. De Android-versie voor Google Play bouwt GitHub op Linux: zie [ANDROID.md](ANDROID.md).

De app heet **Wie van ons?** (in de App Store: Wie van ons? Vriendenspel) en heeft drie spellen:
- **Meeste Stemmen**: gratis met rondes van 15 vragen. Rondes van 25, 40 of alle vragen zijn een eenmalige in-app-aankoop van € 1,99.
- **Op Volgorde**: eenmalige in-app-aankoop van € 1,99.
- **Krabbel** (vanaf versie 1.1): tekenen en raden, eenmalige in-app-aankoop van € 1,99 met alle woordpakketten. Krabbel is gemaakt door een vriend (github.com/martijnroel294-cmd/Krabbel) en staat in de map `krabbel/` met een eigen pagina, eigen stijl en een rechtstreekse verbinding tussen de telefoons (PeerJS).

Alleen wie een spel start (de host) heeft een aankoop nodig; de rest doet gratis mee, in de app of via de website. Op de website staan alle spellen gratis open, ook om zelf te starten (sinds 31 december 2026).

Verschillen met de website:
- Strafmodus (strafpunten en onschuldige opdrachten) in plaats van het drankspel. Apple weigert drankspel-apps.
- De 18+-categorie staat standaard uit.
- Lettertypes en de verbindingsbibliotheek zitten in de app zelf, dus de app opent ook zonder internet.
- Trillen bij het alarm, het deelvenster van iOS en het scherm blijft aan tijdens het spelen.

## Wat staat waar

| Bestand | Wat het doet |
|---|---|
| `build.mjs`, `build-android.mjs` | Zet de website in de app, maakt het Xcode-project, het icoon en het opstartscherm (`node build.mjs android`: het Android-project) |
| `native.js` | Koppelt trillen, delen en aankopen (StoreKit of Google Play Billing, via @capgo/native-purchases) aan de telefoon, en op Android de terugknop |
| `asc.mjs` | Controleert App Store Connect vóór het uploaden, kiest het buildnummer en maakt de aankopen aan |
| `review-shot.mjs` | Maakt in Chrome een screenshot van het koopscherm voor Apple; `asc.mjs` uploadt het |
| `STORE.md` | Alle teksten en antwoorden voor App Store Connect |
| `krabbel-patch.py` | Zet een nieuwe versie van Krabbel (het originele `www/index.html`) om naar `krabbel/index.html` in deze app: aankoop, terugknop, deellinks |
| `../.github/workflows/ios.yml`, `android.yml` | De bouwstraten voor iPhone en Android. Google Play: zie `ANDROID.md`, `play.mjs` en `store-android/` |

## Stappen naar de App Store

1. **Apple Developer-account.** Aanmelden via de Apple Developer-app op je iPhone (Account → Enroll, als individu). Wacht tot Apple het goedkeurt.

2. **API-sleutel maken.** Ga op appstoreconnect.apple.com naar Gebruikers en toegang → Integraties → App Store Connect API → Teamsleutels → +. Naam: GitHub. Toegang: **Admin** (nodig om de app te mogen ondertekenen). Download het .p8-bestand. Dat kan maar één keer. Schrijf de **Key ID** en de **Issuer ID** op (die staat boven de lijst met sleutels).

3. **Geheimen in GitHub zetten.** Ga in deze repo naar Settings → Secrets and variables → Actions → New repository secret, en maak er drie:
   - `ASC_KEY_ID`: de Key ID
   - `ASC_ISSUER_ID`: de Issuer ID
   - `ASC_KEY_P8`: de hele inhoud van het .p8-bestand, inclusief de regels met BEGIN en END

4. **Eerste run.** Ga naar Actions → iOS-app → Run workflow, laat "Uploaden" aangevinkt en klik op Run workflow. De eerste keer registreert hij de bundel-ID en stopt hij met de melding dat de app nog niet bestaat. Dat is de bedoeling.

5. **Overeenkomst voor betaalde apps.** Ga in App Store Connect naar Zakelijk (Business) en accepteer de overeenkomst voor betaalde apps (Paid Apps Agreement). Vul je bankrekening en de belastingformulieren in. Zonder deze overeenkomst kan niemand Op Volgorde kopen, ook niet in TestFlight. Tip: meld je daarna aan voor het App Store Small Business Program, dan houdt Apple 15% in plaats van 30% in.

6. **App aanmaken in App Store Connect.** Apps → + → Nieuwe app: platform iOS, naam "Wie van ons?", taal Nederlands, bundel-ID `io.github.puria1998.wievanons`, SKU `wievanons`, volledige toegang.

7. **Tweede run.** Start de workflow opnieuw. Hij maakt nu ook de aankopen aan (naam, beschrijving, prijs € 1,99, alle landen en het screenshot voor Apple). Lukt een stap daarvan niet, dan staat er een gele waarschuwing bij de run met wat je zelf moet invullen; de build gaat gewoon door. Na ongeveer 10 minuten staat de build in App Store Connect onder TestFlight. Apple controleert hem eerst even; dat duurt 5 tot 30 minuten. Daarna kun je hem via TestFlight op je eigen iPhone zetten. Kopen in TestFlight is gratis (proefomgeving).

8. **Productpagina invullen.** Neem de teksten, URL's, leeftijdsvragen en privacyantwoorden over uit `STORE.md`, upload de screenshots en kies de build. Voeg bij "In-app-aankopen en abonnementen" beide aankopen toe aan deze versie: de eerste aankopen moeten samen met de app worden ingestuurd.

9. **Insturen.** Klik op "Ter beoordeling indienen". Apple beoordeelt de app meestal binnen een paar dagen.

## Nieuwe versie uitbrengen

Pas `version` aan in `package.json` (bijvoorbeeld 1.0.1) en start de workflow. Het buildnummer telt vanzelf op. Elke wijziging aan de website of de app start ook een controlebuild voor de simulator, met screenshots onder Artifacts bij de run en in de branch `simulator-shots`.

## Nog een spel toevoegen

Een nieuw betaald spel krijgt een eigen product-ID. Zet het in `GAMES` bovenin het spel (game.js) en in `IAPS` in `asc.mjs`; de workflow maakt de aankoop dan zelf aan. Een spel met een eigen pagina (zoals Krabbel) krijgt in `GAMES` ook `page`: de startpagina stuurt je daarheen met `?go=new`, `?go=local` of `?join=CODE`.

## Nieuwe spellen testen

Op dezelfde golf, Bluffen en Doorgeefspel staan in de map `test/`. Ze zitten alleen in de iPhone-app als `"testspellen": true` in `package.json` staat (tegels met "Test", gratis te starten). Zet dat op `false` voor een versie die zonder deze spellen naar de App Store gaat.

Vieze Vijf (18+) staat in dezelfde map, met de vragen in `test/vijf.js`. Dat spel staat alleen op de website: `build.mjs` laat het vragenbestand weg en `game.js` toont de tegel niet in de app.

## Krabbel bijwerken

Let op: `krabbel/avatar.js` en de avatarstukken in `krabbel/index.html` zijn intussen van ons: alle zes spellen gebruiken dezelfde avatar (bewaard als `krabbel_av`, offline spelers per naam in `wvo-avs`). Neem die dus niet zomaar over uit een nieuwe versie van Krabbel.

Heeft de maker een nieuwe versie van Krabbel? Kopieer `packs.js` en `fonts/` uit zijn `www/` naar `krabbel/` en draai `python3 app/krabbel-patch.py <zijn www/index.html> krabbel/index.html`. Past een stap niet meer, dan stopt het script en zegt het welke.
