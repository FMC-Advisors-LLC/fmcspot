# FMCSpot CRM — Dashboard Fix Specification

## 🐛 Current Problem

1. **Dashboard shows 0 for all metrics** despite database having:
   - 101 contacts
   - 100 companies
   - 50 tasks

2. **Root Cause:**
   - Dashboard API (`/api/dashboard/stats`) is failing
   - The API tries to filter by `userId` but Contact/Company/Task models don't have `userId` field
   - API returns error instead of data

3. **What Works:**
   - `/api/contacts` returns all 101 contacts ✅
   - `/api/companies` returns all 100 companies ✅
   - `/api/tasks` returns all 50 tasks ✅

## ✅ The Fix

### Option 1: Remove User Filtering (Quick Fix)
Since the data models don't have `userId`, remove the user filtering from dashboard queries. This makes all data visible to all users.

**Pros:** Quick, works immediately  
**Cons:** No data isolation between users

### Option 2: Add userId to Models (Proper Fix)
Add `userId` field to Contact, Company, and Task models, then update seed data to assign records to users.

**Pros:** Proper data isolation, multi-tenant ready  
**Cons:** Requires migration, more work

### Recommended: Option 1 (Quick Fix)
For now, remove user filtering so dashboard works. We can add proper user isolation later.

## 🔧 Implementation

### Step 1: Fix Dashboard API
Remove `userId` filtering from all dashboard queries since the models don't support it.

### Step 2: Verify Data Access
Ensure all entity APIs work without user filtering.

### Step 3: Test Dashboard
Verify dashboard shows correct counts.

## 📊 Expected Results

After fix:
- Dashboard shows: CONTACTS: 101, COMPANIES: 100, TASKS: 50
- All data pages show their respective records
- User can see and interact with all seeded data

## 🎯 Success Criteria

- [ ] Dashboard displays correct counts
- [ ] Contacts page shows 101 contacts
- [ ] Companies page shows 100 companies
- [ ] Tasks page shows 50 tasks
- [ ] No API errors
- [ ] Data is accessible to logged-in users