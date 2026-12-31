# Wie van ons? op Android en Google Play

**Stand 31 december 2026.** De app staat in Play Console (app-ID 4973326034222484928, persoonlijk account "Wie van ons? Vriendenspel"). Android begint **gratis**: `"androidGratis": true` in `package.json`. Alle spellen staan open en er zijn geen aankopen, dus Google toont geen adres in de winkel. Ingevuld en bewaard in Play Console: alle app-content, categorie (Vrije tijd), contact, winkelteksten, landen voor de gesloten test (NL, BE), testerslijst "Testers Wie van ons" en een conceptrelease. Nog te doen: afbeeldingen en app-bundel uploaden, 12 testers toevoegen, ter beoordeling insturen.

Later toch betaald:

1. Zet `androidGratis` op `false` en gebruik in `store-android/listing.json` de tekst `fullDescriptionBetaald`.
2. Stel het betalingsprofiel in en maak de drie producten (zie onder).
3. Vul in Play Console opnieuw in: Inloggegevens ("Ja", er zijn betaalde onderdelen) en Contentclassificaties (digitale aankopen: "Ja").

Dezelfde app als op de iPhone, met dezelfde drie spellen en dezelfde aankopen (€ 1,99 per stuk, alleen de host betaalt). GitHub bouwt de Android-app op een Linux-machine in de cloud: `.github/workflows/android.yml`.

## Wat de bouwstraat doet

Bij elke wijziging in `app/`, de spelbestanden of `krabbel/` (en met "Run workflow"):

1. `node build.mjs android` zet de website in `www/`, maakt het Android-project (Capacitor) en zet naam, versie, staand scherm, scherm-aan, aankopen (Google Play Billing), icoon en opstartscherm goed. De versionCode is het runnummer van de workflow.
2. Gradle bouwt een ondertekende app-bundel (`wie-van-ons.aab`, voor Google Play) en een `wie-van-ons.apk`.
3. Beide komen bij de release **android**: https://github.com/puria1998/wie-van-ons/releases/tag/android. De apk kun je direct op een Android-telefoon zetten (installeren uit onbekende bron toestaan). Aankopen werken alleen in de versie uit Google Play.
4. De app start in een Android-emulator; de screenshots staan in de branch `android-shots` en bij de run.
5. Alleen met het geheim `PLAY_SERVICE_ACCOUNT_JSON` en "Run workflow" met een track: uploaden naar Google Play met `play.mjs` (app-bundel, winkelteksten en de drie aankopen).

## De uploadsleutel

Google Play wil dat elke app-bundel is ondertekend met dezelfde uploadsleutel. De eerste run maakt die sleutel (RSA 4096) en bewaart hem alleen versleuteld in de branch `android-key` (`upload.p12.enc`, met het openbare certificaat `upload_certificate.pem`). Het wachtwoord is afgeleid van het geheim `ASC_KEY_P8`, dat al in GitHub staat. Zonder dat geheim is het bestand onbruikbaar. Google maakt zelf de echte ondertekeningssleutel voor de winkel (Play App Signing).

Vervang je ooit `ASC_KEY_P8`, of raakt de sleutel kwijt: verwijder de branch `android-key`, laat de workflow een nieuwe sleutel maken en vraag in Play Console om een nieuwe uploadsleutel (Testen en uitbrengen → App-integriteit → Play App Signing → "Reset van uploadsleutel aanvragen") met het nieuwe `upload_certificate.pem`.

## Wat je zelf moet doen (eenmalig)

1. **Ontwikkelaarsaccount**: maak op https://play.google.com/console een persoonlijk account met je Google-account, betaal $ 25 en rond de identiteitscontrole af (paspoort of rijbewijs). Dat kan een paar dagen duren. Zet ook je telefoonnummer en e-mail bevestigd.
2. **Betalingsprofiel**: Play Console → Instellingen → Betalingsprofiel. Nodig om aankopen te verkopen (bankrekening en belastinggegevens vul je zelf in).
3. **App maken**: "App maken" → naam `Wie van ons? Vriendenspel`, standaardtaal Nederlands, type **Game**, **Gratis**. Vink de verklaringen aan.
4. **Eerste app-bundel**: Testen en uitbrengen → Testen → **Gesloten test** (Alpha) → Nieuwe release → upload `wie-van-ons.aab` van de release-pagina hierboven. Google eist dat de eerste upload met de hand gaat. Laat Google de ondertekeningssleutel beheren (standaard).
5. **12 testers, 14 dagen**: nieuwe persoonlijke accounts mogen pas naar de Play Store na een gesloten test met minstens 12 testers die 14 dagen achter elkaar meedoen. Zet hun Gmail-adressen in een e-maillijst bij de gesloten test, stuur ze de aanmeldlink, en laat ze de app installeren en af en toe spelen. Daarna vraag je in het Dashboard "Toegang tot productie" aan.

