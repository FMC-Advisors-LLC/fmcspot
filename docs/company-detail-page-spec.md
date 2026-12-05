# FMCSpot — Company Detail Page Spec

## Reference: HubSpot Company Detail UX

Based on the HubSpot screenshot provided, here's what we need to build for FMCSpot's company detail page.

---

## Layout Structure

### Three-Column Layout

```
┌─────────────────────────────────────────────────────────────────┐
│  Left Sidebar  │  Main Content Area  │  Right Sidebar          │
│  (280px)       │  (flexible)         │  (320px)                │
└─────────────────────────────────────────────────────────────────┘
```

---

## Left Sidebar — Company Profile

### Header Section
- **Company Logo** (circular, 64px)
- **Company Name** (large, bold)
- **Breadcrumb**: "Company" link back to list

### Navigation Tabs (Vertical)
- Overview (active state)
- Activity
- Notes
- Files
- Tasks

### Key Information Card
```
Website:        www.pelican-events.com
Industry:       Event Management
Location:       San Francisco, CA
Employees:      11-50
Revenue:        $1M-$5M
Founded:        2010
```

### Recent Interactions Badge
- Red notification badge showing count
- Links to activity timeline

---

## Main Content Area — Overview Tab

### Header
- **Title**: "Overview"
- **Subtitle**: "Company insights"

### Activity Timeline (Empty State)
- Magnifying glass icon
- Text: "No recent activity on this record."
- Should show activities when they exist

### Follow-up Card
- Label: "Follow-up"
- Date: "Dec 15, 2023"
- Button: "Create task" (primary action)

### Health Section
- Label: "Health"
- Button: "Calculate health" (for future AI feature)

---

## Right Sidebar — Related Records

### Contacts Section
- **Header**: "Contacts (5)" with red badge
- **List**: Contact cards showing:
  - Avatar (initials or photo)
  - Name
  - Email
  - Click to navigate to contact detail

### Deals Section
- **Header**: "Deals (0)"
- Empty state or list of deals

### Tickets Section
- **Header**: "Tickets (0)"
- For future support ticket integration

### Companies Section
- **Header**: "Companies (0)"
- For parent/child company relationships

---

## Data Requirements

### API Endpoints Needed

#### 1. Get Company Details
```
GET /api/companies/:id
Response: {
  id: string
  name: string
  domain: string
  industry: string
  size: string
  description: string
  location: string
  revenue: string
  founded: string
  logoUrl: string
  createdAt: string
  updatedAt: string
}
```

#### 2. Get Company Activities
```
GET /api/companies/:id/activities
Response: {
  data: [
    {
      id: string
      type: string
      subject: string
      timestamp: string
      userId: string
    }
  ]
}
```

#### 3. Get Company Contacts
```
GET /api/companies/:id/contacts
Response: {
  data: [
    {
      id: string
      firstName: string
      lastName: string
      email: string
      phone: string
    }
  ]
}
```

#### 4. Get Company Deals
```
GET /api/companies/:id/deals
Response: {
  data: [
    {
      id: string
      title: string
      amount: number
      stage: string
    }
  ]
}
```

---

## Component Structure

```
frontend/src/app/companies/[id]/page.tsx
├── CompanyLayout (3-column grid)
│   ├── CompanySidebar (left)
│   │   ├── CompanyHeader
│   │   ├── NavigationTabs
│   │   ├── KeyInformationCard
│   │   └── RecentInteractionsBadge
│   │
│   ├── CompanyMainContent (center)
│   │   ├── OverviewTab
│   │   │   ├── ActivityTimeline
│   │   │   ├── FollowUpCard
│   │   │   └── HealthSection
│   │   ├── ActivityTab
│   │   ├── NotesTab
│   │   ├── FilesTab
│   │   └── TasksTab
│   │
│   └── CompanyRightSidebar (right)
│       ├── ContactsSection
│       ├── DealsSection
│       ├── TicketsSection
│       └── CompaniesSection
```

---

## Styling Specifications

### Colors
- **Background**: #ffffff (white)
- **Sidebar backgrounds**: #f9fafb (light gray)
- **Text primary**: #111827 (dark gray)
- **Text secondary**: #6b7280 (medium gray)
- **Accent**: #3b82f6 (blue)
- **Badge red**: #ef4444
- **Border**: #e5e7eb

