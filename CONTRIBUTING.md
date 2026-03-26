# Contributing to PFE Project

First off, thank you for considering contributing to PFE Project! It's people like you that make PFE Project such a great tool.

## Code of Conduct

This project adheres to the Contributor Covenant [code of conduct](https://www.contributor-covenant.org/version/2/0/code_of_conduct/). By participating, you are expected to uphold this code. Please report unacceptable behavior to the project maintainers.

## How Can I Contribute?

### Reporting Bugs

Before creating bug reports, please check the existing issues as you might find out that you don't need to create one. When you are creating a bug report, please include as many details as possible:

* **Use a clear and descriptive title**
* **Describe the exact steps to reproduce the problem**
* **Provide specific examples to demonstrate the steps**
* **Describe the behavior you observed and what behavior you expected**
* **Include screenshots if possible**
* **Include environment details** (OS, browser, Node.js version, etc.)

### Suggesting Enhancements

Enhancement suggestions are tracked as GitHub issues. When creating an enhancement suggestion, please include:

* **Use a clear and descriptive title**
* **Provide a detailed description of the suggested enhancement**
* **Explain why this enhancement would be useful**
* **List some examples of how this enhancement would be used**

### Pull Requests

* Fill in the required template
* Follow the TypeScript style guide
* Include comments in your code where necessary
* Update documentation as needed
* Test your changes thoroughly

## Development Setup

### Prerequisites

- Node.js 20+
- npm or yarn
- PostgreSQL (or use Docker)
- Git

### Setting Up Development Environment

1. Fork and clone the repository
2. Install dependencies:
   ```bash
   # Backend
   cd backend
   npm install
   
   # Frontend
   cd frontend
   npm install
   ```

3. Set up environment variables:
   ```bash
   # Backend
   cp .env.example .env
   # Edit .env with your database credentials
   
   # Frontend
   echo "NEXT_PUBLIC_API_URL=http://localhost:3000/api" > .env.local
   ```

4. Run database migrations:
   ```bash
   cd backend
   npm run typeorm:run
   ```

5. Start development servers:
   ```bash
   # Backend (in one terminal)
   cd backend
   npm run start:dev
   
   # Frontend (in another terminal)
   cd frontend
   npm run dev
   ```

## Coding Standards

### TypeScript

* Use TypeScript for all code
* Follow the existing code style
* Use meaningful variable names
* Add type annotations
* Keep functions small and focused

### Code Organization

* Group related files in modules
* Use index.ts for clean exports
* Separate concerns (controllers, services, entities)
* Follow single responsibility principle

### Naming Conventions

* **Files**: kebab-case (e.g., `article.service.ts`)
* **Classes**: PascalCase (e.g., `ArticleService`)
* **Functions/Variables**: camelCase (e.g., `getArticles`)
* **Constants**: UPPER_SNAKE_CASE (e.g., `API_URL`)
* **Database**: snake_case (e.g., `user_id`)

### Comments and Documentation

* Use JSDoc comments for public APIs
* Explain WHY, not WHAT (code shows what it does)
* Keep comments up-to-date
* Document complex business logic

## Testing

### Running Tests

```bash
# Backend unit tests
cd backend
npm run test

# Backend e2e tests
npm run test:e2e

# Frontend tests
cd frontend
npm run test
```

### Writing Tests

* Write tests for new features
* Maintain good code coverage
* Use descriptive test names
* Test edge cases
* Mock external dependencies

## Commit Messages

Follow the [Conventional Commits](https://www.conventionalcommits.org/) specification:

```
feat: Add new search feature
fix: Resolve database connection issue
docs: Update README installation section
style: Format code according to style guide
refactor: Refactor authentication module
test: Add tests for user service
chore: Update dependencies
```

### Types

* `feat`: A new feature
* `fix`: A bug fix
* `docs`: Documentation changes
* `style`: Code style changes (formatting)
* `refactor`: Code refactoring
* `test`: Adding tests
* `chore`: Maintenance tasks

## Pull Request Process

1. Update the README.md or documentation with details of changes if appropriate
2. Update the CHANGELOG.md with details of changes
3. The PR should work for both development and production builds
4. PRs must pass all automated tests
5. Get approval from at least one maintainer
6. Squash commits before merging (if appropriate)

## Code Review Process

Once you submit a PR, maintainers will review your code and may suggest changes. Be responsive to feedback and address requested changes promptly.

## Deployment

### Docker Deployment

The project uses Docker for easy deployment:

```bash
# Build and deploy
docker-compose up -d --build

# View logs
docker-compose logs -f

# Stop
docker-compose down
```

### Production Considerations

* Set `NODE_ENV=production`
* Use secure database credentials
* Configure proper CORS settings
* Enable HTTPS
* Set up proper logging
* Monitor performance

## Questions?

Feel free to open an issue with the "question" label if you have any questions about contributing or working on this project.

## Thank You!

Your contributions to open source, large or small, make projects like this possible. Thank you for taking the time to contribute.
