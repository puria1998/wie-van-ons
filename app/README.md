# Wie van ons? als iPhone-app

Dit is de App Store-versie van de website. GitHub bouwt de app op een Mac in de cloud, dus zelf heb je geen Mac nodig.

Verschillen met de website:
- Strafmodus (strafpunten en onschuldige opdrachten) in plaats van het drankspel. Apple weigert drankspel-apps.
- De 18+-categorie staat standaard uit.
- Lettertypes en de verbindingsbibliotheek zitten in de app zelf, dus de app opent ook zonder internet.
- Trillen bij het alarm, het deelvenster van iOS en het scherm blijft aan tijdens het spelen.

## Wat staat waar

| Bestand | Wat het doet |
|---|---|
| `build.mjs` | Zet de website in de app, maakt het Xcode-project, het icoon en het opstartscherm |
| `native.js` | Koppelt trillen en delen aan iOS |
| `asc.mjs` | Controleert App Store Connect vóór het uploaden en kiest het buildnummer |
| `STORE.md` | Alle teksten en antwoorden voor App Store Connect |
| `../.github/workflows/ios.yml` | De bouwstraat |

## Stappen naar de App Store

1. **Apple Developer-account.** Aanmelden via de Apple Developer-app op je iPhone (Account → Enroll, als individu). Wacht tot Apple het goedkeurt.

2. **API-sleutel maken.** Ga op appstoreconnect.apple.com naar Gebruikers en toegang → Integraties → App Store Connect API → Teamsleutels → +. Naam: GitHub. Toegang: **Admin** (nodig om de app te mogen ondertekenen). Download het .p8-bestand. Dat kan maar één keer. Schrijf de **Key ID** en de **Issuer ID** op (die staat boven de lijst met sleutels).

3. **Geheimen in GitHub zetten.** Ga in deze repo naar Settings → Secrets and variables → Actions → New repository secret, en maak er drie:
   - `ASC_KEY_ID`: de Key ID
   - `ASC_ISSUER_ID`: de Issuer ID
   - `ASC_KEY_P8`: de hele inhoud van het .p8-bestand, inclusief de regels met BEGIN en END

4. **Eerste run.** Ga naar Actions → iOS-app → Run workflow, laat "Uploaden" aangevinkt en klik op Run workflow. De eerste keer registreert hij de bundel-ID en stopt hij met de melding dat de app nog niet bestaat. Dat is de bedoeling.

5. **App aanmaken in App Store Connect.** Apps → + → Nieuwe app: platform iOS, naam "Wie van ons?", taal Nederlands, bundel-ID `io.github.puria1998.wievanons`, SKU `wievanons`, volledige toegang.

6. **Tweede run.** Start de workflow opnieuw. Na ongeveer 10 minuten staat de build in App Store Connect onder TestFlight. Apple controleert hem eerst even; dat duurt 5 tot 30 minuten. Daarna kun je hem via TestFlight op je eigen iPhone zetten.

7. **Productpagina invullen.** Neem de teksten, URL's, leeftijdsvragen en privacyantwoorden over uit `STORE.md`, upload de screenshots en kies de build.

8. **Insturen.** Klik op "Ter beoordeling indienen". Apple beoordeelt de app meestal binnen een paar dagen.

## Nieuwe versie uitbrengen

Pas `version` aan in `package.json` (bijvoorbeeld 1.0.1) en start de workflow. Het buildnummer telt vanzelf op. Elke wijziging aan de website of de app start ook een controlebuild voor de simulator, met screenshots onder Artifacts bij de run.
