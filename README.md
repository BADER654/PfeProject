# 🎓 PFE Project - Article Management Platform

A full-stack web application for article management with AI-powered features, built with Next.js and NestJS.

![Status](https://img.shields.io/badge/status-active-success)
![License](https://img.shields.io/badge/license-MIT-blue)
![Docker](https://img.shields.io/badge/docker-ready-blue)

## 🚀 Features

### Core Functionality
- 📝 **Article Management** - Create, edit, publish, and version articles
- 🔍 **AI-Powered Search** - Semantic search using RAG (Retrieval-Augmented Generation)
- 🏷️ **Category & Tag System** - Organize content efficiently
- 💬 **Comments System** - User engagement with articles
- 👤 **User Authentication** - Secure JWT-based authentication
- 📧 **Email Notifications** - Real-time updates via email
- 📊 **Analytics Dashboard** - Track views, likes, and engagement
- 🎯 **Recommendations** - AI-driven article recommendations
- 💬 **Chat System** - Real-time chat functionality
- 🔒 **Content Moderation** - Automated content filtering

### Technical Highlights
- ⚡ **Modern Stack** - Next.js 16 + NestJS
- 🐳 **Docker Ready** - Full containerization with PostgreSQL
- 🔄 **Real-time Updates** - WebSocket support
- 🌐 **i18n Support** - Multi-language ready
- 📱 **Responsive Design** - Mobile-friendly UI
- 🎨 **Tailwind CSS** - Modern, customizable styling

## 🛠️ Tech Stack

### Frontend
- **Framework**: Next.js 16 (React 19)
- **Styling**: Tailwind CSS 4
- **State Management**: React Context API
- **HTTP Client**: Axios
- **Real-time**: Socket.IO Client
- **Internationalization**: next-i18next
- **Charts**: ApexCharts
- **Calendar**: FullCalendar

### Backend
- **Framework**: NestJS 11
- **Database**: PostgreSQL 15
- **ORM**: TypeORM
- **Authentication**: JWT
- **Validation**: class-validator
- **Email**: @nestjs-modules/mailer
- **AI Integration**: LangChain, Groq SDK

### DevOps
- **Containerization**: Docker & Docker Compose
- **Database**: PostgreSQL with migrations
- **File Storage**: Local uploads with public access

## 📦 Quick Start

### Prerequisites
- Node.js 20+
- npm or yarn
- Docker & Docker Compose (recommended)

### Option 1: Docker (Recommended)

```bash
# Clone the repository
git clone <your-repo-url>
cd PfeProject

# Start all services (PostgreSQL, Backend, Frontend)
./start.sh

# Or manually
docker-compose up -d --build
```

Access the application:
- **Frontend**: http://localhost:3001
- **Backend API**: http://localhost:3000
- **Database**: localhost:5432

### Option 2: Manual Setup

#### Backend Setup
```bash
cd backend
npm install

# Create .env file from .env.example
cp .env.example .env

# Update database credentials in .env if needed

# Run migrations
npm run typeorm:run

# Start development server
npm run start:dev
```

#### Frontend Setup
```bash
cd frontend
npm install

# Create .env.local
echo "NEXT_PUBLIC_API_URL=http://localhost:3000/api" > .env.local

# Start development server
npm run dev
```

## 📁 Project Structure

```
PfeProject/
├── backend/                 # NestJS API server
│   ├── src/
│   │   ├── article/        # Article module
│   │   ├── auth/           # Authentication
│   │   ├── category/       # Category management
│   │   ├── tag/            # Tag system
│   │   ├── comment/        # Comments
│   │   ├── chat/           # Chat functionality
│   │   ├── mail/           # Email service
│   │   ├── media/          # File uploads
│   │   ├── notification/   # Notifications
│   │   ├── rag/            # AI search
│   │   ├── recommendation/ # Recommendations
│   │   ├── search/         # Search engine
│   │   ├── stats/          # Analytics
│   │   └── users/          # User management
│   ├── Dockerfile
│   └── .env.example
│
├── frontend/               # Next.js application
│   ├── src/
│   │   ├── app/           # App router pages
│   │   ├── components/    # Reusable components
│   │   ├── context/       # React context
│   │   ├── hooks/         # Custom hooks
│   │   ├── layout/        # Layout components
│   │   └── locales/       # i18n translations
│   ├── services/          # API services
│   ├── public/            # Static assets
│   └── Dockerfile
│
├── docker-compose.yml      # Docker orchestration
├── Makefile               # Development commands
├── QUICKSTART.md          # Quick setup guide
└── DOCKER_GUIDE.md        # Docker documentation
```

## 🔧 Available Commands

### Using Make (Recommended)
```bash
make help          # Show all commands
make build         # Build containers
make up            # Start services
make down          # Stop services
make logs          # View logs
make db-migrate    # Run migrations
make shell-backend # Access backend shell
```

### Using Scripts
```bash
./start.sh         # Start all services
./stop.sh          # Stop all services
```

### Direct Docker Compose
```bash
docker-compose up -d --build
docker-compose down
docker-compose logs -f
```

## 🗄️ Database

### Migrations
```bash
# Run migrations
docker-compose exec backend npm run typeorm:run

# Create new migration
docker-compose exec backend npm run typeorm:create -- -n MigrationName

# Generate migration from entities
docker-compose exec backend npm run typeorm:generate -- -n MigrationName
```

### Seed Data
The application automatically seeds categories and tags on first startup.

## 🔐 Security

### Environment Variables
Create a `.env` file in the root directory:

```env
GROQ_API_KEY=your_api_key_here
```

Backend environment variables are configured in `backend/.env` (not committed to Git).

### Sensitive Data
- ✅ `.env` files are gitignored
- ✅ Uploads directory is protected
- ✅ Database credentials are environment-specific

## 📊 API Documentation

The backend exposes RESTful endpoints at `http://localhost:3000`:

- `/api/users` - User management
- `/api/articles` - Article CRUD
- `/api/categories` - Categories
- `/api/tags` - Tags
- `/api/comments` - Comments
- `/api/chat` - Chat endpoints
- `/api/search` - Search API
- And more...

## 🧪 Testing

```bash
# Backend tests
cd backend
npm run test
npm run test:e2e

# Frontend tests
cd frontend
npm run test
```

## 📈 Performance

- **Multi-stage Docker builds** for optimized image sizes
- **Production builds** with tree-shaking
- **Database connection pooling**
- **Static asset optimization**

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👥 Authors

- Your Name - Initial work

## 🙏 Acknowledgments

- NestJS team for the amazing framework
- Next.js team for the incredible React framework
- LangChain for AI capabilities
- All open-source contributors

## 📞 Support

For issues and questions:
- Create an issue on GitHub
- Check existing documentation
- Contact the maintainers

## 🗺️ Roadmap

- [ ] Enhanced AI recommendations
- [ ] Mobile application
- [ ] Advanced analytics dashboard
- [ ] Social media integration
- [ ] Export functionality (PDF, EPUB)
- [ ] Real-time collaboration features

---

**Built with ❤️ using Next.js and NestJS**
