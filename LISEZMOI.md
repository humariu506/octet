# Octet · révisions BUT3 Informatique

Appli de révision façon Duolingo, installable sur téléphone (PWA) et utilisable hors ligne.

- 6 cours intégrés, 273 questions : optimisation (CM1, CM2), modélisations mathématiques (CM1, CM2), multimédia (CM1, CM2)
- 8 types d'exercices : QCM, choix multiples, vrai/faux, réponse à saisir, texte à trous, paires, remise en ordre, cartes mémoire
- XP, niveaux, série de jours, objectif quotidien, badges
- Répétition espacée (boîtes de Leitner : 1, 3, 7, 16 puis 35 jours) et révision des erreurs
- Import de nouveaux cours en JSON, sauvegarde et restauration de la progression

## Installer sur ton téléphone

Une PWA doit être servie en HTTPS. Deux façons gratuites :

### GitHub Pages (durable, recommandé)
1. Crée un dépôt public sur github.com, par exemple `octet`.
2. « Add file » → « Upload files » : glisse **le contenu** du dossier `octet` (index.html, app.js, sw.js, manifest.webmanifest, icons/, courses/), puis « Commit changes ».
3. Settings → Pages → Source : « Deploy from a branch », branche `main`, dossier `/ (root)`, Save.
4. Une à deux minutes plus tard, l'appli est en ligne sur `https://TON-PSEUDO.github.io/octet/`.

### Netlify Drop (le plus rapide)
1. Va sur https://app.netlify.com/drop et glisse le dossier `octet`.
2. Tu obtiens une adresse en `https://….netlify.app`. Crée un compte gratuit pour la conserver.

### Puis, sur le téléphone
- **Android (Chrome)** : ouvre l'adresse, menu ⋮ → « Installer l'application ».
- **iPhone (Safari)** : ouvre l'adresse, bouton Partager → « Sur l'écran d'accueil ».

L'appli fonctionne ensuite hors ligne. La progression est stockée sur le téléphone : pense à l'exporter (onglet Progrès → Sauvegarde) avant de changer d'appareil.

## Tester sur ordinateur
Dans le dossier : `python3 -m http.server 8000`, puis ouvre http://localhost:8000.
(Ouvrir index.html en double-cliquant ne marche pas : les cours sont chargés par le réseau.)

## Ajouter des cours
Voir `AJOUTER-UN-COURS.md`.

## Mettre à jour l'appli déjà installée
Remplace les fichiers sur l'hébergement. Si tu modifies `app.js` ou `index.html`, change aussi la valeur de `CACHE` en haut de `sw.js` (ex. `octet-1.0.1`) : l'appli proposera « Nouvelle version disponible — Recharger ». Les nouveaux cours, eux, apparaissent dès la prochaine ouverture en ligne.
