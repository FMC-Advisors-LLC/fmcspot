/**
 * HubSpot → FMC Spot Transform & Load Script
 * 
 * Reads exported HubSpot JSON files and transforms them into our Prisma schema format.
 * Outputs SQL-compatible insert statements or uses Prisma client directly.
 * 
 * Usage:
 *   npx ts-node src/scripts/hubspot-import.ts
 * 
 * Prerequisites:
 *   1. Run hubspot-export.ts first to generate JSON files in exports/hubspot/
 *   2. Ensure database is running and schema is migrated
 */

import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const prisma = new PrismaClient();
const INPUT_DIR = path.join(__dirname, '../../exports/hubspot');

interface HubSpotRecord {
  id: string;
  properties: Record<string, string>;
  createdAt?: string;
  updatedAt?: string;
}

interface UserMapping {
  hubspotOwnerId: string;
  userId: string;
}

class HubSpotImporter {
  private userMappings: Map<string, string> = new Map();
  private defaultUserId: string | null = null;
  private stats = {
    contacts: { imported: 0, skipped: 0, errors: 0 },
    companies: { imported: 0, skipped: 0, errors: 0 },
    deals: { imported: 0, skipped: 0, errors: 0 },
    tickets: { imported: 0, skipped: 0, errors: 0 },
    campaigns: { imported: 0, skipped: 0, errors: 0 },
    activities: { imported: 0, skipped: 0, errors: 0 },
  };

  constructor() {
    // loadUserMappings is now async, called in importAll()
  }

  /**
   * Load user mappings from HubSpot owner IDs to our User IDs.
   * If no users exist, creates a default migration user.
   */
  private async loadUserMappings(): Promise<void> {
    console.log('Loading user mappings...');
    
    // Check if any users exist
    const userCount = await prisma.user.count();
    if (userCount === 0) {
      console.log('No users found. Creating default migration user...');
      const defaultUser = await prisma.user.create({
        data: {
          email: 'migration@fmcspot.local',
          name: 'Migration User',
          role: 'admin',
          password: 'migration-placeholder-not-used',
        },
      });
      console.log(`Created default user: ${defaultUser.id}`);
      this.defaultUserId = defaultUser.id;
    } else {
      // Map first user as default for unmapped owners
      const firstUser = await prisma.user.findFirst();
      if (firstUser) {
        this.defaultUserId = firstUser.id;
      }
    }
    
    // TODO: Load specific mappings from a file or database if available
    // For now, all HubSpot owners map to the default user
    console.log(`Default user ID: ${this.defaultUserId || 'none'}`);
  }

  /**
   * Resolve HubSpot owner ID to our User ID.
   * Falls back to defaultUserId if no mapping exists.
   */
  private resolveUserId(hubspotOwnerId: string | undefined): string {
    if (!hubspotOwnerId) return this.defaultUserId || '';
    return this.userMappings.get(hubspotOwnerId) || this.defaultUserId || '';
  }

  /**
   * Parse HubSpot timestamp (ISO string or ms epoch) to Date
   */
  private parseTimestamp(ts: string | undefined): Date | null {
    if (!ts) return null;
    const date = new Date(ts);
    return isNaN(date.getTime()) ? null : date;
  }

  /**
   * Parse HubSpot amount (string) to Decimal
   */
  private parseAmount(amount: string | undefined): number | null {
    if (!amount) return null;
    const num = parseFloat(amount);
    return isNaN(num) ? null : num;
  }

  private loadJson<T>(filename: string): T[] {
    const filepath = path.join(INPUT_DIR, filename);
    if (!fs.existsSync(filepath)) {
      console.warn(`Warning: ${filename} not found, skipping`);
      return [];
    }
    const content = fs.readFileSync(filepath, 'utf-8');
    return JSON.parse(content) as T[];
  }

