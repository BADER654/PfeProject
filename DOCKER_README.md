# Docker Commands for PFE Project

## Quick Start

### Build and start all services
```bash
docker-compose up -d --build
```

### View logs
```bash
docker-compose logs -f
```

### Stop all services
```bash
docker-compose down
```

## Individual Services

### Start only database
```bash
docker-compose up -d postgres
```

### Start backend only
```bash
docker-compose up -d backend
```

### Start frontend only
```bash
docker-compose up -d frontend
```

## Database Management

### Run migrations
```bash
docker-compose exec backend npm run typeorm:run
```

### Show migrations
```bash
docker-compose exec backend npm run typeorm:show
```

### Access database CLI
```bash
docker-compose exec postgres psql -U postgres -d pfe_db
```

## Development

### Rebuild containers
```bash
docker-compose build
```

### View running containers
```bash
docker-compose ps
```

### Access backend shell
```bash
docker-compose exec backend sh
```

### Access frontend shell
```bash
docker-compose exec frontend sh
```

## Cleanup

### Stop and remove all containers, networks
```bash
docker-compose down
```

### Stop and remove all containers, networks, and volumes (⚠️ deletes data)
```bash
docker-compose down -v
```

## Environment Variables

Make sure to create a `.env` file in the root directory with:
```
GROQ_API_KEY=your_actual_api_key_here
```

## Ports

- **Frontend**: http://localhost:3001
- **Backend API**: http://localhost:3000
- **PostgreSQL**: localhost:5432

## Troubleshooting

### Port already in use
If ports 3000, 3001, or 5432 are already in use, modify the `docker-compose.yml` ports section.

### Database connection issues
```bash
# Check if postgres is healthy
docker-compose ps

# View postgres logs
docker-compose logs postgres
```

### Build errors
```bash
# Clear cache and rebuild
docker-compose build --no-cache
```
