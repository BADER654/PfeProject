.PHONY: help build up down restart logs clean db-migrate db-seed shell-backend shell-frontend db-access

# Default target
help:
	@echo "🐳 PFE Project - Docker Commands"
	@echo ""
	@echo "Usage: make [command]"
	@echo ""
	@echo "Commands:"
	@echo "  build          Build all Docker containers"
	@echo "  up             Start all services (detached mode)"
	@echo "  start          Start all services (with logs)"
	@echo "  down           Stop all services"
	@echo "  restart        Restart all services"
	@echo "  logs           View all logs"
	@echo "  logs-backend   View backend logs"
	@echo "  logs-frontend  View frontend logs"
	@echo "  logs-db        View database logs"
	@echo "  ps             Show running containers"
	@echo "  clean          Remove containers and networks"
	@echo "  clean-all      Remove everything including volumes ⚠️"
	@echo ""
	@echo "  db-migrate     Run database migrations"
	@echo "  db-seed        Seed database with initial data"
	@echo "  db-access      Access PostgreSQL CLI"
	@echo "  db-status      Show database status"
	@echo ""
	@echo "  shell-backend  Open shell in backend container"
	@echo "  shell-frontend Open shell in frontend container"
	@echo ""
	@echo "  dev-backend    Start backend in development mode"
	@echo "  dev-frontend   Start frontend in development mode"
	@echo ""

# Build commands
build:
	docker-compose build

build-no-cache:
	docker-compose build --no-cache

# Start/Stop commands
up:
	docker-compose up -d

start:
	docker-compose up

down:
	docker-compose down

restart:
	docker-compose restart

# Logs commands
logs:
	docker-compose logs -f

logs-backend:
	docker-compose logs -f backend

logs-frontend:
	docker-compose logs -f frontend

logs-db:
	docker-compose logs -f postgres

# Status
ps:
	docker-compose ps

# Clean commands
clean:
	docker-compose down

clean-all:
	@echo "⚠️  WARNING: This will delete all volumes and data!"
	@read -p "Are you sure? (y/N): " confirm && [ "$$confirm" = "y" ] || exit 1
	docker-compose down -v

prune:
	docker system prune -a --volumes

# Database commands
db-migrate:
	docker-compose exec backend npm run typeorm:run

db-seed:
	docker-compose exec backend npm run seed

db-access:
	docker-compose exec postgres psql -U postgres -d pfe_db

db-status:
	docker-compose exec backend npm run typeorm:show

db-create-migration:
	@read -p "Migration name: " name; \
	docker-compose exec backend npm run typeorm:create -- -n $$name

db-generate-migration:
	@read -p "Migration name: " name; \
	docker-compose exec backend npm run typeorm:generate -- -n $$name

# Shell access
shell-backend:
	docker-compose exec backend sh

shell-frontend:
	docker-compose exec frontend sh

# Development mode (without Docker)
dev-backend:
	cd backend && npm run start:dev

dev-frontend:
	cd frontend && npm run dev

# Individual services
backend-only:
	docker-compose up -d backend

frontend-only:
	docker-compose up -d frontend

db-only:
	docker-compose up -d postgres

# Health check
health:
	@echo "Checking service health..."
	@echo "Backend: http://localhost:3000"
	@curl -s -o /dev/null -w "%{http_code}" http://localhost:3000 || echo "❌ Backend not responding"
	@echo ""
	@echo "Frontend: http://localhost:3001"
	@curl -s -o /dev/null -w "%{http_code}" http://localhost:3001 || echo "❌ Frontend not responding"
	@echo ""

# Quick setup for first time
setup: build up
	@echo "✅ Setup complete!"
	@echo "📍 Frontend: http://localhost:3001"
	@echo "📍 Backend: http://localhost:3000"
	@echo "📍 Database: localhost:5432"
	@echo ""
	@echo "Run 'make logs' to view logs"