### Typography
- **Company name**: 24px, bold, #111827
- **Section headers**: 16px, semibold, #111827
- **Body text**: 14px, regular, #374151
- **Labels**: 12px, medium, #6b7280

### Spacing
- **Sidebar padding**: 24px
- **Card padding**: 16px
- **Section gaps**: 24px
- **List item gaps**: 12px

---

## Interactive Behaviors

### Tab Navigation
- Click tab → switch main content area
- Active tab has blue underline and bold text
- URL updates: `/companies/:id?tab=activity`

### Contact Cards
- Hover: slight lift effect (transform: translateY(-2px))
- Click: navigate to `/contacts/:id`
- Show avatar with initials if no photo

### Create Task Button
- Click: open task creation modal
- Pre-fill company field with current company
- On save: refresh activities timeline

### Calculate Health Button
- Disabled state (future feature)
- Tooltip: "AI-powered health score coming soon"

---

## Empty States

### No Activities
```
┌─────────────────────────────┐
│         🔍                  │
│  No recent activity on      │
│  this record.               │
│                             │
│  [Create Task] [Add Note]   │
└─────────────────────────────┘
```

### No Contacts
```
┌─────────────────────────────┐
│  No contacts linked to      │
│  this company.              │
│                             │
│  [+ Add Contact]            │
└─────────────────────────────┘
```

### No Deals
```
┌─────────────────────────────┐
│  No deals for this company. │
│                             │
│  [+ Create Deal]            │
└─────────────────────────────┘
```

---

## Mobile Responsive

### Breakpoint: < 1024px
- Collapse to single column
- Left sidebar becomes top header
- Right sidebar moves below main content
- Tabs become horizontal scrollable

### Breakpoint: < 768px
- All sections stack vertically
- Key information becomes collapsible accordion
- Contact list becomes horizontal scroll

---

## Implementation Priority

### Phase 1 (MVP)
- [ ] Basic 3-column layout
- [ ] Company profile sidebar with key info
- [ ] Overview tab with empty state
- [ ] Contacts section in right sidebar
- [ ] Navigation between tabs (placeholder content)

### Phase 2 (Enhanced)
- [ ] Activity timeline with real data
- [ ] Follow-up card with task creation
- [ ] Deals section with deal list
- [ ] Notes and Files tabs
- [ ] Tasks tab

### Phase 3 (Polish)
- [ ] Company logo upload
- [ ] Health score calculation
- [ ] Recent interactions badge
- [ ] Mobile responsive design
- [ ] Keyboard navigation

---

## API Integration Points

### Current Backend Routes
- ✅ `GET /api/companies/:id` — exists
- ❌ `GET /api/companies/:id/activities` — needs to be created
- ❌ `GET /api/companies/:id/contacts` — needs to be created
- ❌ `GET /api/companies/:id/deals` — needs to be created

### Frontend Data Fetching
```typescript
// Fetch company details
const company = await fetch(`/api/companies/${id}`)

// Fetch related contacts
const contacts = await fetch(`/api/companies/${id}/contacts`)

// Fetch related deals
const deals = await fetch(`/api/companies/${id}/deals`)

// Fetch activities
const activities = await fetch(`/api/companies/${id}/activities`)
```

---

## Success Criteria

- ✅ Company detail page loads with correct data
- ✅ All tabs are navigable
- ✅ Contacts section shows linked contacts
- ✅ Clicking contact navigates to contact detail
- ✅ Empty states display correctly
- ✅ Responsive on mobile/tablet
- ✅ Loading states shown during data fetch
- ✅ Error handling for failed API calls

---

## Estimated Effort

- **Phase 1 (MVP)**: 6-8 hours
- **Phase 2 (Enhanced)**: 8-10 hours
- **Phase 3 (Polish)**: 4-6 hours

**Total**: 18-24 hours

---

## Notes

This spec is based on the HubSpot company detail UX shown in the reference screenshot. The goal is to replicate the core functionality and layout while adapting it to FMCSpot's design system and existing components.

Key differences from HubSpot:
- Simpler color scheme (FMCSpot uses blue accent instead of HubSpot's orange)
- Fewer integrated features (no tickets, simplified health scoring)
- More focus on contacts and deals relationships