  async importContacts(): Promise<void> {
    console.log('\n=== Importing Contacts ===');
    const contacts = this.loadJson<HubSpotRecord>('contacts.json');

    for (const record of contacts) {
      try {
        const props = record.properties;
        const email = props.email || null;

        // Skip if no email (required unique field)
        if (!email) {
          this.stats.contacts.skipped++;
          continue;
        }

        // Check if already exists
        const existing = await prisma.contact.findUnique({ where: { email } });
        if (existing) {
          this.stats.contacts.skipped++;
          continue;
        }

        await prisma.contact.create({
          data: {
            userId: this.resolveUserId(props.hubspot_owner_id) || 'default-user-id', // TODO: fix this
            email,
            firstName: props.firstname || null,
            lastName: props.lastname || null,
            phone: props.phone || null,
            company: props.company || null,
            lifecycleStage: props.lifecyclestage || null,
            leadStatus: props['hs_lead_status'] || null,
            preferredChannels: props.preferred_channels || null,
            favoriteContentTopics: props.favorite_content_topics || null,
            ownerId: this.resolveUserId(props.hubspot_owner_id),
            hubspotId: record.id,
            properties: props,
            createdAt: this.parseTimestamp(props.createdate) || new Date(),
            updatedAt: this.parseTimestamp(props.lastmodifieddate) || new Date(),
          },
        });

        this.stats.contacts.imported++;
      } catch (error) {
        console.error(`Error importing contact ${record.id}:`, error);
        this.stats.contacts.errors++;
      }
    }

    console.log(`Contacts: ${this.stats.contacts.imported} imported, ${this.stats.contacts.skipped} skipped, ${this.stats.contacts.errors} errors`);
  }

  async importCompanies(): Promise<void> {
    console.log('\n=== Importing Companies ===');
    const companies = this.loadJson<HubSpotRecord>('companies.json');

    for (const record of companies) {
      try {
        const props = record.properties;
        const name = props.name;

        if (!name) {
          this.stats.companies.skipped++;
          continue;
        }

        // Check if already exists by domain or name
        const existing = props.domain
          ? await prisma.company.findUnique({ where: { domain: props.domain } })
          : null;

        if (existing) {
          this.stats.companies.skipped++;
          continue;
        }

        await prisma.company.create({
          data: {
            userId: this.resolveUserId(props.hubspot_owner_id) || 'default-user-id',
            name,
            domain: props.domain || null,
            industry: props.industry || null,
            size: props.numberofemployees || null,
            description: props.description || null,
            city: props.city || null,
            countryRegion: props.country || null,
            phoneNumber: props.phone || null,
            lifecycleStage: props.lifecyclestage || null,
            leadStatus: props['hs_lead_status'] || null,
            ownerId: this.resolveUserId(props.hubspot_owner_id),
            lastContactedAt: this.parseTimestamp(props.last_contacted_date),
            lastActivityDate: this.parseTimestamp(props.last_activity_date),
            hubspotId: record.id,
            properties: props,
            createdAt: this.parseTimestamp(props.createdate) || new Date(),
            updatedAt: this.parseTimestamp(props.lastmodifieddate) || new Date(),
          },
        });

        this.stats.companies.imported++;
      } catch (error) {
        console.error(`Error importing company ${record.id}:`, error);
        this.stats.companies.errors++;
      }
    }

    console.log(`Companies: ${this.stats.companies.imported} imported, ${this.stats.companies.skipped} skipped, ${this.stats.companies.errors} errors`);
  }

