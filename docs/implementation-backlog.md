# FMCSpot CRM — Implementation Backlog

## Current State
- Schema has `userId` fields on Contact, Company, Deal, Task (added in previous session)
- **NO route filters by userId** — all users see all data
- **Seed scripts don't set userId** — will fail schema constraints
- Notes API returns raw array but frontend expects `{data}` wrapper
- Dashboard has bug: references `d.name` instead of `d.title`
- Companies, Deals, Notes pages have NO error handling
- PATCH /api/contacts/:id/properties has undefined variable bug

---

## Phase 1: User-Scoping Migration (CRITICAL)

### 1.1 Run Prisma Migration
```bash
cd backend
npx prisma migrate dev --name add-user-scoping
```
- Creates userId columns on Contact, Company, Deal, Task tables
- Adds foreign key constraints to User table
- Adds indexes on userId for performance

### 1.2 Update Seed Scripts
**File:** `backend/prisma/seed-test-data.ts`
- Add `userId` field to all Contact, Company, Deal, Task creations
- Use the authenticated user's ID (fetch from User table or use known test user)
- Fix Deal field names: `name` → `title`, `value` → `amount`, add `stageId`, `pipelineId`
- Add `createdBy` to Note creations

**File:** `backend/prisma/seed.ts`
- Ensure Pipeline and Stage creation still works
- Add userId to any user-owned records

### 1.3 Update All CRUD Routes to Filter by userId

#### Contacts (`backend/src/modules/contacts/contactRoutes.ts`)
- **GET /api/contacts** (line 12): Add `where: { userId: request.user.sub }`
- **GET /api/contacts/:id** (line 50): Verify ownership before returning
- **POST /api/contacts** (line 88): Set `userId: request.user.sub` on create
- **PUT /api/contacts/:id** (line 105): Verify ownership before update
- **DELETE /api/contacts/:id** (line 125): Verify ownership before delete

#### Companies (`backend/src/modules/companies/companyRoutes.ts`)
- **GET /api/companies** (line 7): Add `where: { userId: request.user.sub }`
- **GET /api/companies/:id**: Verify ownership
- **POST /api/companies**: Set `userId: request.user.sub`
- **PUT /api/companies/:id**: Verify ownership
- **DELETE /api/companies/:id**: Verify ownership

#### Deals (`backend/src/modules/deals/dealRoutes.ts`)
- **GET /api/deals** (line 7): Add `where: { userId: request.user.sub }`
- **GET /api/deals/:id**: Verify ownership
- **POST /api/deals**: Set `userId: request.user.sub`
- **PUT /api/deals/:id**: Verify ownership
- **DELETE /api/deals/:id**: Verify ownership

#### Tasks (`backend/src/modules/tasks/taskRoutes.ts`)
- **GET /api/tasks** (line 7): Add `where: { userId: request.user.sub }`
- **GET /api/tasks/:id**: Verify ownership
- **POST /api/tasks**: Set `userId: request.user.sub`
- **PUT /api/tasks/:id**: Verify ownership
- **DELETE /api/tasks/:id**: Verify ownership

#### Notes (`backend/src/modules/notes/notesRoutes.ts`)
- **GET /api/notes** (line 38): Add `where: { createdBy: request.user.sub }` or add userId field
- **POST /api/notes**: Set `createdBy: request.user.sub`
- **PUT /api/notes/:id**: Verify ownership
- **DELETE /api/notes/:id**: Verify ownership + check existence first

### 1.4 Update Dashboard to Filter by userId
**File:** `backend/src/modules/dashboard/dashboardRoutes.ts`
- **GET /api/dashboard/stats** (line 18): Add `where: { userId: request.user.sub }` to all count queries
- Fix bug on line 103: Change `d.name` to `d.title` in activity feed

### 1.5 Create Ownership Verification Helper
Create a reusable function to check record ownership:
```typescript
async function verifyOwnership(prisma: PrismaClient, model: string, id: string, userId: string) {
  const record = await prisma[model].findFirst({ where: { id, userId } });
  if (!record) throw new Error("Not found or unauthorized");
  return record;
}
```

---

## Phase 2: API Response Format Fixes

### 2.1 Fix Notes API to Return Paginated Response
**File:** `backend/src/modules/notes/notesRoutes.ts`
- **GET /api/notes** (line 38): Change from raw array to `{ data: [...], pagination: {...} }`
- Add pagination parameters: `page`, `limit`, `search`
- Return consistent format with other routes

### 2.2 Fix PATCH /api/contacts/:id/properties Bug
**File:** `backend/src/modules/contacts/contactRoutes.ts` (line 137)
- Define `existing` variable before using it
- Fetch existing contact first, then merge properties

---

## Phase 3: Frontend Error Handling

### 3.1 Add Error Handling to Companies Page
**File:** `frontend/src/app/companies/page.tsx`
- Add `const [error, setError] = useState<string | null>(null)`
- Wrap fetch in try/catch
- Display error banner when error exists
- Add retry button

