# Fastify Monorepo + PostgreSQL Boilerplate

A production-ready monorepo boilerplate for building high-performance REST APIs with Fastify, PostgreSQL, and TypeScript.

## Prerequisites

Make sure you have the following installed:

- **Node.js** v24 LTS or higher
- **pnpm** v10.2 LTS or higher
- **Docker** & **Docker Compose**

## Tech Stack

### Core
- **[Fastify 5.8](https://fastify.dev/)** - Fast and low overhead web framework
- **[TypeScript 6.0](https://www.typescriptlang.org/)** - Type-safe JavaScript
- **[PostgreSQL 15](https://www.postgresql.org/)** - Relational database
- **[Knex.js 3.2](https://knexjs.org/)** - SQL query builder & migrations

### Development Tools
- **[Biome 2.4](https://biomejs.dev/)** - Fast linter & formatter (replaces ESLint + Prettier)
- **[Vitest 4.1](https://vitest.dev/)** - Fast unit testing framework
- **[tsx 4.22](https://github.com/privatenumber/tsx)** - TypeScript execution for development
- **[esbuild 0.28](https://esbuild.github.io/)** - Fast bundler for production builds

### Code Quality
- **[Husky 9.1](https://typicode.github.io/husky/)** - Git hooks
- **[lint-staged 17.0](https://github.com/lint-staged/lint-staged)** - Run linters on staged files
- **[Commitizen 4.3](https://github.com/commitizen/cz-cli)** - Conventional commits
- **[commitlint 21.0](https://commitlint.js.org/)** - Validate commit messages
- **[standard-version 9.5](https://github.com/conventional-changelog/standard-version)** - Automated versioning & changelog

### API & Validation
- **[@fastify/swagger](https://github.com/fastify/fastify-swagger)** - OpenAPI documentation
- **[@fastify/swagger-ui](https://github.com/fastify/fastify-swagger-ui)** - Interactive API docs
- **[Ajv 8](https://ajv.js.org/)** - JSON schema validation

## Getting Started

### 1. Install Dependencies

```bash
pnpm install
pnpm prepare  # Sets up git hooks
```

### 2. Start Development Environment

```bash
# Build Docker images (recommended for first-time setup)
docker-compose build

# Start all services (PostgreSQL, pgAdmin, server)
docker-compose up -d

# View logs
docker-compose logs -f server
```

### 3. Verify Installation

Make a GET request to `http://localhost:8000/v1/health` - you should receive:
```json
{"status": "ok"}
```

View API documentation at: `http://localhost:8000/documentation`

## Available Commands

### Development

```bash
# Start development server
docker-compose up

# Run linting and formatting
pnpm lint

# Run type checking
pnpm ci

# Run unit tests
docker-compose run server pnpm test:unit
```

### Database Management

```bash
# Create a new migration
docker-compose run server pnpm knex migrate:make <migration_name>

# Run migrations
docker-compose run server pnpm knex migrate:latest

# Rollback last migration
docker-compose run server pnpm knex migrate:rollback

# Run seeds
docker-compose run server pnpm knex seed:run
```

### Git Workflow

```bash
# Commit with conventional commits (recommended)
pnpm commit

# Create a new patch release (0.0.x)
pnpm release:patch

# Create a new minor release (0.x.0)
pnpm release:minor

# Create a new major release (x.0.0)
pnpm release:major
```

**Tip:** Run `pnpm lint` before committing to catch issues early!

## Project Structure

```
.
├── apps/
│   ├── server/           # Main API server
│   │   ├── src/
│   │   │   ├── features/ # Feature modules (users, etc.)
│   │   │   ├── plugins/  # Fastify plugins
│   │   │   ├── routes/   # API routes (auto-loaded)
│   │   │   └── services/ # Shared services
│   │   ├── migrations/   # Database migrations
│   │   ├── seeds/        # Database seeds
│   │   └── tests/        # Test setup
│   └── worker/           # Background worker (if needed)
├── scripts/              # Build & utility scripts
└── docker-compose.yml    # Docker services configuration
```

## Services

### PostgreSQL Database
- **Development DB:** `localhost:5432`
  - Database: `test`
  - Username: `admin`
  - Password: `password`

- **Test DB:** `localhost:5433`
  - Database: `test_database`
  - Username: `admin`
  - Password: `password`

### pgAdmin
- **URL:** `http://localhost:5050`
- **Email:** `admin@admin.com`
- **Password:** `root`

## Deployment

### 1. Build for Production

```bash
cd apps/server
pnpm build
```

This creates an optimized bundle at `apps/server/build/index.js`.

### 2. Run Migrations

```bash
cd apps/server
pnpm knex migrate:latest --env production
```

### 3. Start Server

```bash
cd apps/server
node build/index.js
```

**Note:** For production, use a process manager like PM2, or containerize with Docker/Kubernetes.

## Environment Variables

Create a `.env` file in the root directory:

```bash
# Server
COOKIE_SECRET_KEY=your_cookie_secret
CORS_ORIGIN=http://localhost:3000
JWT_SECRET_KEY=your_jwt_secret

# Database
DATABASE_URL=postgres://admin:password@server-db:5432/test
TEST_DATABASE_URL=postgres://admin:password@server-db-test:5432/test_database

# Email (optional)
SENDGRID_API_KEY=your_sendgrid_key
```

See `.env.example` for all available options.

## CI/CD

GitHub Actions workflow is included at `.github/workflows/pr.yml`:

- ✅ Runs Biome linting & formatting checks
- ✅ Runs TypeScript type checking
- ✅ Runs unit tests with PostgreSQL service
- ✅ Triggers on PRs to `main` and `staging` branches

## Contributing

1. Create a feature branch: `git checkout -b feature/my-feature`
2. Make your changes
3. Commit using: `pnpm commit` (follows conventional commits)
4. Push and create a pull request

## License

MIT