  async importDeals(): Promise<void> {
    console.log('\n=== Importing Deals ===');
    const deals = this.loadJson<HubSpotRecord>('deals.json');

    // TODO: Map HubSpot pipeline/stage IDs to our Pipeline/Stage IDs
    // This requires knowing the mapping beforehand
    const defaultPipelineId = 'default-pipeline-id'; // TODO: resolve
    const defaultStageId = 'default-stage-id'; // TODO: resolve

    for (const record of deals) {
      try {
        const props = record.properties;
        const title = props.name || props.dealname;

        if (!title) {
          this.stats.deals.skipped++;
          continue;
        }

        await prisma.deal.create({
          data: {
            userId: this.resolveUserId(props.hubspot_owner_id) || 'default-user-id',
            title,
            description: props.description || null,
            amount: this.parseAmount(props.amount),
            currency: props.currency || 'USD',
            stageId: defaultStageId, // TODO: map from props.dealstage
            pipelineId: defaultPipelineId, // TODO: map from props.pipeline
            contactId: null, // TODO: resolve from associations
            companyId: null, // TODO: resolve from associations
            closeDate: this.parseTimestamp(props.closedate),
            closedAt: this.parseTimestamp(props.hs_date_entered_closedwon),
            hubspotId: record.id,
            properties: props,
            createdAt: this.parseTimestamp(props.createdate) || new Date(),
            updatedAt: this.parseTimestamp(props.lastmodifieddate) || new Date(),
          },
        });

        this.stats.deals.imported++;
      } catch (error) {
        console.error(`Error importing deal ${record.id}:`, error);
        this.stats.deals.errors++;
      }
    }

    console.log(`Deals: ${this.stats.deals.imported} imported, ${this.stats.deals.skipped} skipped, ${this.stats.deals.errors} errors`);
  }

  async importTickets(): Promise<void> {
    console.log('\n=== Importing Tickets ===');
    const tickets = this.loadJson<HubSpotRecord>('tickets.json');

    for (const record of tickets) {
      try {
        const props = record.properties;
        const title = props.subject;

        if (!title) {
          this.stats.tickets.skipped++;
          continue;
        }

        await prisma.ticket.create({
          data: {
            userId: this.resolveUserId(props.hubspot_owner_id) || 'default-user-id',
            title,
            description: props.description || null,
            status: props.status || 'open',
            priority: props.priority || 'medium',
            contactId: null, // TODO: resolve from associations
            dealId: null, // TODO: resolve from associations
            companyId: null, // TODO: resolve from associations
            hubspotId: record.id,
            properties: props,
            createdAt: this.parseTimestamp(props.createdate) || new Date(),
            updatedAt: this.parseTimestamp(props.lastmodifieddate) || new Date(),
          },
        });

        this.stats.tickets.imported++;
      } catch (error) {
        console.error(`Error importing ticket ${record.id}:`, error);
        this.stats.tickets.errors++;
      }
    }

    console.log(`Tickets: ${this.stats.tickets.imported} imported, ${this.stats.tickets.skipped} skipped, ${this.stats.tickets.errors} errors`);
  }

  async importCampaigns(): Promise<void> {
    console.log('\n=== Importing Campaigns ===');
    const campaigns = this.loadJson<HubSpotRecord>('campaigns.json');

    for (const record of campaigns) {
      try {
        const props = record.properties;
        const name = props.name;

        if (!name) {
          this.stats.campaigns.skipped++;
          continue;
        }

        await prisma.campaign.create({
          data: {
            userId: 'default-user-id', // TODO: resolve owner
            name,
            type: props.type || null,
            status: props.status || 'active',
            budget: this.parseAmount(props.budget),
            startDate: this.parseTimestamp(props.start_date),
            endDate: this.parseTimestamp(props.end_date),
            hubspotId: record.id,
            properties: props,
            createdAt: this.parseTimestamp(props.createdate) || new Date(),
            updatedAt: this.parseTimestamp(props.lastmodifieddate) || new Date(),
          },
        });

        this.stats.campaigns.imported++;
      } catch (error) {
        console.error(`Error importing campaign ${record.id}:`, error);
        this.stats.campaigns.errors++;
      }
    }

    console.log(`Campaigns: ${this.stats.campaigns.imported} imported, ${this.stats.campaigns.skipped} skipped, ${this.stats.campaigns.errors} errors`);
  }

  async importAll(): Promise<void> {
    console.log('Starting HubSpot import...\n');

    await this.loadUserMappings();

    await this.importContacts();
    await this.importCompanies();
    await this.importDeals();
    await this.importTickets();
    await this.importCampaigns();

    console.log('\n=== Import Summary ===');
    console.log(JSON.stringify(this.stats, null, 2));
    console.log('\nImport complete!');
  }
}

// Main execution
async function main() {
  const importer = new HubSpotImporter();

  try {
    await importer.importAll();
  } catch (error) {
    console.error('Import failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();