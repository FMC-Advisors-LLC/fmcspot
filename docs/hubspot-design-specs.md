# FMCSpot — HubSpot-Inspired Design Specs

## Overview

This document reverse-engineers HubSpot's design patterns and provides specs for implementing them in FMCSpot.

---

## 1. Navigation Sidebar

### HubSpot Pattern
- **Icon-based navigation** with consistent spacing
- **Expandable sections** (Marketing, Sales, Platform)
- **Options menus** for each section (gear icon)
- **Active state** with accent color
- **Collapsible** sidebar

### FMCSpot Implementation

#### Layout
```
┌─────────────────┐
│  FMCSpot Logo   │
├─────────────────┤
│  🏠 Dashboard   │
│  👥 Contacts    │
│  🏢 Companies   │
│  💰 Deals       │
│  ✅ Tasks       │
├─────────────────┤
│  📝 Notes       │
│  ⚙️ Settings    │
└─────────────────┘
```

#### Design Tokens
- **Width:** 240px (expanded), 64px (collapsed)
- **Item height:** 40px
- **Icon size:** 20px
- **Spacing:** 8px between items
- **Active state:** Accent color background, white text
- **Hover state:** Light gray background

#### Components
- `SidebarNav` — main navigation container
- `SidebarItem` — individual nav item with icon and label
- `SidebarSection` — expandable section with header
- `SidebarOptions` — options menu button

---

## 2. Top Bar

### HubSpot Pattern
- **Search** with keyboard shortcut (⌘K)
- **AI Assistant** button (Breeze)
- **Create new** button with dropdown
- **Notifications** bell with badge
- **Profile** with dropdown menu

### FMCSpot Implementation

#### Layout
```
┌────────────────────────────────────────────────────────┐
│  🔍 Search (⌘K)  |  🤖 AI  |  ➕ Create  |  🔔  |  👤  │
└────────────────────────────────────────────────────────┘
```

#### Design Tokens
- **Height:** 64px
- **Search width:** 280px
- **Button spacing:** 12px
- **Icon size:** 20px

#### Components
- `TopBar` — main top bar container
- `SearchInput` — search with keyboard shortcut
- `AIButton` — AI assistant trigger
- `CreateButton` — create new with dropdown
- `NotificationsButton` — notifications with badge
- `ProfileMenu` — user profile dropdown

---

## 3. Start Guide Page

### HubSpot Pattern
- **Tab navigation** (Marketing, Sales, Customer Service, Content, Revenue)
- **Progress indicator** showing completion percentage
- **Card-based layout** for guide items
- **Action buttons** for each guide
- **Section headers** with descriptions

### FMCSpot Implementation

#### Layout
```
┌────────────────────────────────────────────────────────┐
│  Start Guides                                          │
│  [Marketing] [Sales] [Customer Service] [Content]     │
├────────────────────────────────────────────────────────┤
│  Your Sales tools progress: 8% complete               │
│  ████████░░░░░░░░░░░░░░░░░░░░░░░░░░░░                 │
├────────────────────────────────────────────────────────┤
│  Recommended: All you need to get started             │
│  ┌────────────────────────────────────────────────┐   │
│  │ Set up the basics                              │   │
│  │ Import your contacts, invite teammates...     │   │
│  │ [Start]                                        │   │
│  └────────────────────────────────────────────────┘   │
│  ┌────────────────────────────────────────────────┐   │
│  │ Start tasks                                    │   │
│  │ Close more deals                               │   │
│  │ [Start]                                        │   │
│  └────────────────────────────────────────────────┘   │
└────────────────────────────────────────────────────────┘
```

#### Design Tokens
- **Card padding:** 24px
- **Card spacing:** 16px
- **Progress bar height:** 8px
- **Progress bar radius:** 4px
- **Tab height:** 40px

#### Components
- `GuidePage` — main guide page container
- `GuideTabs` — tab navigation
- `ProgressBar` — progress indicator
- `GuideCard` — individual guide card
- `GuideSection` — section with header and cards

---

## 4. Dashboard

### HubSpot Pattern
- **Stats cards** with icons and metrics
- **Recent activity** feed
- **Quick actions** section
- **Charts** for visualizations

### FMCSpot Implementation

