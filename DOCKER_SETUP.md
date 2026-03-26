# 🐳 Docker Setup - PFE Project

Configuration Docker complète pour le projet de fin d'études.

## 📋 Prérequis

- [Docker](https://www.docker.com/get-started) installé
- [Docker Compose](https://docs.docker.com/compose/install/) installé

## 🚀 Démarrage Rapide

### Option 1 : Utiliser le script automatique

```bash
# Linux/Mac
./start.sh

# Windows (PowerShell)
.\start.ps1
```

### Option 2 : Commandes Docker Compose

```bash
# Construire et démarrer tous les services
docker-compose up -d --build

# Voir les logs en temps réel
docker-compose logs -f
```

## 🎯 Services Disponibles

| Service | URL | Description |
|---------|-----|-------------|
| Frontend | http://localhost:3001 | Application Next.js |
| Backend API | http://localhost:3000 | API NestJS |
| PostgreSQL | localhost:5432 | Base de données |

## 📖 Commandes Principales

### Gestion des Services

```bash
# Démarrer tous les services
docker-compose up -d

# Arrêter tous les services
docker-compose down

# Redémarrer un service
docker-compose restart backend

# Reconstruire sans cache
docker-compose build --no-cache
```

### Logs et Surveillance

```bash
# Voir tous les logs
docker-compose logs -f

# Logs d'un service spécifique
docker-compose logs -f backend

# État des services
docker-compose ps
```

### Base de Données

```bash
# Accéder à PostgreSQL
docker-compose exec postgres psql -U postgres -d pfe_db

# Lancer les migrations
docker-compose exec backend npm run typeorm:run

# Créer une migration
docker-compose exec backend npm run typeorm:create -- -n MaMigration
```

### Accès aux Conteneurs

```bash
# Shell dans le backend
docker-compose exec backend sh

# Shell dans le frontend
docker-compose exec frontend sh
```

## 🔧 Fichiers de Configuration

### Structure

```
PfeProject/
├── docker-compose.yml          # Configuration principale
├── .env                        # Variables d'environnement
├── start.sh                    # Script de démarrage
├── stop.sh                     # Script d'arrêt
├── DOCKER_GUIDE.md            # Guide complet
├── backend/
│   ├── Dockerfile             # Docker backend
│   └── .dockerignore
└── frontend/
    ├── Dockerfile             # Docker frontend
    └── .dockerignore
```

### Variables d'Environnement (.env)

```env
GROQ_API_KEY=votre_clé_api_groq
```

Le fichier `.env` est automatiquement chargé par docker-compose.

## 💾 Persistance des Données

Les volumes Docker assurent la persistance :

- `postgres_data` : Base de données PostgreSQL
- `backend_uploads` : Fichiers uploadés (images, documents)

⚠️ **Attention** : Pour supprimer les volumes :
```bash
docker-compose down -v  # Efface toutes les données !
```

## 🛠️ Développement

### Mode Développement (sur votre machine)

Si vous préférez développer sans Docker :

**Backend :**
```bash
cd backend
npm install
npm run start:dev
```

**Frontend :**
```bash
cd frontend
npm install
npm run dev
```

### Mode Production (avec Docker)

```bash
docker-compose up -d --build
```

## 🔍 Dépannage

### Problèmes Courants

**Ports déjà utilisés :**
```bash
# Vérifier les ports
netstat -tulpn | grep 3000
netstat -tulpn | grep 3001
netstat -tulpn | grep 5432

# Changer les ports dans docker-compose.yml
```

**Erreur de base de données :**
```bash
# Vérifier que PostgreSQL est prêt
docker-compose logs postgres

# Redémarrer PostgreSQL
docker-compose restart postgres
```

**Build qui échoue :**
```bash
# Nettoyer et reconstruire
docker-compose down
docker system prune -a
docker-compose build --no-cache
docker-compose up -d
```

### Utiles Commandes de Nettoyage

```bash
# Supprimer conteneurs arrêtés
docker container prune

# Supprimer images non utilisées
docker image prune

# Tout nettoyer (attention !)
docker system prune -a --volumes
```

## 📊 Architecture

```
┌─────────────┐
│   Nginx     │ (optionnel - reverse proxy)
└──────┬──────┘
       │
   ┌───▼────┐      ┌────────────┐
   │ Port   │◄────►│ PostgreSQL │
   │ 3001   │      │  Port 5432 │
   └───┬────┘      └────────────┘
       │
   ┌───▼────┐
   │ Port   │
   │ 3000   │
   └────────┘
```

## 🎓 Ressources Utiles

- [Guide Docker Complet](DOCKER_GUIDE.md)
- [Commandes Détaillées](DOCKER_README.md)
- [Documentation Docker](https://docs.docker.com/)
- [Documentation Docker Compose](https://docs.docker.com/compose/)

## 🆘 Besoin d'Aide ?

1. Consultez les logs : `docker-compose logs -f`
2. Vérifiez l'état des services : `docker-compose ps`
3. Lisez le guide complet : [DOCKER_GUIDE.md](DOCKER_GUIDE.md)

## ✅ Checklist de Démarrage

- [ ] Docker installé (`docker --version`)
- [ ] Docker Compose installé (`docker-compose --version`)
- [ ] Fichier `.env` créé avec la clé GROQ_API_KEY
- [ ] Ports 3000, 3001, 5432 disponibles
- [ ] Lancer `./start.sh` ou `docker-compose up -d`
- [ ] Vérifier les logs : `docker-compose logs -f`
- [ ] Accéder au frontend : http://localhost:3001

---

**Profitez de votre environnement Dockerisé ! 🎉**
