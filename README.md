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

Chaque dossier de `frontend/content/questions/` contient :

- `question.json` : titre, énoncé, images, choix (un seul `"correct": true`) ;
- `explanation.html` : l'explication, dont les liens deviennent des sources numérotées ;
- `takeaway.html` : le message à retenir.

Les images sont dans `frontend/public/`.

## Relecture avant publication

`npm run dev` montre toutes les questions. `npm run build`, qui prépare la version
à mettre en ligne, ne garde que celles marquées `"reviewed": true`, et échoue s'il
n'y en a aucune. Ne marquer une question relue qu'après avoir vérifié sa réponse,
son explication et chacune de ses sources.
