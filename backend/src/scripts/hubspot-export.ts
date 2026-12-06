/**
 * HubSpot CRM Export Script
 * 
 * Exports all objects from HubSpot CRM via API v3 and saves them as JSON files.
 * 
 * Usage:
 *   HUBSPOT_TOKEN=pat-xxx npx ts-node src/scripts/hubspot-export.ts
 * 
 * Or set HUBSPOT_TOKEN in backend/.env
 */

import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const HUBSPOT_BASE_URL = 'https://api.hubapi.com';
const OUTPUT_DIR = path.join(__dirname, '../../exports/hubspot');

interface HubSpotObject {
  id: string;
  properties: Record<string, string>;
  createdAt?: string;
  updatedAt?: string;
  associations?: Record<string, unknown>;
}

interface HubSpotListResponse<T> {
  results: T[];
  paging?: {
    next?: {
      page: {
        token: string;
      };
    };
  };
}

class HubSpotExporter {
  private token: string;
  private baseUrl: string;

  constructor(token: string) {
    this.token = token;
    this.baseUrl = HUBSPOT_BASE_URL;
  }

  private async request<T>(endpoint: string, params: Record<string, string> = {}): Promise<HubSpotListResponse<T>> {
    const url = new URL(`${this.baseUrl}${endpoint}`);
    Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));

    const response = await fetch(url.toString(), {
      headers: {
        'Authorization': `Bearer ${this.token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`HubSpot API error ${response.status}: ${text}`);
    }

    return response.json() as Promise<HubSpotListResponse<T>>;
  }

  private async exportAllObjects<T>(objectType: string, properties: string[]): Promise<T[]> {
    const allResults: T[] = [];
    let after: string | undefined;

    console.log(`Exporting ${objectType}...`);

    do {
      const params: Record<string, string> = {
        limit: '100',
        properties: properties.join(','),
      };
      if (after) {
        params.after = after;
      }

      const response = await this.request<T>(`/crm/v3/objects/${objectType}`, params);
      allResults.push(...response.results);
      after = response.paging?.next?.page?.token;

      console.log(`  Fetched ${allResults.length} ${objectType} records...`);
    } while (after);

    console.log(`  Total ${objectType}: ${allResults.length}`);
    return allResults;
  }

  async exportContacts(): Promise<void> {
    const properties = [
      'email', 'firstname', 'lastname', 'phone', 'company',
      'lifecyclestage', 'hs_lead_status', 'preferred_channels',
      'favorite_content_topics', 'hubspot_owner_id',
      'createdate', 'lastmodifieddate',
    ];
    const contacts = await this.exportAllObjects<HubSpotObject>('contacts', properties);
    this.saveToFile('contacts.json', contacts);
  }

  async exportCompanies(): Promise<void> {
    const properties = [
      'name', 'domain', 'industry', 'numberofemployees', 'description',
      'city', 'country', 'phone',
      'lifecyclestage', 'hs_lead_status', 'hubspot_owner_id',
      'last_contacted_date', 'last_activity_date',
      'createdate', 'lastmodifieddate',
    ];
    const companies = await this.exportAllObjects<HubSpotObject>('companies', properties);
    this.saveToFile('companies.json', companies);
  }

  async exportDeals(): Promise<void> {
    const properties = [
      'name', 'dealname', 'description', 'amount', 'currency',
      'dealstage', 'pipeline', 'closedate', 'hs_date_entered_closedwon',
      'hubspot_owner_id', 'createdate', 'lastmodifieddate',
    ];
    const deals = await this.exportAllObjects<HubSpotObject>('deals', properties);
    this.saveToFile('deals.json', deals);
  }

  async exportTickets(): Promise<void> {
    const properties = [
      'subject', 'description', 'priority', 'status',
      'hubspot_owner_id', 'createdate', 'lastmodifieddate',
    ];
    const tickets = await this.exportAllObjects<HubSpotObject>('tickets', properties);
    this.saveToFile('tickets.json', tickets);
  }

  async exportCampaigns(): Promise<void> {
    const properties = [
      'name', 'type', 'status', 'budget',
      'start_date', 'end_date',
      'createdate', 'lastmodifieddate',
    ];
    const campaigns = await this.exportAllObjects<HubSpotObject>('campaigns', properties);
    this.saveToFile('campaigns.json', campaigns);
  }

  async exportEngagements(): Promise<void> {
    // Engagements are activities (calls, emails, meetings, notes, tasks)
    const types = ['CALL', 'EMAIL', 'MEETING', 'NOTE', 'TASK'];
    const allEngagements: HubSpotObject[] = [];

    for (const type of types) {
      console.log(`Exporting engagements of type ${type}...`);
      try {
        const properties = [
          'hs_timestamp', 'hs_engagement_type', 'subject', 'body',
          'hubspot_owner_id', 'createdate', 'lastmodifieddate',
          'direction', // inbound/outbound for calls/emails
        ];
        const engagements = await this.exportAllObjects<HubSpotObject>(`engagements/${type.toLowerCase()}`, properties);
        allEngagements.push(...engagements);
      } catch (e) {
        console.log(`  Skipping ${type}: ${(e as Error).message}`);
      }
    }

    this.saveToFile('engagements.json', allEngagements);
  }

  async exportAssociations(): Promise<void> {
    // Export contact-company associations
    console.log('Exporting contact-company associations...');
    const associations: Array<{ contactId: string; companyId: string; label?: string }> = [];

    // This would require iterating through contacts and getting their associations
    // For now, we'll skip this as it requires additional API calls per record
    console.log('  Skipping associations (requires per-record API calls)');
    this.saveToFile('associations.json', associations);
  }

  private saveToFile(filename: string, data: unknown): void {
    if (!fs.existsSync(OUTPUT_DIR)) {
      fs.mkdirSync(OUTPUT_DIR, { recursive: true });
    }
    const filepath = path.join(OUTPUT_DIR, filename);
    fs.writeFileSync(filepath, JSON.stringify(data, null, 2));
    console.log(`  Saved to ${filepath}`);
  }

  async exportAll(): Promise<void> {
    console.log('Starting HubSpot export...\n');

    await this.exportContacts();
    await this.exportCompanies();
    await this.exportDeals();
    await this.exportTickets();
    try {
      await this.exportCampaigns();
    } catch (e) {
      console.log('Skipping campaigns (missing scope):', (e as Error).message);
    }
    try {
      await this.exportEngagements();
    } catch (e) {
      console.log('Skipping engagements (missing scope):', (e as Error).message);
    }

    console.log('\nExport complete!');
    console.log(`Files saved to: ${OUTPUT_DIR}`);
  }
}

// Main execution
async function main() {
  const token = process.env.HUBSPOT_TOKEN;

  if (!token) {
    console.error('Error: HUBSPOT_TOKEN environment variable is required');
    console.error('Get a Private App token from: https://app.hubspot.com/private-apps');
    console.error('Required scopes: crm.objects.read');
    process.exit(1);
  }

  const exporter = new HubSpotExporter(token);

  try {
    await exporter.exportAll();
  } catch (error) {
    console.error('Export failed:', error);
    process.exit(1);
  }
}

main();