# Ajouter un cours à Octet

Un cours est un fichier JSON (un « pack »). Ta progression est liée à l'`id` du pack et à l'`id` de chaque question : tu peux mettre un pack à jour sans perdre ce que tu as déjà révisé, tant que ces identifiants ne changent pas.

## Méthode 1 : sans rien redéployer (depuis le téléphone)
1. Donne le PDF du cours à Claude avec le prompt ci-dessous (également copiable dans l'appli : onglet Cours → « Copier le prompt de génération »).
2. Enregistre la réponse dans un fichier `.json`.
3. Dans l'appli : onglet Cours → « Importer un fichier .json » (ou colle le texte).

Le cours importé est stocké sur l'appareil. Un pack importé avec le même `id` qu'un cours existant le remplace.

## Méthode 2 : l'intégrer à l'appli (pour tous tes appareils)
1. Dépose le fichier dans le dossier `courses/`.
2. Ajoute son nom dans `courses/index.json`, par exemple :
   `{ "cours": ["optim-cm1.json", "…", "reseaux-cm1.json"] }`
3. Remets les fichiers en ligne (GitHub Pages ou Netlify).

## Format d'un pack

```json
{
  "format": "octet-cours/1",
  "id": "reseaux-cm1",
  "matiere": "Réseaux",
  "titre": "CM1 · Le modèle TCP/IP",
  "court": "Réseaux · CM1",
  "couleur": "#00838f",
  "source": "reseaux-cm1.pdf",
  "unites": [
    {
      "id": "u1",
      "titre": "Les couches",
      "resume": "Une phrase de présentation.",
      "questions": [
        {"id": "q1", "type": "qcm", "q": "…", "choix": ["A", "B", "C", "D"], "rep": 0, "expl": "…"},
        {"id": "q2", "type": "multi", "q": "…", "choix": ["A", "B", "C", "D"], "rep": [0, 2], "expl": "…"},
        {"id": "q3", "type": "vf", "q": "Affirmation…", "rep": true, "expl": "…"},
        {"id": "q4", "type": "saisie", "q": "…", "rep": ["42", "quarante-deux"], "expl": "…"},
        {"id": "q5", "type": "trous", "q": "Le ___ relie deux ___.", "rep": ["câble", "machines"], "intrus": ["routeur", "port"], "expl": "…"},
        {"id": "q6", "type": "paires", "q": "Associe…", "paires": [["gauche 1", "droite 1"], ["gauche 2", "droite 2"], ["gauche 3", "droite 3"]], "expl": "…"},
        {"id": "q7", "type": "ordre", "q": "Remets dans l'ordre…", "items": ["étape 1", "étape 2", "étape 3"], "expl": "…"},
        {"id": "q8", "type": "carte", "q": "Question ouverte ?", "rep": "Réponse complète."}
      ]
    }
  ]
}
```

- `rep` d'un `qcm` : index de la bonne réponse (0 = la première). L'appli mélange les propositions.
- `saisie` : toutes les écritures acceptées. La comparaison ignore majuscules, accents et espaces ; ≤ et <= sont équivalents.
- `ordre` : les étapes dans le bon ordre, l'appli les mélange.
- Mise en forme : `` `code` ``, `**gras**`, ```` ``` ```` pour un bloc de code, `\n` pour un retour à la ligne.

## Le prompt à donner à Claude

```
Transforme le cours joint en pack de révision pour mon appli Octet (fiches façon Duolingo).
Réponds UNIQUEMENT par un JSON valide, sans texte autour, de la forme :
{"format":"octet-cours/1","id":"…","matiere":"…","titre":"CMx · …","court":"…","couleur":"#RRGGBB","source":"…","unites":[{"id":"u1","titre":"…","resume":"…","questions":[…]}]}

Champs du pack :
- id : identifiant unique en minuscules avec tirets (ex. reseaux-cm3)
- matiere : nom de la matière ; titre : « CMx · titre du cours » ; court : étiquette de 20 caractères max (ex. « Réseaux · CM3 »)
- couleur : une couleur foncée lisible avec du texte blanc ; source : nom du fichier PDF

Types de questions (chaque question a "id", "type", "q" et "expl") :
- qcm : "choix" (4 propositions) et "rep" = index de la bonne (0 = la première)
- multi : comme qcm, mais "rep" = liste des index corrects
- vf : "q" est une affirmation, "rep" = true ou false
- saisie : "rep" = liste des réponses acceptées (nombre, mot, formule courte), variantes d'écriture comprises
- trous : "q" contient ___ pour chaque trou, "rep" = mots attendus dans l'ordre, "intrus" = 2 ou 3 mots pièges
- paires : "paires" = 3 à 5 couples [gauche, droite] à associer
- ordre : "items" = 3 à 6 étapes dans le BON ordre (l'appli les mélange)
- carte : flashcard, "rep" = réponse complète (pas de "expl" nécessaire)

Règles :
- 3 à 6 unités qui suivent le plan du cours, 8 à 12 questions par unité ; ids "q1", "q2"… uniques dans tout le pack.
- Varie les types : environ 45 % qcm, 15 % vf, 15 % paires, 10 % saisie, le reste en ordre, trous, carte et multi.
- Chaque réponse doit être vérifiable dans le cours. Si le cours contient une coquille, corrige-la ou évite la question.
- "expl" : 1 ou 2 phrases qui expliquent pourquoi, comme un bon prof.
- Distracteurs plausibles ; jamais « toutes les réponses » ni « aucune ».
- Mise en forme possible : `code`, **gras**, ``` pour un bloc de code, \n pour un retour à la ligne. Maths en Unicode (x², ≤, Σ, xᵢ, 2ⁿ).
- N'utilise pas de guillemets droits dans les textes : écris « ».
```
