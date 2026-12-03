# FMCSpot — Full-Stack CRM Platform (HubSpot Alternative)

Open-source CRM built with PostgreSQL, Node.js, and Next.js. Self-hostable alternative to HubSpot CRM.

## Quick Start

### Docker Dev Environment
```bash
docker compose -f docker-compose.dev.yml up -d
```

This starts:
- **PostgreSQL** on `localhost:5432` (db: `fmcsport`, user: `fmcsport_dev`)
- **Redis** on `localhost:6379`
- **Backend API** on `localhost:3000`
- **Frontend** on `localhost:3001`

### Manual Setup
```bash
# Backend
cd backend && npm install && npx prisma migrate dev
npm run dev

# Frontend
cd frontend && npm install && npm run dev
```

## Tech Stack
- **Backend:** Node.js + TypeScript + Fastify
- **Database:** PostgreSQL 16+ (Prisma ORM)
- **Frontend:** Next.js 14+ (App Router)
- **Auth:** JWT + OAuth 2.0
- **Real-time:** Socket.io
- **Cache:** Redis

## API Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET/POST | `/api/contacts` | List / Create contacts |
| GET/PUT/DELETE | `/api/contacts/:id` | Contact CRUD |
| GET/POST | `/api/companies` | List / Create companies |
| GET/POST | `/api/pipelines` | List / Create pipelines |
| GET/POST | `/api/deals` | List / Create deals |
| GET/POST | `/api/tasks` | List / Create tasks |
| POST | `/api/auth/register`, `/api/auth/login` | Auth endpoints |

## Architecture
```
Frontend (Next.js) → Backend API (Fastify) → PostgreSQL + Redis
```

See `fmcspot-spec.md` for the full specification.

## License
MIT
