# Uploadsleutel van de Android-app

upload.p12.enc is de uploadsleutel, versleuteld (AES-256, PBKDF2). Het wachtwoord is HMAC-SHA256 van het geheim ASC_KEY_P8 met de tekst wvo-android-upload-v1. Zonder dat geheim is dit bestand onbruikbaar.

upload_certificate.pem is het openbare certificaat. Dat heb je nodig als je bij Google Play om een nieuwe uploadsleutel vraagt.

Gemaakt door run 1.
