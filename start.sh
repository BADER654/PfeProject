#!/bin/bash

# Script de démarrage rapide pour le projet PFE avec Docker

echo "🚀 Démarrage du projet PFE avec Docker..."

# Vérifier si Docker est installé
if ! command -v docker &> /dev/null; then
    echo "❌ Docker n'est pas installé. Veuillez installer Docker d'abord."
    exit 1
fi

# Vérifier si docker-compose est installé
if ! command -v docker-compose &> /dev/null; then
    echo "❌ docker-compose n'est pas installé. Veuillez installer docker-compose d'abord."
    exit 1
fi

# Vérifier si le fichier .env existe
if [ ! -f .env ]; then
    echo "⚠️  Fichier .env non trouvé. Création d'un fichier .env par défaut..."
    cp backend/.env.example .env
    echo "✅ Fichier .env créé. Veuillez le modifier avec vos clés API."
fi

# Arrêter les anciens conteneurs s'ils existent
echo "🛑 Arrêt des anciens conteneurs..."
docker-compose down -q 2>/dev/null || true

# Construire et démarrer les services
echo "🔨 Construction des images Docker..."
docker-compose build

echo "🚀 Démarrage des services..."
docker-compose up -d

# Attendre que les services soient prêts
echo "⏳ Attente que les services démarrent..."
sleep 10

# Afficher l'état des services
echo "📊 État des services:"
docker-compose ps

echo ""
echo "✅ Projet démarré avec succès !"
echo ""
echo "📍 Accès aux services :"
echo "   - Frontend: http://localhost:3001"
echo "   - Backend API: http://localhost:3000"
echo "   - PostgreSQL: localhost:5432"
echo ""
echo "📝 Commandes utiles :"
echo "   - Voir les logs: docker-compose logs -f"
echo "   - Arrêter: docker-compose down"
echo "   - Redémarrer: docker-compose restart"
echo ""
