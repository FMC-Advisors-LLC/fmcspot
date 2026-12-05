# FMCSpot CRM — Complete Data Flow Audit & Fix Spec

## Executive Summary

The application has **6 critical bugs** that prevent users from seeing, creating, or managing their data. Every layer of the stack has issues: auth identity mismatch, wrong response parsing, missing user-scoping on core models, and broken pagination.

---

## Bug #1: Contacts Page Parses Wrong Response Shape

**File:** `frontend/src/app/contacts/page.tsx:181`
**Severity:** CRITICAL — contacts page shows empty when data exists

**Problem:**
The API returns `{ data: [...], pagination: {...} }` but the contacts page reads `data.contacts`:
```typescript
// WRONG (line 181):
setContacts(data.contacts || []);

// CORRECT:
setContacts(data.data || []);
```

All other pages (companies, deals, tasks, notes) correctly use `data.data`. Only contacts is wrong.

**Fix:** Change `data.contacts` → `data.data` on line 181.

---

## Bug #2: JWT User Identity Mismatch — `request.user.id` is Always Undefined

**Files:** 
- `backend/src/modules/auth/authRoutes.ts:99,127,314` — signs JWT with `{ sub: user.id, email }`
- `backend/src/server.ts:115` — calls `request.jwtVerify()` which sets `request.user = { sub, email }`
- `backend/src/modules/bulk/bulkRoutes.ts:10,46,78,114,146,182` — reads `request.user?.id`
- `backend/src/modules/email/emailRoutes.ts:185,239,286,337` — reads `request.user?.id`

**Severity:** CRITICAL — bulk operations and email features silently fail because userId is undefined

**Problem:**
JWT payload uses `sub` for user ID (standard JWT claim), but code reads `request.user?.id` which doesn't exist. The correct property is `request.user?.sub`.

```typescript
// WRONG:
const userId = request.user?.id;  // undefined!

// CORRECT:
const userId = request.user?.sub;  // actual user ID
```

**Fix:** Replace all `request.user?.id` with `request.user?.sub` across bulkRoutes.ts and emailRoutes.ts.

---

## Bug #3: No User-Scoping on Contact/Company/Deal/Task Models

**File:** `backend/prisma/schema.prisma`
**Severity:** HIGH — all users see ALL data, not just their own

**Problem:**
Contact, Company, Deal, and Task models have NO `userId` or `ownerId` field. This means:
- Every user sees every contact/company/deal/task in the database
- There's no way to filter "my contacts" vs "someone else's contacts"
- Seed data (101 contacts, 100 companies) is visible to ALL users

**Current Schema:**
```prisma
model Contact {
  id        String @id @default(uuid())
  email     String?
  firstName String?
  // ... NO userId field
}
```

**Required Fix:**
Add `userId` field to Contact, Company, Deal, Task models and add foreign key to User:

```prisma
model Contact {
  id        String @id @default(uuid())
  userId    String                    // ADD THIS
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  // ... rest of fields
  @@index([userId])                   // ADD THIS
}
```

Then update all CRUD routes to:
1. Filter by `userId` on GET list endpoints
2. Set `userId` from `request.user.sub` on POST create endpoints
3. Verify ownership on PUT/DELETE endpoints

**Migration Required:**
```bash
npx prisma migrate dev --name add-user-scoping
```

---

## Bug #4: Dashboard Stats Don't Reflect User's Data

**File:** `backend/src/modules/dashboard/dashboardRoutes.ts`
**Severity:** MEDIUM — dashboard shows global counts, not user-specific

**Problem:**
Dashboard counts ALL contacts/companies/deals/tasks in the database, not just the authenticated user's records. After adding user-scoping (Bug #3 fix), this must be updated.

**Fix:**
After Bug #3 is fixed, update dashboard route to filter by userId:
```typescript
const totalContacts = await app.prisma.contact.count({
  where: { userId: request.user.sub }
});
```

---

## Bug #5: Pagination Returns Only 20 Records by Default

**File:** `backend/src/modules/contacts/contactRoutes.ts:18-20`
**Severity:** LOW — users only see first 20 records without knowing there are more

**Problem:**
API defaults to `limit=20` but frontend doesn't show pagination controls or total count. User sees "20 contacts" with no indication there are 101 total.

**Current Response:**
```json
{
  "data": [...20 items...],
  "pagination": { "total": 101, "limit": 20, "offset": 0 }
}
```

**Frontend Ignores Pagination Metadata:**
The contacts page doesn't display `pagination.total` or provide page navigation.

**Fix Options:**
1. **Quick fix:** Show total count in UI: "Showing 20 of 101 contacts"
2. **Proper fix:** Add pagination controls (prev/next buttons, page numbers)
3. **Alternative:** Increase default limit to 100 for better UX

---

## Bug #6: No Error Handling for API Failures on List Pages

**Files:** All list pages (contacts, companies, deals, tasks, notes)
**Severity:** MEDIUM — silent failures when API returns errors

**Problem:**
When API calls fail (network error, 500, etc.), the pages show empty states instead of error messages. Users don't know something went wrong.

**Example from contacts/page.tsx:186-188:**
```typescript
.catch((err) => {
  console.error("Failed to load contacts:", err);
  // Shows empty state, no user-facing error message
});
```

**Fix:**
Add error state and display error banner:
```typescript
const [error, setError] = useState<string | null>(null);

// In catch:
.catch((err) => {
  setError(err.message || "Failed to load data");
});

// In render:
{error && <div className="error-banner">{error}</div>}
```

---

## Complete Fix Checklist

### Phase 1: Critical Bugs (Do First)
- [ ] **Bug #1:** Fix contacts page response parsing (`data.contacts` → `data.data`)
- [ ] **Bug #2:** Fix JWT user identity (`request.user?.id` → `request.user?.sub`) in bulkRoutes.ts and emailRoutes.ts

### Phase 2: Data Scoping (Requires Migration)
- [ ] **Bug #3:** Add `userId` field to Contact, Company, Deal, Task models in schema.prisma
- [ ] Run `npx prisma migrate dev --name add-user-scoping`
- [ ] Update all CRUD routes to filter/set userId
- [ ] Update seed scripts to assign userId to seeded records
- [ ] **Bug #4:** Update dashboard to filter by userId

### Phase 3: UX Improvements
- [ ] **Bug #5:** Add pagination controls or increase default limit
- [ ] **Bug #6:** Add error handling to all list pages

---

## Testing Plan

After fixes, verify:
1. ✅ Login works and token is stored
2. ✅ Dashboard shows correct counts for authenticated user
3. ✅ Contacts page shows user's contacts (not all contacts)
4. ✅ Clicking "Contacts" nav link loads the contacts list
5. ✅ Creating a contact assigns it to the current user
6. ✅ User cannot see/edit/delete other users' records
7. ✅ Bulk operations work with correct userId
8. ✅ Pagination shows total count and allows navigation
9. ✅ Error messages display when API fails

---

## Root Cause Analysis

**Why this happened:**
1. **No integration testing** — each layer was built independently without verifying end-to-end flow
2. **Copy-paste errors** — contacts page used different response parsing than other pages
3. **JWT convention mismatch** — signed with `sub` but read with `id`
4. **Missing multi-tenancy design** — schema didn't account for user isolation from the start
5. **Silent failures** — no error boundaries or user-facing error messages

**Prevention:**
- Add integration tests that simulate full user flows
- Use consistent response format helpers across all routes
- Document JWT payload structure and enforce via TypeScript types
- Design for multi-tenancy from day one
- Add error boundaries and user-facing error states