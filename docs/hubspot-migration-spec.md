# HubSpot → FMC Spot Migration Spec

## Overview
This spec defines the 1:1 schema mapping from HubSpot CRM to our PostgreSQL/Prisma schema for data migration.

## Source System
- **HubSpot Portal ID:** 245013393
- **HubSpot Instance:** app-na2.hubspot.com
- **Objects to Migrate:** Contacts, Companies, Deals, Tickets, Campaigns, Activities

## Target Schema Changes (Completed)

### Contact Model — New Fields
| HubSpot Field | Prisma Field | Type | Notes |
|---|---|---|---|
| lifecycleStage | `lifecycleStage` | String? | subscriber, lead, mql, sql, opportunity, customer, evangelist, other |
| leadStatus | `leadStatus` | String? | new, contacting, qualified, unqualified, other |
| preferredChannels | `preferredChannels` | String? | comma-separated or JSON array |
| favoriteContentTopics | `favoriteContentTopics` | String? | free-text or JSON array |
| ownerId | `ownerId` + `owner` relation | String? → User | Company owner assignment |
| HubSpot Record ID | `hubspotId` | String? @unique | For deduplication during migration |

### Company Model — New Fields
| HubSpot Field | Prisma Field | Type | Notes |
|---|---|---|---|
| lifecycleStage | `lifecycleStage` | String? | Same enum as Contact |
| leadStatus | `leadStatus` | String? | Same enum as Contact |
| city | `city` | String? | |
| countryRegion | `countryRegion` | String? | |
| phoneNumber | `phoneNumber` | String? | |
| ownerId | `ownerId` + `owner` relation | String? → User | |
| lastContactedAt | `lastContactedAt` | DateTime? | |
| lastActivityDate | `lastActivityDate` | DateTime? | |
| HubSpot Record ID | `hubspotId` | String? @unique | |

### Deal Model — Fixed & Extended
| HubSpot Field | Prisma Field | Type | Notes |
|---|---|---|---|
| closeDate (expected) | `closeDate` | DateTime? | **NEW** — was missing |
| closedAt (actual) | `closedAt` | DateTime? | Already existed |
| HubSpot Record ID | `hubspotId` | String? @unique | |
| notes relation | `notes` | Note[] | **FIXED** — was broken syntax |
| emails relation | `emails` | Email[] | **FIXED** |
| files relation | `files` | File[] | **FIXED** |
| tickets relation | `tickets` | Ticket[] | **NEW** |
| campaigns relation | `campaigns` | Campaign[] | **NEW** |

### Activity Model — New Field
| HubSpot Field | Prisma Field | Type | Notes |
|---|---|---|---|
| direction | `direction` | String? | inbound, outbound — matches HubSpot timeline split |

### CompanyContact — New Field
| HubSpot Field | Prisma Field | Type | Notes |
|---|---|---|---|
| associationLabel | `associationLabel` | String? | e.g. "Decision Maker", "Primary Contact" |

### New Models
| Model | Purpose | Key Fields |
|---|---|---|
| **Ticket** | HubSpot Tickets object | title, description, status, priority, contactId, dealId, companyId, hubspotId |
| **Campaign** | HubSpot Campaigns object | name, type, status, budget, startDate, endDate, hubspotId |
| **CampaignContact** | Many-to-many join | campaignId, contactId |

### User Model — New Relations
| Relation | Type | Notes |
|---|---|---|
| `ownedContacts` | Contact[] @relation("ContactOwner") | Contacts owned by this user |
| `ownedCompanies` | Company[] @relation("CompanyOwner") | Companies owned by this user |
| `campaigns` | Campaign[] | Campaigns created by this user |
| `tickets` | Ticket[] | Tickets assigned to this user |

## Migration Strategy

### Phase 1: Schema Migration
```bash
cd backend
npx prisma@5 migrate dev --name add_hubspot_fields
```

### Phase 2: Data Export from HubSpot
Use HubSpot API v3 to export:
- `GET /crm/v3/objects/contacts` — all contacts with properties
- `GET /crm/v3/objects/companies` — all companies with properties  
- `GET /crm/v3/objects/deals` — all deals with properties
- `GET /crm/v3/objects/tickets` — all tickets
- `GET /crm/v3/objects/campaigns` — all campaigns
- `GET /crm/v3/objects/engagements` — activities/interactions

### Phase 3: Transform & Load
1. Map HubSpot property names → Prisma field names
2. Convert HubSpot timestamps (ms epoch) → ISO DateTime
3. Map lifecycle stages and lead statuses to our enums
4. Resolve owner assignments (HubSpot owner email → our User.id)
5. Preserve `hubspotId` for deduplication and re-sync

### Phase 4: Validation
- Row count comparison per object type
- Spot-check 10% of records against HubSpot UI
- Verify all associations (contact↔company, deal↔contact, etc.)
- Check for orphaned records

## Field Mapping Reference

### Contact Properties
```
HubSpot Property          → Prisma Field
─────────────────────────────────────────
email                    → email
firstname                → firstName
lastname                 → lastName
phone                    → phone
lifecyclestage           → lifecycleStage
hs_lead_status           → leadStatus
preferred_channels       → preferredChannels
favorite_content_topics  → favoriteContentTopics
hubspot_owner_id         → ownerId (resolved to User.id)
createdate               → createdAt
lastmodifieddate         → updatedAt
```

### Company Properties
```
HubSpot Property          → Prisma Field
─────────────────────────────────────────
name                     → name
domain                   → domain
industry                 → industry
numberofemployees        → size
description              → description
city                     → city
country                  → countryRegion
phone                    → phoneNumber
lifecyclestage           → lifecycleStage
hs_lead_status           → leadStatus
hubspot_owner_id         → ownerId (resolved to User.id)
last_contacted_date      → lastContactedAt
last_activity_date       → lastActivityDate
createdate               → createdAt
lastmodifieddate         → updatedAt
```

### Deal Properties
```
HubSpot Property          → Prisma Field
─────────────────────────────────────────
name / dealname          → title
description              → description
amount                   → amount
currency                 → currency
dealstage                → stageId (mapped via Pipeline/Stage lookup)
pipeline                 → pipelineId (mapped via Pipeline lookup)
closedate                → closeDate
hs_date_entered_closedwon → closedAt
hubspot_owner_id         → userId (resolved to User.id)
createdate               → createdAt
lastmodifieddate         → updatedAt
```

## Known Gaps / Decisions Needed

1. **Custom Properties:** HubSpot allows unlimited custom properties. Our `properties Json?` field handles this, but we need a strategy for querying/filtering on custom fields.

2. **AI Insights (Health, Sentiment, Data Quality):** These are HubSpot-native features. We should store them in `properties` JSON or create a separate `Insight` model if they're important.

3. **Email/Conversation History:** HubSpot's email logging is deep. Our `Email` and `Conversation` models exist but may need additional fields for full fidelity.

4. **File Attachments:** HubSpot files have their own object type. Our `File` model exists but needs review for HubSpot file metadata.

5. **User Mapping:** HubSpot owners are identified by email. We need a mapping table or import users first before migrating records.

6. **Deduplication:** Use `hubspotId` as the natural key. If a record already exists (by email/domain), update rather than insert.

## Next Steps
1. ✅ Schema updated with all missing fields
2. ⬜ Run `prisma migrate dev` to create migration
3. ⬜ Build HubSpot API export script
4. ⬜ Build transform/load script
5. ⬜ Test with small batch (10 records)
6. ⬜ Full migration with validation