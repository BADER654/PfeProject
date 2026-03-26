# 🎯 Démarrage Rapide - Projet PFE avec Docker

## ⚡ En 30 Secondes

### 1️⃣ Installer Docker (si pas déjà fait)

```bash
# Vérifier que Docker est installé
docker --version
docker-compose --version
```

### 2️⃣ Configurer les variables d'environnement

```bash
# Le fichier .env est déjà créé avec la clé GROQ par défaut
# Pour modifier : nano .env ou vim .env
```

### 3️⃣ Lancer le projet

**Option A - Avec le script (Recommandé) :**
```bash
./start.sh
```

**Option B - Avec Make :**
```bash
make setup
```

**Option C - Manuel :**
```bash
docker-compose up -d --build
```

### 4️⃣ Accéder à l'application

- 🌐 **Frontend** : http://localhost:3001
- 🔌 **Backend API** : http://localhost:3000
- 🗄️ **Database** : localhost:5432

---

## 📚 Commandes Utiles (Cheat Sheet)

### Quotidien

```bash
# Démarrer
docker-compose up -d
# ou
make up

# Voir les logs
docker-compose logs -f
# ou
make logs

# Arrêter
docker-compose down
# ou
make down
```

### Base de données

```bash
# Lancer les migrations
docker-compose exec backend npm run typeorm:run

# Accéder à PostgreSQL
docker-compose exec postgres psql -U postgres -d pfe_db
```

### Dépannage

```bash
# Redémarrer un service
docker-compose restart backend

# Reconstruire sans cache
docker-compose build --no-cache

# Tout nettoyer (⚠️ efface les données)
docker-compose down -v
```

---

## 🛠️ Outils Disponibles

### Scripts Shell

| Script | Description |
|--------|-------------|
| `./start.sh` | Démarre tous les services automatiquement |
| `./stop.sh` | Arrête proprement les services |

### Makefile

```bash
make help          # Afficher toutes les commandes
make build         # Builder les containers
make up            # Démarrer (detached)
make start         # Démarrer (avec logs)
make down          # Arrêter
make logs          # Voir les logs
make ps            # État des services
make db-migrate    # Migrations
make db-access     # CLI PostgreSQL
make shell-backend # Shell dans backend
make shell-frontend# Shell dans frontend
```

---

## 📖 Documentation Complète

- **[DOCKER_SETUP.md](DOCKER_SETUP.md)** - Configuration et architecture
- **[DOCKER_GUIDE.md](DOCKER_GUIDE.md)** - Guide détaillé et troubleshooting
- **[DOCKER_README.md](DOCKER_README.md)** - Liste complète des commandes

---

## ❓ Problèmes Fréquents

### Port déjà utilisé

```bash
# Changer les ports dans docker-compose.yml
ports:
  - "3001:3001"  # Modifier le premier chiffre
```

### Erreur de base de données

```bash
# Attendre 10-15 secondes que PostgreSQL démarre
docker-compose logs postgres  # Vérifier les logs
```

### Build échoue

```bash
# Nettoyer et reconstruire
docker-compose down
docker system prune -a
docker-compose build --no-cache
docker-compose up -d
```

---

## ✅ Checklist

- [ ] Docker installé
- [ ] Fichier `.env` présent
- [ ] Ports 3000, 3001, 5432 libres
- [ ] `./start.sh` exécuté
- [ ] Logs vérifiés (`docker-compose logs -f`)
- [ ] Frontend accessible sur http://localhost:3001

---

## 🎉 C'est tout !

Votre environnement Docker est prêt. Bon développement ! 🚀

Pour plus de détails, consultez la documentation complète dans les fichiers `DOCKER_*.md`.