#### Layout
```
┌────────────────────────────────────────────────────────┐
│  Dashboard                                             │
├────────────────────────────────────────────────────────┤
│  ┌──────┐  ┌──────┐  ┌──────┐  ┌──────┐             │
│  │ 👥   │  │ 🏢   │  │ 💰   │  │ ✅   │             │
│  │ 123  │  │ 45   │  │ 12   │  │ 8    │             │
│  │Cont. │  │Comp. │  │Deals │  │Tasks │             │
│  └──────┘  └──────┘  └──────┘  └──────┘             │
├────────────────────────────────────────────────────────┤
│  Recent Activity                                       │
│  ┌────────────────────────────────────────────────┐   │
│  │ John Doe added a new deal                      │   │
│  │ 2 hours ago                                    │   │
│  └────────────────────────────────────────────────┘   │
└────────────────────────────────────────────────────────┘
```

#### Design Tokens
- **Stats card padding:** 24px
- **Stats card spacing:** 16px
- **Icon size:** 24px
- **Value font size:** 32px
- **Label font size:** 14px

#### Components
- `DashboardPage` — main dashboard container
- `StatsGrid` — grid of stats cards
- `StatCard` — individual stats card
- `ActivityFeed` — recent activity list
- `ActivityItem` — individual activity item

---

## 5. Contacts List

### HubSpot Pattern
- **Table view** with sortable columns
- **Search and filters** at top
- **Bulk actions** with checkboxes
- **Pagination** at bottom
- **Row actions** (edit, delete)

### FMCSpot Implementation

#### Layout
```
┌────────────────────────────────────────────────────────┐
│  Contacts                                    [Add]    │
├────────────────────────────────────────────────────────┤
│  🔍 Search...  |  Status: [All]  |  [Filter]          │
├────────────────────────────────────────────────────────┤
│  ☐ | Name          | Email           | Company        │
│  ☐ | John Doe      | john@ex.com     | Acme Inc       │
│  ☐ | Jane Smith    | jane@ex.com     | Tech Co        │
├────────────────────────────────────────────────────────┤
│  Showing 1-20 of 123  |  [Prev] [Next]                │
└────────────────────────────────────────────────────────┘
```

#### Design Tokens
- **Row height:** 48px
- **Cell padding:** 12px
- **Checkbox size:** 16px
- **Header height:** 40px

#### Components
- `ContactsPage` — main contacts page
- `ContactsTable` — table container
- `ContactsFilters` — search and filters
- `ContactRow` — individual contact row
- `BulkActions` — bulk action buttons

---

## 6. Contact Detail

### HubSpot Pattern
- **Profile header** with avatar and name
- **Tabs** (Overview, Activity, Deals, Notes)
- **Related records** section
- **Timeline** of interactions
- **Quick actions** (email, call, task)

### FMCSpot Implementation

#### Layout
```
┌────────────────────────────────────────────────────────┐
│  ← Back to Contacts                                   │
├────────────────────────────────────────────────────────┤
│  👤 John Doe                                           │
│  john@example.com | Acme Inc | Sales Rep              │
│  [Email] [Call] [Add Task]                            │
├────────────────────────────────────────────────────────┤
│  [Overview] [Activity] [Deals] [Notes]                │
├────────────────────────────────────────────────────────┤
│  Overview                                              │
│  ┌────────────────────────────────────────────────┐   │
│  │ Email: john@example.com                        │   │
│  │ Phone: 555-0123                                │   │
│  │ Company: Acme Inc                              │   │
│  │ Status: Active                                 │   │
│  └────────────────────────────────────────────────┘   │
└────────────────────────────────────────────────────────┘
```

#### Design Tokens
- **Avatar size:** 64px
- **Header padding:** 24px
- **Tab height:** 40px
- **Section spacing:** 24px

#### Components
- `ContactDetailPage` — main detail page
- `ContactHeader` — profile header
- `ContactTabs` — tab navigation
- `ContactOverview` — overview section
- `ContactTimeline` — activity timeline

---

## 7. Deals Kanban

### HubSpot Pattern
- **Kanban board** with columns for each stage
- **Drag-and-drop** cards between stages
- **Card details** (title, amount, contact)
- **Column headers** with count
- **Add deal** button

### FMCSpot Implementation