### 3.2 Add Error Handling to Deals Page
**File:** `frontend/src/app/deals/page.tsx`
- Add error state
- Wrap fetch in try/catch
- Display error banner

### 3.3 Add Error Handling to Notes Page
**File:** `frontend/src/app/notes/page.tsx`
- Add error state
- Wrap fetch in try/catch
- Display error banner

### 3.4 Fix Notes Page to Parse New Response Format
**File:** `frontend/src/app/notes/page.tsx` (line 28)
- Change from expecting raw array to `{data: [...], pagination: {...}}`
- Add pagination controls

---

## Phase 4: Pagination UI Improvements

### 4.1 Add "Showing X of Y" Text to All List Pages
**Files:** contacts, companies, tasks, notes pages
- Display: "Showing 1-20 of 101 contacts"
- Use pagination.total from API response

### 4.2 Add Page Navigation Controls
**Files:** contacts, companies, tasks, notes pages
- Previous/Next buttons
- Page number buttons (1, 2, 3, ..., 10)
- Disable prev on first page, next on last page

### 4.3 Add Pagination to Notes Page
**File:** `frontend/src/app/notes/page.tsx`
- Currently fetches all notes at once
- Add page/limit parameters
- Add pagination controls

---

## Phase 5: Data Migration & Backfill

### 5.1 Backfill Existing Records
After migration, assign existing records to a default user:
```sql
UPDATE "Contact" SET "userId" = '<default-user-id>' WHERE "userId" IS NULL;
UPDATE "Company" SET "userId" = '<default-user-id>' WHERE "userId" IS NULL;
UPDATE "Deal" SET "userId" = '<default-user-id>' WHERE "userId" IS NULL;
UPDATE "Task" SET "userId" = '<default-user-id>' WHERE "userId" IS NULL;
```

### 5.2 Re-run Seed Scripts
After backfill, run seed scripts to create properly scoped test data:
```bash
cd backend
npx tsx prisma/seed-test-data.ts
```

---

## Phase 6: Testing & Verification

### 6.1 Backend API Tests
- Test GET /api/contacts returns only user's contacts
- Test POST /api/contacts creates contact with userId
- Test GET /api/contacts/:id returns 404 for other user's contact
- Test PUT /api/contacts/:id returns 404 for other user's contact
- Test DELETE /api/contacts/:id returns 404 for other user's contact
- Repeat for companies, deals, tasks, notes

### 6.2 Frontend E2E Tests
- Login as User A, create contact
- Login as User B, verify contact is NOT visible
- Verify dashboard shows only User A's counts
- Verify pagination works correctly
- Verify error messages display on API failures

### 6.3 Browser Verification
- Dashboard shows correct counts for logged-in user
- Contacts page shows only user's contacts
- Companies page shows only user's companies
- Deals page shows only user's deals
- Tasks page shows only user's tasks
- Notes page shows only user's notes
- Creating new records assigns them to current user
- Pagination controls work correctly
- Error banners display when API fails

---

## Implementation Order

1. **Phase 1.1** — Run Prisma migration (requires database access)
2. **Phase 1.2** — Update seed scripts
3. **Phase 1.3** — Update all CRUD routes (can be done in parallel)
4. **Phase 1.4** — Update dashboard
5. **Phase 1.5** — Create ownership helper
6. **Phase 2.1** — Fix Notes API response format
7. **Phase 2.2** — Fix PATCH bug
8. **Phase 3.1-3.4** — Add error handling to frontend pages
9. **Phase 4.1-4.3** — Add pagination UI
10. **Phase 5.1-5.2** — Backfill data and re-seed
11. **Phase 6.1-6.3** — Test everything

---

## Estimated Effort

- **Phase 1** (User-scoping): 4-6 hours
- **Phase 2** (API fixes): 1-2 hours
- **Phase 3** (Error handling): 2-3 hours
- **Phase 4** (Pagination): 2-3 hours
- **Phase 5** (Migration): 1-2 hours
- **Phase 6** (Testing): 3-4 hours

**Total:** 13-20 hours

---

## Risk Assessment

### High Risk
- **Database migration** — Could fail if existing data violates new constraints
- **Breaking changes** — Old API clients will break if response format changes

### Medium Risk
- **Performance** — Adding userId indexes may slow down queries initially
- **Data loss** — Backfill script could assign wrong userId

### Mitigation
- Test migration on staging database first
- Add backward compatibility layer if needed
- Create database backup before migration
- Test backfill script on small dataset first

---

## Success Criteria

- ✅ All users see only their own data
- ✅ Creating records assigns them to current user
- ✅ API returns consistent `{data, pagination}` format
- ✅ All pages have error handling
- ✅ Pagination works on all list pages
- ✅ Dashboard shows user-specific counts
- ✅ Seed scripts create properly scoped data
- ✅ All tests pass
- ✅ Browser verification confirms data visibility