Daarna kan de rest automatisch: zie "Automatisch uploaden".

## Antwoorden voor Play Console

**Winkelvermelding** (Groeien → Winkelvermelding): teksten staan in `store-android/listing.json`. Afbeeldingen: `icon-512.png` (512 × 512, maakt de bouwstraat), `feature-graphic.png` (1024 × 500) en `phone-1.png` t/m `phone-8.png` (1080 × 1920, Play eist nu 9:16). De feature graphic en de screenshots staan niet in git (te groot voor de webeditor); je krijgt ze los en uploadt ze één keer in Play Console.
- App-naam: Wie van ons? Vriendenspel
- Korte beschrijving: Partyspellen over elkaar: stem stiekem, zet op volgorde en teken met vrienden.
- Categorie: Game → Casual. Tags: Party, Trivia, Tekenen (wat Play aanbiedt).
- Contact: puria.mosayebi@gmail.com, website https://puria1998.github.io/wie-van-ons/
- Privacybeleid: https://puria1998.github.io/wie-van-ons/privacy.html

**Landen** (Testen en uitbrengen → Productie → Landen/regio's): Nederland en België.

**App-content** (Beleid → App-content):
- Toegang tot app: alle functies zijn beschikbaar zonder speciale toegang (geen inlog).
- Advertenties: nee.
- Contentbeoordeling (IARC-vragenlijst, categorie Game): geweld nee; seksualiteit: verwijzingen/suggestieve tekst ja (vragen over daten en de 18+-categorie, alleen tekst, geen beelden), naaktheid nee; grof taalgebruik: mild; middelen: verwijzingen naar alcohol ja (een paar vragen in Feest & uitgaan), geen gebruik; gokken nee; interactie tussen gebruikers: ja (spelers zien elkaars bijnaam, tekeningen, gokken en eigen stellingen, alleen binnen een spel); deelt locatie nee; digitale aankopen ja.
- Doelgroep: alleen 18 en ouder. De app is niet bedoeld voor kinderen.
- Nieuws-app: nee. Overheids-app: nee. Financiële functies: geen. Gezondheid: geen.
- Gegevensveiligheid:
  - Verzamelt of deelt de app gegevens? Ja.
  - Versleuteld onderweg: ja (wss/https). Verwijderen aanvragen: niet nodig, er zijn geen accounts en online gegevens verdwijnen binnen twee dagen vanzelf.
  - Persoonlijke gegevens → Naam (de bijnaam): verzameld, niet gedeeld, nodig voor app-functionaliteit, niet optioneel.
  - App-activiteit → Andere door gebruikers gegenereerde content (eigen stellingen, tekeningen, gokken) en In-app-acties (stemmen, volgordes): verzameld, niet gedeeld, voor app-functionaliteit.
  - Niets anders: geen locatie, contacten, apparaat-ID's, analyse of advertenties. Betalingen gaan via Google Play; de app slaat zelf niets over betalingen op een server op.

**In-app-producten** (Monetiseren → Producten → In-app-producten → Eenmalige producten). Product-ID's precies zo, de app zoekt hierop:

| Product-ID | Naam | Prijs |
|---|---|---|
| io.github.puria1998.wievanons.meestestemmen | Meeste Stemmen: alle rondes | € 1,99 |
| io.github.puria1998.wievanons.opvolgorde | Op Volgorde | € 1,99 |
| io.github.puria1998.wievanons.krabbel | Krabbel | € 1,99 |

Beschrijvingen staan in `store-android/listing.json`. Kies bij de koopoptie "Terugwaarts compatibel" (legacy compatible) en activeer hem. Producten kun je pas maken na de eerste upload (de app moet de BILLING-machtiging hebben; die zit erin).

## Automatisch uploaden (optioneel)

1. Google Cloud Console: maak een project, zet de "Google Play Android Developer API" aan, maak een serviceaccount en daarvan een JSON-sleutel.
2. Play Console → Gebruikers en rechten → nodig het e-mailadres van het serviceaccount uit met rechten op deze app (releases beheren, winkelvermelding, producten).
3. Zet de inhoud van de JSON-sleutel in GitHub als geheim `PLAY_SERVICE_ACCOUNT_JSON`.
4. Actions → Android-app → Run workflow → kies `alpha` (gesloten test) of `internal`. De workflow uploadt de app-bundel en werkt winkelteksten en aankopen bij (`node play.mjs --track … --aab … --listing --products`).

## Nieuwe versie

Verhoog `version` in `package.json` (zelfde nummer als de iPhone-app). Elke run krijgt vanzelf een hogere versionCode.
