# Kioku 記憶

Appli personnelle d'entraînement de la mémoire et de culture générale, utilisable **hors connexion** sur PC et téléphone (PWA).

- **Aujourd'hui** : 10 questions par jour en répétition espacée (boîtes de Leitner), une anecdote sourcée par jour, un bonsaï qui fleurit.
- **Cours** : fiches courtes par matière et par niveau (primaire → doctorat ; A1 → C2 pour les langues).
- **Tests de niveau** par matière, puis niveau adaptatif.
- **Dictées** audio (voix neuronale Piper « Siwis », CC BY 4.0) avec correction mot à mot.
- **Calendrier** pour revoir les questions et réponses de chaque jour.

L'appli est dans `docs/` (servie par GitHub Pages). La progression reste dans le navigateur de chaque appareil (export/import dans Réglages).

## Mettre à jour
1. Modifier le contenu dans `docs/data/*.js` (ne jamais changer les identifiants existants : la progression y est liée).
2. Dictées : `python3 tools/gen_audio.py docs <voix.onnx>`.
3. `python3 tools/build.py docs` (polices, icônes, liste de cache du service worker).

# Tanjobi 誕生日 (carnet d'anniversaires)

Appli indépendante, dans `docs/anniversaires/` (adresse : `/kioku/anniversaires/`). Prochains anniversaires, vue de l'année, idées cadeaux, jeu pour retenir les dates, import de contacts et export vers un agenda.

Les dates saisies restent dans le navigateur (localStorage, clé `tanjobi-v1`) : **ne jamais mettre de vrais anniversaires dans ce dépôt, il est public**.

Après une modification : `python3 tools/build.py docs/anniversaires tanjobi 誕 "#2a2350" "#d8342b"`.
