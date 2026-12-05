import { FastifyInstance } from "fastify";
import { Client } from "@microsoft/microsoft-graph-client";

// OAuth 2.0 configuration for Microsoft Graph API
const TENANT_ID = process.env.AZURE_TENANT_ID || "common";
const CLIENT_ID = process.env.AZURE_CLIENT_ID || "";
const CLIENT_SECRET = process.env.AZURE_CLIENT_SECRET || "";
const REDIRECT_URI = process.env.AZURE_REDIRECT_URI || "http://localhost:8500/api/email/auth/callback";

const SCOPES = [
  "User.Read",
  "Mail.Read",
  "Mail.Send",
  "Mail.ReadWrite",
  "MailboxSettings.Read",
  "offline_access",
];

const AUTHORITY = `https://login.microsoftonline.com/${TENANT_ID}`;

export interface EmailAccount {
  id: string;
  userId: string;
  email: string;
  displayName: string;
  accessToken: string;
  refreshToken: string;
  expiresAt: Date;
  isActive: boolean;
}

export interface EmailMessage {
  id: string;
  subject: string;
  body: string;
  bodyPreview: string;
  from: {
    emailAddress: {
      address: string;
      name: string;
    };
  };
  toRecipients: Array<{
    emailAddress: {
      address: string;
      name: string;
    };
  }>;
  receivedDateTime: string;
  hasAttachments: boolean;
  isRead: boolean;
}

export interface EmailFolder {
  id: string;
  displayName: string;
  unreadItemCount: number;
  totalItemCount: number;
}

/**
 * Get OAuth authorization URL
 */
export function getAuthUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    response_type: "code",
    redirect_uri: REDIRECT_URI,
    scope: SCOPES.join(" "),
    state: state,
    response_mode: "query",
  });

  return `${AUTHORITY}/oauth2/v2.0/authorize?${params.toString()}`;
}

/**
 * Exchange authorization code for access token
 */
export async function exchangeCodeForToken(code: string): Promise<{
  access_token: string;
  refresh_token: string;
  expires_in: number;
}> {
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    client_secret: CLIENT_SECRET,
    code: code,
    redirect_uri: REDIRECT_URI,
    grant_type: "authorization_code",
    scope: SCOPES.join(" "),
  });

  const response = await fetch(`${AUTHORITY}/oauth2/v2.0/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params.toString(),
  });

  if (!response.ok) {
    throw new Error(`Token exchange failed: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Refresh access token using refresh token
 */
export async function refreshAccessToken(refreshToken: string): Promise<{
  access_token: string;
  expires_in: number;
}> {
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    client_secret: CLIENT_SECRET,
    refresh_token: refreshToken,
    grant_type: "refresh_token",
    scope: SCOPES.join(" "),
  });

  const response = await fetch(`${AUTHORITY}/oauth2/v2.0/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params.toString(),
  });

  if (!response.ok) {
    throw new Error(`Token refresh failed: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Create Microsoft Graph client with access token
 */
export function createGraphClient(accessToken: string): Client {
  const authProvider = {
    authenticate: async (req: any) => {
      req.headers.set("Authorization", `Bearer ${accessToken}`);
      return req;
    },
    getAccessToken: async () => accessToken,
  };

  return Client.initWithMiddleware({
    authProvider,
    defaultVersion: "v1.0",
  });
}

/**
 * Get user profile from Microsoft Graph
 */
export async function getUserProfile(accessToken: string) {
  const client = createGraphClient(accessToken);
  return client.api("/me").get();
}

/**
 * Get inbox messages
 */
export async function getInboxMessages(
  accessToken: string,
  options: {
    top?: number;
    skip?: number;
  } = {}
) {
  const client = createGraphClient(accessToken);
  const { top = 50, skip = 0 } = options;

  return client.api("/me/mailFolders/inbox/messages")
    .top(top)
    .skip(skip)
    .orderby("receivedDateTime desc")
    .get();
}

/**
 * Send email
 */
export async function sendEmail(
  accessToken: string,
  emailData: {
    subject: string;
    body: string;
    toRecipients: Array<{ emailAddress: { address: string; name?: string } }>;
    ccRecipients?: Array<{ emailAddress: { address: string; name?: string } }>;
    bccRecipients?: Array<{ emailAddress: { address: string; name?: string } }>;
    importance?: "low" | "normal" | "high";
  }
) {
  const client = createGraphClient(accessToken);

  const message = {
    subject: emailData.subject,
    body: {
      contentType: "HTML",
      content: emailData.body,
    },
    toRecipients: emailData.toRecipients,
    ccRecipients: emailData.ccRecipients || [],
    bccRecipients: emailData.bccRecipients || [],
    importance: emailData.importance || "normal",
  };

  await client.api("/me/sendMail").post({
    message,
    saveToSentItems: true,
  });

  return { success: true };
}

/**
 * Get mail folders
 */
export async function getMailFolders(accessToken: string) {
  const client = createGraphClient(accessToken);
  return client.api("/me/mailFolders").get();
}

/**
 * Get messages in specific folder
 */
export async function getFolderMessages(
  accessToken: string,
  folderId: string,
  options: {
    top?: number;
    skip?: number;
  } = {}
) {
  const client = createGraphClient(accessToken);
  const { top = 50, skip = 0 } = options;

  return client.api(`/me/mailFolders/${folderId}/messages`)
    .top(top)
    .skip(skip)
    .orderby("receivedDateTime desc")
    .get();
}

/**
 * Mark message as read/unread
 */
export async function markMessageAsRead(accessToken: string, messageId: string, isRead: boolean) {
  const client = createGraphClient(accessToken);
  await client.api(`/me/messages/${messageId}`).patch({
    isRead,
  });
  return { success: true };
}

/**
 * Delete message
 */
export async function deleteMessage(accessToken: string, messageId: string) {
  const client = createGraphClient(accessToken);
  await client.api(`/me/messages/${messageId}`).delete();
  return { success: true };
}

/**
 * Search messages
 */
export async function searchMessages(
  accessToken: string,
  searchQuery: string,
  options: {
    top?: number;
  } = {}
) {
  const client = createGraphClient(accessToken);
  const { top = 50 } = options;

  return client.api("/me/messages")
    .search(`"${searchQuery}"`)
    .top(top)
    .get();
}
