# Site web HK Business

Visite immersive des bureaux, demande de devis par WhatsApp ou e-mail, contacts.

## Voir le site sur cet ordinateur

Double-cliquez sur `Voir le site.bat`. Le site s'ouvre sur http://localhost:4173. Fermez la fenêtre noire pour l'arrêter.
(Ouvrir `index.html` directement ne marche pas : le navigateur bloque les photos.)

## Changer les coordonnées, les tarifs ou le personnel

Tout est dans `site/js/config.js` :

- `COORD` : WhatsApp, téléphone, e-mail, site. Si vous changez le téléphone ou l'e-mail, changez-les aussi dans `site/index.html` (bloc `application/ld+json` pour Google et message `noscript` en bas).
- `TARIFS` : `null` affiche « Sur devis ». Un nombre, par exemple `50000`, affiche un prix par jour en FCFA et calcule le total.
- `EQUIPE` : les métiers proposés dans le devis.

Les textes des bureaux sont dans `site/index.html`.

## Les photos

Les 7 photos sont celles de HK Business, créées avec ChatGPT (vérifié dans les fichiers) et remplacées le 29 décembre 2026. Celle de l'élevage vient de l'affiche « On élève aussi », sans son texte.

## Mettre en ligne avec GitHub et Render (comme Coeur a Coeur)

Le code est dans le dépôt GitHub public https://github.com/LUX12204/hk-business, et Render fait tourner le site gratuitement. Le fichier `render.yaml` est prêt.

1. Après une modification, enregistrez-la avec git, puis envoyez-la depuis ce dossier : `git push`
2. Render met alors le site à jour tout seul, en une ou deux minutes.

Le site est en ligne depuis le 30 décembre 2026 : https://hk-business.onrender.com

Il a été créé avec `New`, puis `Static Site` (Publish Directory : `site`), car Render a refusé le `Blueprint`. Les réglages de `render.yaml` ne sont donc pas appliqués automatiquement : les en-têtes de sécurité se recopient à la main dans Render, `Settings`, puis `Headers`.

GitHub Pages n'est pas conseillé : il interdit d'héberger une activité commerciale.

## Mettre en ligne sur Vercel (autre possibilité)

L'offre gratuite de Vercel (Hobby) est réservée à un usage non commercial : pour l'entreprise, prenez l'offre Pro.

Ouvrez un terminal dans ce dossier, puis une commande à la fois :

1. `npm run verifier` : contrôle que rien ne manque.
2. `npx vercel@latest login` : connexion à votre compte.
3. `npm run apercu` : met en ligne une version d'essai et donne son adresse. La première fois, acceptez les réponses proposées.
4. `npm run en-ligne` : met en ligne la version officielle.

Ensuite, une fois l'adresse définitive connue :

5. Dans Vercel, `Settings` puis `Domains`, ajoutez votre nom de domaine et suivez les réglages affichés.
6. `npm run domaine -- https://www.votre-domaine.ci` : enregistre l'adresse pour Google et pour l'aperçu WhatsApp ou Facebook.
7. Écrivez ce domaine dans `COORD.site` (sans `https://`), puis relancez `npm run en-ligne`.

Attention : `hkbusiness.com` est déposé depuis 2003 et garé chez un revendeur (vérifié le 29 décembre 2026). La carte « Site web » reste masquée tant que `COORD.site` est vide.

## Contenu du dossier

- `site/` : le site, seule partie envoyée en ligne.
- `sources/images-4k/` : les 14 photos finales en 4K (7 pour ordinateur, 7 pour téléphone).
- `sources/photos-originales/` : vos 7 images d'origine.
- `sources/logo/` : le logo en SVG. Les versions `-lisse` sont celles du site.
- `scripts/` : aperçu, contrôle, domaine et traitement des photos.
- `conception/` : les choix de design.

## Refaire une photo

1. Placez la nouvelle photo en PNG dans `sources/photos-originales/`, sous le même nom (par exemple `event.png`).
2. Agrandissez-la 4 fois avec Real-ESRGAN, modèle `realesrgan-x4plus`, en PNG du même nom.
3. Détourez les personnes avec rembg (`u2net`, masque seul), en PNG du même nom : il sert au relief.
4. `python scripts/images.py <dossier des x4> <dossier des masques> event`

Les versions ordinateur et téléphone sont fabriquées à partir de la même photo. Si la scène change, adaptez les réglages au début de `images.py` (logos, cadrage, sol) et les points `c` au début de `site/js/visite.js`.
