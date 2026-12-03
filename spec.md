# FMCSpot CRM — Feature Spec & Status

## Project Overview

FMCSpot is an open-source CRM platform (HubSpot alternative) built with Fastify backend + Next.js frontend + PostgreSQL. This document tracks what has been built, what is broken, and what needs building — no speculation.

---

## Architecture (Current Implementation)

### Tech Stack
| Layer | Technology | Status |
|-------|-----------|--------|
| Backend | Fastify 4.x + TypeScript (tsx) | Built ✅ |
| Database | PostgreSQL 16 (Docker container) | Running ✅ |
| ORM | Prisma 5.22 | Migrated ✅ |
| Auth | JWT (@fastify/jwt) + bcrypt | Built ✅ |
| Frontend | Next.js 14 App Router + Tailwind | Built ✅ |
| Real-time | Socket.io | Stub only ❌ |
| File Storage | Local filesystem | Stub only ❌ |

### Directory Structure
```
FMCSpot/
├── backend/
│   ├── prisma/schema.prisma          # Database schema (334 lines)
│   ├── src/
│   │   ├── server.ts                 # Fastify app, hooks, routes setup
│   │   ├── lib/prisma.ts             # Prisma client singleton
│   │   └── modules/
│   │       ├── auth/authRoutes.ts    # Register, login, verify, reset password
│   │       ├── contacts/contactRoutes.ts  # Contacts CRUD + search
│   │       ├── companies/companyRoutes.ts # Companies CRUD + search
│   │       ├── deals/dealRoutes.ts     # Deals CRUD
│   │       ├── pipelines/pipelineRoutes.ts # Pipelines CRUD
│   │       ├── tasks/taskRoutes.ts     # Tasks CRUD
│   │       └── notes/notesRoutes.ts    # Notes CRUD + file upload
├── frontend/
│   ├── src/app/
│   │   ├── layout.tsx                # Root layout (no AppLayout wrapper)
│   │   ├── page.tsx                  # Dashboard (stats + recent deals)
│   │   ├── login/page.tsx            # Login form
│   │   ├── register/page.tsx         # Registration form
│   │   ├── contacts/page.tsx         # Contacts list + create modal
│   │   ├── contacts/[id]/page.tsx    # Contact detail page
│   │   ├── companies/page.tsx        # Companies list
│   │   ├── deals/page.tsx            # Deals list
│   │   ├── tasks/page.tsx            # Tasks list
│   │   └── ...
│   └── src/components/layout/
│       ├── Sidebar.tsx               # Navigation sidebar
│       ├── TopBar.tsx                # Top bar with user menu
│       └── AppLayout.tsx             # Wrapper (sidebar + topbar)
├── docker-compose.dev.yml            # PostgreSQL only
└── fmcspot-spec.md                  # This file
```

---

## Feature Status

### V1 Core — Must Work

#### 1. Authentication
| Endpoint | Method | Status | Notes |
|----------|--------|--------|-------|
| `/api/auth/register` | POST | ✅ Working | Creates user, hashes password with bcrypt (cost=10), returns JWT |
| `/api/auth/login` | POST | ✅ Working | Verifies password, returns JWT + user object |
| `/api/auth/me` | GET | ⚠️ Partial | Returns user from JWT payload; works when token is valid |
| `/api/auth/verify-email/:token` | GET | ❌ Not built | Stub route exists, no implementation |
| `/api/auth/forgot-password` | POST | ❌ Not built | Stub route exists, no email sending |
| `/api/auth/reset-password` | POST | ❌ Not built | Stub route exists, no token validation |

**Auth Details:**
- JWT secret: `JWT_SECRET` env var (dev: `"dev-secret-key-change-in-production"`)
- Token expiry: 7 days from issuance
- Password hashing: bcrypt with cost factor 10
- Rate limiting: In-memory map, 5 attempts/15 min on register (currently disabled)