#### Layout
```
┌────────────────────────────────────────────────────────┐
│  Deals Pipeline                              [Add]    │
├────────────────────────────────────────────────────────┤
│  Lead (5)  |  Qualified (3)  |  Proposal (2)  |  Won  │
│  ┌──────┐  │  ┌──────┐      │  ┌──────┐      │  ┌──┐ │
│  │Deal 1│  │  │Deal 4│      │  │Deal 6│      │  │  │ │
│  │$10K  │  │  │$15K  │      │  │$20K  │      │  │  │ │
│  └──────┘  │  └──────┘      │  └──────┘      │  └──┘ │
│  ┌──────┐  │                 │                 │       │
│  │Deal 2│  │                 │                 │       │
│  │$12K  │  │                 │                 │       │
│  └──────┘  │                 │                 │       │
└────────────────────────────────────────────────────────┘
```

#### Design Tokens
- **Column width:** 280px
- **Column spacing:** 16px
- **Card padding:** 16px
- **Card spacing:** 12px
- **Header height:** 48px

#### Components
- `DealsPage` — main deals page
- `KanbanBoard` — kanban container
- `KanbanColumn` — individual column
- `KanbanCard` — individual deal card
- `DealModal` — add/edit deal modal

---

## 8. Tasks List

### HubSpot Pattern
- **List view** with status indicators
- **Filters** (status, priority, assignee)
- **Quick actions** (complete, delete)
- **Due dates** with color coding

### FMCSpot Implementation

#### Layout
```
┌────────────────────────────────────────────────────────┐
│  Tasks                                       [Add]    │
├────────────────────────────────────────────────────────┤
│  [All] [Open] [In Progress] [Completed]               │
├────────────────────────────────────────────────────────┤
│  ☐ | Follow up with John    | High   | Due: Today     │
│  ☐ | Send proposal          | Medium | Due: Tomorrow  │
│  ☐ | Review contract        | Low    | Due: Next week │
└────────────────────────────────────────────────────────┘
```

#### Design Tokens
- **Row height:** 48px
- **Status badge padding:** 4px 8px
- **Priority colors:** Red (high), Orange (medium), Blue (low)
- **Due date colors:** Red (overdue), Orange (today), Green (future)

#### Components
- `TasksPage` — main tasks page
- `TasksFilters` — status filters
- `TaskRow` — individual task row
- `TaskModal` — add/edit task modal

---

## 9. Notes List

### HubSpot Pattern
- **Card-based layout** for notes
- **Search and filters** at top
- **Linked records** (contact, company, deal)
- **Timestamps** and author

### FMCSpot Implementation

#### Layout
```
┌────────────────────────────────────────────────────────┐
│  Notes                                       [Add]    │
├────────────────────────────────────────────────────────┤
│  🔍 Search notes...                                   │
├────────────────────────────────────────────────────────┤
│  ┌────────────────────────────────────────────────┐   │
│  │ Meeting Notes                                  │   │
│  │ Discussed Q4 targets and roadmap...           │   │
│  │ 👤 John Doe | 📅 2 hours ago | 🔗 John Doe    │   │
│  └────────────────────────────────────────────────┘   │
└────────────────────────────────────────────────────────┘
```

#### Design Tokens
- **Card padding:** 20px
- **Card spacing:** 16px
- **Meta text size:** 13px
- **Meta text color:** Muted

#### Components
- `NotesPage` — main notes page
- `NotesList` — notes container
- `NoteCard` — individual note card
- `NoteModal` — add/edit note modal

---

## 10. Settings

### HubSpot Pattern
- **Sidebar navigation** for settings sections
- **Form-based** settings pages
- **Save buttons** with confirmation
- **Danger zone** for destructive actions

### FMCSpot Implementation

#### Layout
```
┌────────────────────────────────────────────────────────┐
│  Settings                                              │
├────────────────────────────────────────────────────────┤
│  [Profile] [Email] [Notifications] [Billing]          │
├────────────────────────────────────────────────────────┤
│  Profile Settings                                      │
│  ┌────────────────────────────────────────────────┐   │
│  │ Name: [John Doe                            ]   │   │
│  │ Email: [john@example.com                   ]   │   │
│  │ Company: [Acme Inc                          ]   │   │
│  │                                    [Save]      │   │
│  └────────────────────────────────────────────────┘   │
└────────────────────────────────────────────────────────┘
```

#### Design Tokens
- **Section padding:** 24px
- **Form field spacing:** 16px
- **Button spacing:** 12px

