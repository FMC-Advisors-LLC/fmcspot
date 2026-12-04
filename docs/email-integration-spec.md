# FMCSpot Email Integration — Feature Spec

## Overview

Build email integration for FMCSpot CRM, allowing users to connect their email accounts (Google, Microsoft) and sync contacts/conversations automatically. This feature is based on HubSpot's email integration patterns.

## User Stories

### As a CRM user
- I want to connect my email account so contacts are automatically added
- I want to see email history on contact records
- I want to track email engagement (opens, clicks)
- I want to disconnect my email account and delete all data

### As a sales rep
- I want to see all email interactions with a contact in one place
- I want to know when a contact opened my email
- I want to log emails automatically without manual entry

## Design Reference (HubSpot)

### Connection Page
**Header:** "Connect your email to sync all your contacts and conversations"

**Value Proposition:**
"HubSpot uses this connection to organize communication history and enrich profiles with accurate job titles, locations, and more."

**Visual Flow (3 steps):**
1. **Connecting with Google** — OAuth authorization
2. **Contacts and Companies are automatically added** — Auto-sync
3. **Every interaction is categorized and organized** — Timeline view

**Security Note:** "Your data is secure – only you can read emails"

**CTAs:**
- Primary: "Continue with Google" (large button)
- Secondary: "Skip, for now" (text link)

### Contact Detail Page
- Email timeline showing all interactions
- Email engagement metrics (opens, clicks)
- Quick actions (reply, forward)

## Technical Architecture

### Database Schema

```prisma
model EmailConnection {
  id           String   @id @default(uuid())
  userId       String
  provider     String   // 'google' | 'microsoft'
  email        String
  accessToken  String   // encrypted at rest
  refreshToken String   // encrypted at rest
  expiresAt    DateTime
  scopes       String[] // granted OAuth scopes
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt
  user         User     @relation(fields: [userId], references: [id])
  
  @@unique([userId, provider])
  @@index([userId])
}

model EmailMessage {
  id           String   @id @default(uuid())
  connectionId String
  contactId    String?
  threadId     String
  messageId    String
  subject      String
  snippet      String
  from         String
  to           String[]
  cc           String[]
  bcc          String[]
  date         DateTime
  direction    String   // 'inbound' | 'outbound'
  hasAttachments Boolean @default(false)
  labels       String[]
  createdAt    DateTime @default(now())
  
  connection   EmailConnection @relation(fields: [connectionId], references: [id])
  contact      Contact?        @relation(fields: [contactId], references: [id])
  
  @@index([connectionId])
  @@index([contactId])
  @@index([threadId])
}

model EmailSync {
  id           String   @id @default(uuid())
  connectionId String
  status       String   // 'pending' | 'in_progress' | 'completed' | 'failed'
  lastSyncAt   DateTime?
  syncToken    String?  // provider-specific sync token
  error        String?
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt
  
  connection   EmailConnection @relation(fields: [connectionId], references: [id])
  
  @@index([connectionId])
}
```

### Backend API Routes

#### Connection Management
- `GET /api/email/connections` — List user's email connections
- `POST /api/email/connect/google` — Initiate Google OAuth
- `POST /api/email/connect/microsoft` — Initiate Microsoft OAuth
- `GET /api/email/callback/google` — Google OAuth callback
- `GET /api/email/callback/microsoft` — Microsoft OAuth callback
- `DELETE /api/email/connections/:id` — Disconnect email account

#### Sync Management
- `POST /api/email/sync` — Trigger manual sync
- `GET /api/email/sync/status` — Get sync status
- `POST /api/email/sync/webhook` — Handle provider webhooks

#### Email Data
- `GET /api/email/messages` — Fetch email history (filtered by contact, date, etc.)
- `GET /api/email/messages/:id` — Get single email message
- `GET /api/email/contacts/:contactId/messages` — Get emails for a contact

### Frontend Pages

#### `/settings/email`
- Connection status cards (Google, Microsoft)
- Connect/disconnect buttons
- Sync status indicator
- Last sync time
- Error messages

#### Contact Detail Page (updated)
- Email timeline tab
- Email engagement metrics
- Quick actions (reply, forward)

### Background Jobs

#### Periodic Sync
- Run every 15 minutes
- Fetch new emails from connected accounts
- Update contact records
- Handle rate limits

