#!/bin/bash

# Script d'arrêt propre pour le projet PFE avec Docker

echo "🛑 Arrêt du projet PFE..."

# Vérifier si docker-compose est installé
if ! command -v docker-compose &> /dev/null; then
    echo "❌ docker-compose n'est pas installé."
    exit 1
fi

# Demander à l'utilisateur s'il veut supprimer les volumes
read -p "Voulez-vous supprimer les volumes de données ? (y/N) " -n 1 -r
echo

if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "⚠️  Suppression des conteneurs, réseaux et volumes..."
    docker-compose down -v
    echo "✅ Tous les conteneurs, réseaux et volumes ont été supprimés."
else
    echo "🛑 Arrêt des conteneurs et réseaux..."
    docker-compose down
    echo "✅ Conteneurs et réseaux arrêtés. Les données sont conservées."
fi

echo ""
echo "💡 Pour redémarrer : ./start.sh ou docker-compose up -d"
echo ""
