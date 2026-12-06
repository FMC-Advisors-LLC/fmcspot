# FMC Spot UX Spec — Page-by-Page (HubSpot-Matched)

## Design Tokens
```
--bg: #f5f6fa
--surface: #ffffff
--text: #33475b
--text-muted: #7c98b6
--accent: #ff7a59 (HubSpot orange)
--accent-2: #00bda5 (HubSpot teal)
--border: #eaf0f6
--radius: 8px
--shadow: 0 1px 3px rgba(45,58,71,0.1)
```

---

## Page 1: Contacts List (`/contacts`)

### Layout
- **Header bar**: "Contacts" title + "Add contacts" primary button
- **View tabs**: All contacts | Newsletter subscribers | Unsubscribed | All customers
- **Toolbar row**: Search box | Filter dropdown | Sort by | Table/Board toggle | Export button
- **Table columns**: Checkbox | Name (link) | Email (link) | Phone | Lead Status (badge) | Lifecycle Stage (badge) | Company | Create Date | Actions (⋯)
- **Per-row**: Checkbox, name links to detail, email as mailto:, phone as tel:, badges for status fields, ⋯ context menu
- **Pagination**: "X per page" selector, page numbers, prev/next
- **Empty state**: Illustration + "No contacts yet" + CTA

### Data Fields Used
- `firstName`, `lastName` → Name column
- `email` → Email column (mailto link)
- `phone` → Phone column (tel link)
- `leadStatus` → Badge (color-coded: new=blue, contacting=yellow, qualified=green, unqualified=gray)
- `lifecycleStage` → Badge (subscriber=gray, lead=blue, mql=light-blue, sql=orange, customer=green)
- `company` → Company name text
- `createdAt` → Create Date (formatted)

### Interactions
- Click name → navigate to `/contacts/[id]`
- Search filters by name/email/phone
- Filter dropdown: Lifecycle Stage, Lead Status, Owner
- Sort: by Name, Create Date, Last Activity
- Select all / bulk actions bar appears when checkboxes selected
- Export button downloads CSV

---

## Page 2: Contact Detail (`/contacts/[id]`)

### Layout
- **Header**: Avatar + Full Name + Email below | Action buttons row: Note, Email, Call, Task, Meeting | ⋯ more menu
- **Left panel (Key Information)**:
  - Lifecycle Stage (editable dropdown)
  - Lead Status (editable dropdown)
  - Company (linked)
  - Phone
  - Preferred Channels
  - Create Date
  - Last Activity Date
  - Owner
- **Right panel (tabs)**:
  - **Overview**: Summary cards, recent notes
  - **Activities**: Timeline with Inbound/Outbound split, filterable by type
  - **Deals**: Associated deals list with stage/amount
  - **Files**: Attached files
- **AI Insights section** (if available): Health score, Sentiment, Data quality

### Data Fields Used
- All Contact fields + associated Activities, Deals, Notes

---

## Page 3: Companies List (`/companies`)

### Layout
- **Header bar**: "Companies" title + "Create company" primary button
- **Toolbar row**: Search | Filter | Sort | Table/Board toggle | Export
- **Table columns**: Checkbox | Company Name (link) | Domain | Industry | City | Lifecycle Stage (badge) | Lead Status (badge) | Owner | Last Activity | Actions (⋯)
- **Pagination**: Same pattern as contacts

### Data Fields Used
- `name` → Company Name (link to detail)
- `domain` → Domain text
- `industry` → Industry text
- `city` → City
- `lifecycleStage` → Badge
- `leadStatus` → Badge
- `owner` → Owner name
- `lastActivityDate` → Last Activity (relative time)

---

## Page 4: Company Detail (`/companies/[id]`)

### Layout
- **Header**: Company Name + Domain | Action buttons: Note, Email, Call, Task, Meeting | ⋯ more
- **Left panel (Key Information)**:
  - Company Owner
  - City
  - Lifecycle Stage
  - Lead Status
  - Industry
  - Last Contacted
  - Phone Number
  - Domain
- **Right panel (tabs)**:
  - **Overview**: Description, key stats
  - **Contacts**: Associated contacts table with Primary badge
  - **Deals**: Associated deals
  - **Activities**: Timeline
  - **Tickets**: Associated tickets

---

## Page 5: Deals List (`/deals`)

### Layout
- **Header**: "Deals" + "Create deal" button
- **Pipeline view toggle**: Table | Kanban board
- **Table columns**: Checkbox | Deal Name (link) | Amount | Currency | Stage (badge) | Close Date | Contact | Company | Owner | Actions
- **Kanban**: Columns = Pipeline stages, cards = deals with name/amount/contact

### Data Fields Used
- `title`, `amount`, `currency`, `stage.name`, `closeDate`, `contact.name`, `company.name`, `owner.name`

---

## Page 6: Dashboard (`/dashboard`)

### Layout
- **Top stats row**: Total Contacts | Total Companies | Open Deals | Pipeline Value
- **Recent Activity feed**: Last 10 activities with type icon, subject, time
- **Deals by Stage**: Simple bar or list showing deal count per stage
- **Quick Actions**: Add Contact | Create Company | Log Activity

---

## Shared Components

### Badge Component
```tsx
<Badge color={statusColor}>{label}</Badge>
```
Colors: blue (new/lead), yellow (contacting), green (qualified/customer), gray (unqualified/other), orange (sql/opportunity)

### Table Component
- Sticky header
- Hover highlight rows
- Checkbox selection
- Sortable columns (click header)
- Responsive: horizontal scroll on mobile

### Pagination Component
- "X per page" dropdown (10, 25, 50, 100)
- Page number buttons
- Prev/Next arrows
- "Showing X-Y of Z" text

### Empty State
- Centered illustration/icon
- Heading + description
- Primary CTA button

### Loading State
- Skeleton rows for tables
- Spinner for detail pages