#### Webhook Handlers
- Google Pub/Sub for real-time updates
- Microsoft Graph webhooks
- Validate signatures
- Process events

## OAuth Scopes

### Google
- `https://www.googleapis.com/auth/gmail.readonly` — Read emails
- `https://www.googleapis.com/auth/contacts.readonly` — Read contacts
- `https://www.googleapis.com/auth/userinfo.email` — User email
- `https://www.googleapis.com/auth/userinfo.profile` — User profile

### Microsoft
- `Mail.Read` — Read emails
- `Contacts.Read` — Read contacts
- `User.Read` — User profile
- `offline_access` — Refresh token

## Security Requirements

### Token Storage
- Encrypt tokens using AES-256-GCM
- Store encryption key in environment variable
- Never log tokens
- Never expose tokens to frontend

### OAuth Flow
- Use PKCE for authorization code flow
- Validate redirect URIs
- Implement CSRF protection
- Rate limit connection attempts (5 per hour)

### Data Privacy
- Only request necessary scopes
- Allow users to disconnect and delete data
- Provide data export option
- Comply with GDPR/CCPA
- Clear privacy policy

### API Security
- HTTPS only
- Validate all webhook signatures
- Rate limit sync requests
- Sanitize all inputs

## Sync Logic

### Contact Matching
1. Fetch contacts from email provider
2. Match by email address (case-insensitive)
3. If match found: update contact info
4. If no match: create new contact
5. Update last contact date

### Email Import
1. Fetch emails from provider (using sync token)
2. Match emails to contacts by email address
3. Store email metadata (subject, date, participants)
4. Link emails to contact records
5. Update sync token

### Conflict Resolution
- Provider data takes precedence for email-related fields
- User edits take precedence for custom fields
- Log conflicts for review

## Performance Considerations

### Rate Limits
- Google: 1 billion queries/day, 100 queries/100s/user
- Microsoft: 10,000 requests/minute per app

### Optimization
- Use incremental sync (sync tokens)
- Batch API requests
- Cache contact matches
- Implement exponential backoff

### Monitoring
- Track sync duration
- Monitor API errors
- Alert on failures
- Log sync metrics

## Error Handling

### Common Errors
- `TOKEN_EXPIRED` — Refresh token and retry
- `RATE_LIMITED` — Backoff and retry
- `INVALID_GRANT` — Reconnect required
- `NETWORK_ERROR` — Retry with backoff

### User Experience
- Show clear error messages
- Provide retry options
- Log errors for debugging
- Notify users of persistent failures

## Testing Strategy

### Unit Tests
- OAuth flow
- Token encryption/decryption
- Contact matching logic
- Sync logic

### Integration Tests
- Google OAuth flow
- Microsoft OAuth flow
- Email import
- Webhook handling

### E2E Tests
- Connect email account
- Sync contacts
- View email timeline
- Disconnect email account

## Deployment Checklist

- [ ] Set up Google Cloud Console project
- [ ] Configure OAuth credentials
- [ ] Set up Azure AD app registration
- [ ] Configure webhook endpoints
- [ ] Set up encryption key
- [ ] Configure rate limits
- [ ] Set up monitoring
- [ ] Test OAuth flows
- [ ] Test sync logic
- [ ] Update privacy policy
- [ ] Document setup process

## Future Enhancements

### Phase 2
- Email tracking (opens, clicks)
- Email templates
- Email sequences
- Send email from CRM

### Phase 3
- AI-powered email insights
- Sentiment analysis
- Email categorization
- Smart contact suggestions

## Priority
**High** — Core CRM feature that drives engagement and data quality

## Estimated Effort
- Phase 1 (Connection): 3-5 days
- Phase 2 (Contact Sync): 3-4 days
- Phase 3 (Email History): 4-5 days
- Phase 4 (Email Tracking): 2-3 days
- **Total: 12-17 days**

## Dependencies
- Google Cloud Console project with OAuth credentials
- Azure AD app registration
- Encryption library (crypto-js or libsodium)
- Background job scheduler (Bull, Agenda)
- Webhook infrastructure

## Related Issues
- #37: Email integration with Google/Microsoft OAuth
- #38: Email integration — build connection page and backend