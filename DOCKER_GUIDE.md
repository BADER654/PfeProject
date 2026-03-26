# 🐳 Configuration Docker - Projet PFE

Ce dossier contient toute la configuration nécessaire pour exécuter le projet avec Docker.

## 📦 Architecture Docker

Le projet utilise 3 conteneurs :

1. **PostgreSQL** (port 5432) - Base de données
2. **Backend NestJS** (port 3000) - API REST
3. **Frontend Next.js** (port 3001) - Interface utilisateur

## 🚀 Démarrage Rapide

### Option 1 : Script automatique (Recommandé)

```bash
./start.sh
```

### Option 2 : Commandes manuelles

```bash
# Construire et démarrer tous les services
docker-compose up -d --build

# Voir les logs
docker-compose logs -f
```

## 🔧 Commandes Utiles

### Gestion des services

```bash
# Démarrer tous les services
docker-compose up -d

# Arrêter tous les services
docker-compose down

# Redémarrer un service spécifique
docker-compose restart backend
docker-compose restart frontend

# Reconstruire un service
docker-compose build --no-cache backend
```

### Voir les logs

```bash
# Tous les logs
docker-compose logs -f

# Logs d'un service spécifique
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f postgres
```

### Accéder aux conteneurs

```bash
# Shell dans le backend
docker-compose exec backend sh

# Shell dans le frontend
docker-compose exec frontend sh

# CLI PostgreSQL
docker-compose exec postgres psql -U postgres -d pfe_db
```

### Base de données

```bash
# Lancer les migrations
docker-compose exec backend npm run typeorm:run

# Voir les migrations
docker-compose exec backend npm run typeorm:show

# Créer une nouvelle migration
docker-compose exec backend npm run typeorm:create -- -n NomDeLaMigration

# Générer une migration automatiquement
docker-compose exec backend npm run typeorm:generate -- -n NomDeLaMigration
```

## 🌐 Accès aux Services

Une fois Docker démarré :

- **Frontend** : http://localhost:3001
- **Backend API** : http://localhost:3000
- **PostgreSQL** : localhost:5432

## 📝 Variables d'Environnement

### Fichier `.env` (à la racine)

```env
GROQ_API_KEY=votre_clé_api_groq
```

### Backend (.env.example inclus)

```env
DATABASE_HOST=postgres
DATABASE_PORT=5432
DATABASE_USER=postgres
DATABASE_PASSWORD=postgres
DATABASE_NAME=pfe_db
PORT=3000
NODE_ENV=production
GROQ_API_KEY=votre_clé
```

### Frontend

Le frontend utilise `NEXT_PUBLIC_API_URL` qui est défini dans docker-compose.yml.

## 🗂️ Volumes Docker

Les données sont persistées dans des volumes Docker :

- `postgres_data` : Données de la base de données
- `backend_uploads` : Fichiers uploadés (images, etc.)

Pour supprimer les volumes (⚠️ **efface toutes les données**) :

```bash
docker-compose down -v
```

## 🔍 Dépannage

### Les ports sont déjà utilisés

Si vous avez des erreurs de port, modifiez `docker-compose.yml` :

```yaml
ports:
  - "3001:3001"  # Changez le premier chiffre
```

### Erreur de connexion à la base de données

Vérifiez que PostgreSQL est prêt :

```bash
docker-compose ps
docker-compose logs postgres
```

### Problème de build

Nettoyer et reconstruire :

```bash
docker-compose down
docker system prune -a
docker-compose build --no-cache
```

### Backend ne démarre pas

Vérifiez les logs :

```bash
docker-compose logs backend
```

Accédez au shell du backend pour déboguer :

```bash
docker-compose exec backend sh
npm run typeorm:show  # Vérifier les migrations
```

## 🎯 Développement en mode watch

Pour développer avec rechargement automatique, utilisez les commandes npm directement sur votre machine (sans Docker) ou montez vos fichiers en volume dans `docker-compose.yml`.

## 📊 Santé des services

Vérifier l'état :

```bash
docker-compose ps
```

PostgreSQL a un healthcheck configuré (vérifié toutes les 10 secondes).

## 🧹 Nettoyage

```bash
# Arrêter et supprimer conteneurs + réseaux
docker-compose down

# Supprimer aussi les volumes (⚠️ données effacées)
docker-compose down -v

# Nettoyer tout Docker
docker system prune -a --volumes
```

## 🔄 Mise à jour

Après des modifications de code :

```bash
# Reconstruction complète
docker-compose build --no-cache
docker-compose up -d

# Ou simplement redémarrer
docker-compose restart
```

## 💡 Astuces

1. **Toujours attendre 10-15 secondes** après le démarrage pour que tous les services soient prêts
2. **Vérifier les logs** en cas de problème : `docker-compose logs -f`
3. **Utiliser `-d`** pour détacher le terminal : `docker-compose up -d`
4. **Dashboard** : Utilisez `docker-compose ps` pour voir l'état des services

## 🆘 Support

En cas de problème :

1. Vérifiez que Docker est installé : `docker --version`
2. Vérifiez que docker-compose est installé : `docker-compose --version`
3. Consultez les logs : `docker-compose logs -f`
4. Redémarrez proprement : `docker-compose down && docker-compose up -d --build`