#### Components
- `SettingsPage` — main settings page
- `SettingsTabs` — tab navigation
- `SettingsForm` — form container
- `SettingsSection` — individual section

---

## Implementation Priority

### Phase 1: Core Navigation (P1)
1. Redesign sidebar with icon-based navigation
2. Redesign top bar with search, AI button, create button
3. Update AppLayout to use new components

### Phase 2: Main Pages (P1)
1. Redesign dashboard with stats cards
2. Redesign contacts list with table view
3. Redesign deals kanban board
4. Redesign tasks list
5. Redesign notes list

### Phase 3: Detail Pages (P2)
1. Redesign contact detail page
2. Redesign company detail page
3. Redesign deal detail page

### Phase 4: Settings & Guide (P2)
1. Redesign settings pages
2. Add user guide page
3. Add onboarding flow

---

## Design System Updates

### New Components Needed
- `SidebarNav` — icon-based navigation
- `TopBar` — redesigned top bar
- `GuideCard` — guide card component
- `ProgressBar` — progress indicator
- `StatsGrid` — stats card grid
- `KanbanBoard` — kanban container
- `ActivityFeed` — activity feed

### Updated Components
- `AppLayout` — new layout structure
- All pages — convert to card-based layouts where appropriate

### Design Tokens
- Already in place from previous work
- May need additional tokens for new components

---

## Next Steps

1. Review and approve these specs
2. Start with Phase 1 (Core Navigation)
3. Build components incrementally
4. Test each page as it's updated
5. Deploy and verify in browser
---

## 11. Role-Based Access Control (RBAC)

### HubSpot Pattern
- **Role badges** next to user names (Super Admin, Admin, User, Read-Only)
- **Admin-only sections** hidden or disabled for non-admin users
- **Permission prompts** when accessing restricted features
- **Role selector** in user management (admin only)
- **Audit log** of role changes

### FMCSpot Implementation

#### User Roles
1. **Super Admin** — Full access to all settings, users, billing, integrations
2. **Admin** — Can manage users, contacts, companies, deals, but not billing or system settings
3. **User** — Can view and edit their own records, but not others'
4. **Read-Only** — Can only view records, cannot edit

#### Permission Scopes
- `users.view`, `users.create`, `users.edit`, `users.delete`
- `contacts.view`, `contacts.create`, `contacts.edit`, `contacts.delete`
- `companies.view`, `companies.create`, `companies.edit`, `companies.delete`
- `deals.view`, `deals.create`, `deals.edit`, `deals.delete`
- `settings.view`, `settings.edit`
- `billing.view`, `billing.edit`
- `reports.view`

#### UI Patterns

##### 1. Role Badge
```tsx
<span className={`badge badge-${role.toLowerCase()}`}>
  {role.replace('_', ' ')}
</span>
```

##### 2. Admin-Only Sections
```tsx
{hasPermission('settings.edit') && (
  <SettingsSection />
)}
```

##### 3. Permission Prompts
```tsx
{!hasPermission('users.create') && (
  <PermissionPrompt 
    permission="users.create"
    message="You need admin access to invite users"
  />
)}
```

##### 4. Role Selector (Admin Only)
```tsx
{hasPermission('users.edit') && (
  <RoleSelector 
    userId={user.id}
    currentRole={user.role}
    onRoleChange={handleRoleChange}
  />
)}
```

#### Design Tokens
- **Role badge colors:**
  - Super Admin: Red (#ef4444)
  - Admin: Orange (#f59e0b)
  - User: Blue (#3b82f6)
  - Read-Only: Gray (#6b7280)

#### Components
- `RoleBadge` — displays user role with color
- `PermissionPrompt` — shows message when access denied
- `RoleSelector` — dropdown to change user role (admin only)
- `UserList` — list of users with role column
- `AuditLog` — log of role changes

#### Backend Middleware
```typescript
function requirePermission(permission: string) {
  return async (request, reply) => {
    const user = request.user;
    if (!user.permissions.includes(permission)) {
      return reply.code(403).send({ 
        error: 'Insufficient permissions',
        required: permission 
      });
    }
  };
}
```

### Implementation Priority
**P2** — Important for multi-user environments and security.

### Related Issues
- #48: Feature: Role-Based Access Control (RBAC)
- #47: Phase 4: Settings & Guide pages
