# Lorcana Tracker

Application web personnelle auto-hébergée pour suivre ses performances compétitives sur Disney Lorcana.

## Stack
- Backend: FastAPI + SQLAlchemy
- Frontend: React + Vite + TailwindCSS
- Base: PostgreSQL
- Déploiement: Docker Compose

## Lancer le projet
```bash
docker compose up -d --build
```

## Accès
- Frontend: http://localhost:3010
- Backend API: http://localhost:8010/docs

## Fonctionnalités incluses
- Dashboard joueur
- Gestion des decks
- Historique Dreamborn
- Gestion des tournois
- Ajout rapide de rounds
- Stats OTP / OTD / BO1 / BO3
- Heatmap simple par archétype
- Export CSV
- Manifest + service worker pour installation PWA