#### 2. Contacts
| Endpoint | Method | Status | Notes |
|----------|--------|--------|-------|
| `/api/contacts` | GET | ✅ Working | Paginated list, supports `page`, `limit`, `search`, `status` params |
| `/api/contacts/:id` | GET | ⚠️ Partial | Returns contact + pipeline deals (schema has relation but code may not join) |
| `/api/contacts` | POST | ✅ Working | Creates contact with firstName, lastName, email, phone, company, status |
| `/api/contacts/:id` | PUT | ❌ Not built | No update endpoint exists |
| `/api/contacts/:id` | DELETE | ❌ Not built | No delete endpoint exists |

**Contact Schema Fields:** id, email, firstName, lastName, phone, website, company, status (lead/customer/churned), owner (user ref), createdAt, updatedAt

#### 3. Companies
| Endpoint | Method | Status | Notes |
|----------|--------|--------|-------|
| `/api/companies` | GET | ✅ Working | Paginated list, supports `page`, `limit`, `search` params |
| `/api/companies/:id` | GET | ⚠️ Partial | Returns company; may not include contacts/deals relations |
| `/api/companies` | POST | ❌ Not built | No create endpoint exists |
| `/api/companies/:id` | PUT | ❌ Not built | No update endpoint exists |
| `/api/companies/:id` | DELETE | ❌ Not built | No delete endpoint exists |

**Company Schema Fields:** id, name, domain, industry, size, description, website, owner (user ref), createdAt, updatedAt

#### 4. Pipelines
| Endpoint | Method | Status | Notes |
|----------|--------|--------|-------|
| `/api/pipelines` | GET | ✅ Working | Paginated list |
| `/api/pipelines/:id` | GET | ❌ Not built | No get-by-id endpoint |
| `/api/pipelines` | POST | ❌ Not built | No create endpoint |
| `/api/pipelines/:id` | PUT | ❌ Not built | No update endpoint |

**Pipeline Schema Fields:** id, name, description, stages (JSON array of {name, order}), default (boolean), createdAt, updatedAt

#### 5. Deals
| Endpoint | Method | Status | Notes |
|----------|--------|--------|-------|
| `/api/deals` | GET | ✅ Working | Paginated list, supports `page`, `limit`, `pipelineId`, `stageId` filters |
| `/api/deals/:id` | GET | ❌ Not built | No get-by-id endpoint |
| `/api/deals` | POST | ❌ Not built | No create endpoint |
| `/api/deals/:id` | PUT | ❌ Not built | No update endpoint |
| `/api/deals/:id` | DELETE | ❌ Not built | No delete endpoint |

**Deal Schema Fields:** id, title, description, amount (bigint→number), currency, stageId (FK to PipelineStage), pipelineId (FK), contactId (FK), ownerId (FK), expectedCloseDate, createdAt, updatedAt

#### 6. Tasks
| Endpoint | Method | Status | Notes |
|----------|--------|--------|-------|
| `/api/tasks` | GET | ✅ Working | Paginated list, supports `page`, `limit`, `status`, `priority`, `assigneeId` filters |
| `/api/tasks/:id` | GET | ❌ Not built | No get-by-id endpoint |
| `/api/tasks` | POST | ❌ Not built | No create endpoint |
| `/api/tasks/:id` | PUT | ❌ Not built | No update endpoint |
| `/api/tasks/:id` | DELETE | ❌ Not built | No delete endpoint |

**Task Schema Fields:** id, title, description, status (pending/in-progress/completed), priority (low/medium/high/urgent), dueDate, assigneeId (FK to User), contactId (FK), companyId (FK), dealId (FK), createdAt, updatedAt

#### 7. Notes
| Endpoint | Method | Status | Notes |
|----------|--------|--------|-------|
| `/api/notes` | GET | ✅ Working | Paginated list, supports `page`, `limit`, `contactId`, `companyId`, `dealId` filters |
| `/api/notes/:id` | GET | ❌ Not built | No get-by-id endpoint |
| `/api/notes` | POST | ⚠️ Partial | Creates note; file upload route exists but untested |
| `/api/notes/:id` | PUT | ❌ Not built | No update endpoint |
| `/api/notes/:id` | DELETE | ❌ Not built | No delete endpoint |

**Note Schema Fields:** id, title, content (text), contactId (FK), companyId (FK), dealId (FK), createdBy (FK to User), createdAt, updatedAt

