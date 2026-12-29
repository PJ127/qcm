# QCM

Questionnaire de `qcm.pourquoi-vacciner.fr`.

- `frontend/` : le site (React, Vite). Les questions sont des fichiers dans
  `frontend/content/questions/`.
- `backend/` : une petite API (FastAPI) qui envoie les messages du formulaire de
  contact. Le quiz fonctionne sans elle.

## Lancer en local

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
```

Pour le formulaire de contact, dans un autre terminal :

```bash
cd backend
python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env    # puis remplir SMTP_PASSWORD
uvicorn main:app --reload
```

## Tests

```bash
cd frontend && npm test && npm run lint
cd backend && python -m pytest
```

## Modifier une question

Avec `npm run dev`, le bouton « Modifier », en haut de la page, permet de corriger
les textes sur place. Chaque changement est enregistré dans les fichiers de la
question et remet `"reviewed": false`. « Avant la réponse » et « Après la
réponse » montrent la page du lecteur. Le site publié ne contient pas cet éditeur. Le
titre court, les images et le nombre de choix se changent dans les fichiers.

### Faire vérifier un texte par Claude

« Faire vérifier » envoie un texte, avec une question facultative, à une session Claude
Code ouverte sur le même ordinateur. La réponse s'affiche sous le texte. La demande
attend si aucune session n'est à l'écoute : il suffit d'en ouvrir une et de lui dire
« écoute les demandes de vérification du quiz ».

Pour la session, depuis `frontend/` :

- `node scripts/reviews.js listen` tourne en continu et affiche chaque demande sur une
  ligne, en JSON : `target` dit quel texte est visé, `html` le contient, `comment` est la
  question, `previous` l'échange précédent ;
- `node scripts/reviews.js answer <id>` lit la réponse sur l'entrée standard :
  `{ "verdict", "message", "sources": [{ "label", "href" }], "proposal" }`. Les verdicts
  possibles sont dans `reviews.js`. `sources` ne cite que des documents ouverts pour
  cette vérification. `proposal` est facultatif : du HTML comme dans les fichiers, ou la
  liste des choix ;
- `node scripts/reviews.js add` ajoute une remarque sans demande :
  `{ "question", "target", "anchor", "answer" }`, où `anchor` est le début du paragraphe
  visé, si `target` vaut `block`.

La réponse suit la règle de relecture ci-dessous. Les échanges restent dans
`frontend/.reviews/`, hors du dépôt.

### Les fichiers d'une question

Chaque dossier de `frontend/content/questions/` contient :

- `question.json` : titre, énoncé, images, choix (un seul `"correct": true`) ;
- `essential.html` : l'essentiel, en trois ou quatre phrases. Tant qu'il manque,
  `npm run dev` affiche « Texte à écrire » et la question ne peut pas être publiée ;
- `explanation.html` : l'explication en détails. Chaque `<h4>` ouvre une section
  repliable, les liens deviennent des sources numérotées, et un dernier paragraphe
  « Pour aller plus loin » reste hors des sections ;
- `takeaway.html` : le message à retenir.

Les images sont dans `frontend/public/`, de préférence en WebP (sans perte pour les
graphiques). Leur source et leur description, `"alt"`, lue aux personnes qui ne voient
pas l'image, sont dans `frontend/content/images.json`. `"cleared": true` veut dire que
l'on a le droit de reproduire l'image ; sinon, `"todo"` dit ce qu'il reste à faire.
`npm run build` échoue si une question relue montre une image sans ce droit.

## Règle de relecture

Elle vaut pour l'énoncé, les choix, l'explication et le message à retenir.

1. **Preuves.** S'appuyer d'abord sur les revues systématiques et les grandes
   études, les plus récentes possible. Une étude isolée est signalée comme telle.
   La bonne réponse est celle que soutient l'ensemble des études.
2. **Association et cause.** « A est associé à B » ne veut pas dire « A cause B ».
   Dire ce que l'étude permet de conclure, et les autres explications possibles.
3. **Chiffres.** Donner les bénéfices et les risques sur la même échelle, par
   exemple pour 100 000 personnes, avec la population, la période et la marge
   d'incertitude. Un pourcentage de baisse ou de hausse ne va jamais seul.
4. **Faits et opinion.** Le questionnaire expose des faits, et dit ce qui reste
   incertain ou discuté. Le message à retenir peut donner l'avis de l'auteur, s'il
   est présenté comme tel et s'appuie sur des faits vérifiés.
5. **Ton.** Ne prêter d'intention à personne. Limiter l'ironie ou le jugement ou l'orientation manifeste d'une question.
6. **Sources.** Ouvrir chaque document, vérifier qu'il dit bien ce que le texte lui
   fait dire, et citer sans couper ce qui nuance. Mettre l'adresse réelle du
   document, jamais une redirection de moteur de recherche.
7. **Images.** N'utiliser que des images que l'on a le droit de reproduire, avec
   leur source. Un graphique suit les mêmes règles que le texte : période
   complète, axes lisibles.

## Relecture avant publication

Une question est relue quand elle suit la règle ci-dessus et que chacune de ses
sources a été vérifiée. On la marque alors `"reviewed": true`.

`npm run dev` montre toutes les questions. `npm run build`, qui prépare la version
à mettre en ligne, ne garde que les questions relues, et échoue s'il n'y en a
aucune.

Avant la mise en ligne, un professionnel de santé relit l'ensemble des questions.
Toute modification de fond ultérieure lui est soumise aussi.