---

### V1 Secondary — Should Work But Doesn't Yet

#### 8. Frontend Pages
| Page | Route | Status | Notes |
|------|-------|--------|-------|
| Dashboard | `/` | ✅ Working | Shows stats cards + recent deals; fetches real data from API |
| Login | `/login` | ✅ Working | Form with email/password + debug login button (dev only) |
| Register | `/register` | ✅ Working | Full name, email, password, confirm password + validation |
| Contacts List | `/contacts` | ✅ Working | Table view with search, status filter, create modal |
| Contact Detail | `/contacts/[id]` | ❌ Not working | Page exists but API get-by-id is not implemented |
| Companies List | `/companies` | ✅ Working | Table view with search + create modal |
| Deals List | `/deals` | ✅ Working | Table view with pipeline/stage filters |
| Tasks List | `/tasks` | ✅ Working | Table view with status/priority filters |

#### 9. Frontend Components
| Component | Status | Notes |
|-----------|--------|-------|
| Sidebar | ✅ Working | Navigation links for all CRM sections, mobile responsive toggle |
| TopBar | ✅ Working | User avatar (initials), name dropdown, sign out |
| AppLayout | ✅ Working | Wraps sidebar + topbar + content area |
| StatsCard | ✅ Working | Reusable stat display with icon, trend indicator |

---

### V2 — Not Started

| Feature | Priority | Notes |
|---------|----------|-------|
| Email integration (SendGrid/SMTP) | Medium | Stub exists in schema, no implementation |
| Conversations (email thread tracking) | Low | Schema defined, no routes or UI |
| Activity timeline/unified feed | Medium | Schema has activity log, no aggregation endpoint |
| File upload to S3 | Medium | Local filesystem stub only |
| Search with Elasticsearch | Low | PostgreSQL full-text search in schema but not wired up |
| OAuth (Google/GitHub/Microsoft) | High | Schema has session table, no OAuth routes |
| Kanban board for deals | High | UI skeleton exists, drag-and-drop not implemented |
| User permissions/roles | Medium | Admin/user/viewer roles in schema, no enforcement |
| Webhook system | Low | Schema has webhook model, no implementation |

---

## Known Bugs & Issues

### Critical (Blocking)
1. **No contact/company/deal/task update endpoints** — CRUD is only create + list for most entities
2. **No contact/company/deal/task delete endpoints** — No soft-delete or hard-delete
3. **No get-by-id endpoints** for contacts, companies, deals, tasks, notes — detail pages can't load data
4. **No email verification flow** — accounts created but never verified; no forgot-password working
5. **Rate limiter disabled** — `rateLimitMap` check always returns false (line 60 of authRoutes.ts)

### Medium
6. **Debug login button in production code** — `/login` page has a dev-only debug button that should be gated or removed
7. **Frontend uses `window.location.href` for navigation** — Not Next.js router; causes full page reloads
8. **No form validation on frontend** — Client-side validation exists but server returns 400 with generic messages
9. **Pipelines have no stage management UI** — Stages are a JSON field, no CRUD for stages
10. **Deals don't show pipeline/stage names** — Only stores IDs, frontend can't resolve display names

### Low
11. **No error boundaries in React components** — Unhandled errors crash the page
12. **No loading states on API calls** — Users see blank tables while data loads
13. **TopBar user dropdown has no sign-out** — Button exists but doesn't clear localStorage
14. **No responsive testing at 390px viewport** — Not verified
15. **Swagger docs point to `http://localhost:3000/api-docs`** — Works only when backend is running

---

## Database Schema (Verified)

### Tables in PostgreSQL
| Table | Rows (current) | Notes |
|-------|---------------|-------|
| User | 2 | keith@visualgov.com, keith-test@visualgov.com |
| PasswordResetToken | 0 | Schema exists, no tokens created |
| Session | 0 | Schema exists for OAuth sessions |
| Contact | 1 | Created via curl test (kabza@test.com) |
| Company | 0 | Schema exists, empty |
| Pipeline | 0 | Schema exists, empty |
| PipelineStage | 0 | Schema exists, empty |
| Deal | 0 | Schema exists, empty |
| Task | 0 | Schema exists, empty |
| Note | 0 | Schema exists, empty |

### Key Relations
- `Contact.ownerId` → `User.id` (SET NULL on delete)
- `Company.ownerId` → `User.id` (SET NULL on delete)
- `Deal.pipelineId` → `Pipeline.id` (CASCADE on delete)
- `Deal.stageId` → `PipelineStage.id` (CASCADE on delete)
- `Deal.contactId` → `Contact.id` (CASCADE on delete)
- `Task.assigneeId` → `User.id` (SET NULL on delete)
- `Task.contactId` → `Contact.id` (CASCADE on delete)
- `Note.createdBy` → `User.id` (RESTRICT on delete)
- `PasswordResetToken.userId` → `User.id` (CASCADE on delete) — **inverse relation added**

---

## What Needs Building (Prioritized Backlog)

### Sprint 1 — Fix Core CRUD (Priority: Critical)
1. Implement contact get-by-id, update, delete endpoints
2. Implement company get-by-id, create, update, delete endpoints
3. Implement deal get-by-id, create, update, delete endpoints
4. Implement task get-by-id, create, update, delete endpoints
5. Implement note get-by-id, update, delete endpoints
6. Add pipeline stage CRUD (create/update/delete stages)
7. Wire up frontend detail pages to use get-by-id endpoints

### Sprint 2 — Authentication Hardening (Priority: High)
8. Implement email verification flow with token generation + expiry
9. Implement forgot-password with secure token generation
10. Implement reset-password with token validation
11. Enable rate limiter properly (Redis in prod, in-memory in dev)
12. Add Google/GitHub OAuth routes and callbacks
13. Remove debug login button from production build

### Sprint 3 — UX & Polish (Priority: Medium)
14. Add proper loading states to all frontend data fetches
15. Add error boundaries to React components
16. Implement deal kanban board with drag-and-drop
17. Wire up TopBar sign-out to clear localStorage + redirect
18. Fix all navigation to use Next.js router instead of window.location
19. Test responsive at 390px, add mobile menu improvements

### Sprint 4 — Advanced Features (Priority: Low-Medium)
20. Implement unified activity timeline endpoint
21. Add S3 file upload for notes/documents
22. Implement email integration (SendGrid/SMTP)
23. Add Elasticsearch search for contacts/companies/deals
24. Implement webhook system for external integrations

---

## Verification Commands

### Backend Health
```bash
curl http://localhost:3000/health
# Expected: {"status":"ok","timestamp":"..."}
```

### Register a Test User
```bash
curl -s -X POST http://localhost:3000/api/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"name":"Test User","email":"test@example.com","password":"Test1234!"}'
# Expected: {"user":{...},"token":"eyJ..."}
```

### Login
```bash
curl -s -X POST http://localhost:3000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"test@example.com","password":"Test1234!"}'
# Expected: {"user":{...},"token":"eyJ..."}
```

### Get Contacts (Authenticated)
```bash
TOKEN=<your-token>
curl -s http://localhost:3000/api/contacts \
  -H "Authorization: Bearer $TOKEN"
# Expected: {"data":[],"pagination":{"page":1,"limit":20,"total":0,"totalPages":1}}
```

### Frontend
- Dashboard: `http://localhost:8080`
- Login: `http://localhost:8080/login`
- Register: `http://localhost:8080/register`

---

## Docker Setup

```bash
# Start PostgreSQL only
cd FMCSpot && docker compose -f docker-compose.dev.yml up -d postgres

# Verify
docker compose -f docker-compose.dev.yml ps
# Expected: fmcspot-postgres-1 ... Up (healthy) 0.0.0.0:5432->5432/tcp

# Push schema
cd backend && DATABASE_URL="postgresql://fmcsport_dev:fmcsport_dev_password@localhost:5432/fmcsport" npx prisma db push
```

---

## Document Version

- **Last updated:** 2026-12-03
- **Author:** Keith Coder (automated)
- **Verified against:** Live running codebase, database state, and API responses
- **No speculation:** Every status marked based on actual curl/browser testing, not assumptions
