import { FastifyInstance } from "fastify";
import { prisma } from "../../lib/prisma";
import {
  getAuthUrl,
  exchangeCodeForToken,
  refreshAccessToken,
  getUserProfile,
  getInboxMessages,
  sendEmail,
  getMailFolders,
  getFolderMessages,
  markMessageAsRead,
  searchMessages,
} from "../../lib/outlook-email";
import crypto from "node:crypto";

export async function registerEmailRoutes(app: FastifyInstance) {
  // Store state for OAuth CSRF protection
  const oauthStates = new Map<string, { userId: string; timestamp: number }>();

  // Clean up old states every 5 minutes
  setInterval(() => {
    const now = Date.now();
    for (const [state, data] of oauthStates.entries()) {
      if (now - data.timestamp > 10 * 60 * 1000) {
        oauthStates.delete(state);
      }
    }
  }, 5 * 60 * 1000);

  /**
   * GET /api/email/auth/initiate
   * Initiate OAuth flow - returns authorization URL
   */
  app.get("/api/email/auth/initiate", async (request: any, reply: any) => {
    try {
      const userId = request.user?.sub;
      if (!userId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      const state = crypto.randomBytes(32).toString("hex");
      oauthStates.set(state, { userId, timestamp: Date.now() });

      const authUrl = getAuthUrl(state);

      return reply.send({ authUrl, state });
    } catch (error: any) {
      request.log.error(error);
      return reply.code(500).send({ error: "Failed to initiate OAuth flow" });
    }
  });

  /**
   * GET /api/email/auth/callback
   * OAuth callback - exchange code for tokens
   */
  app.get("/api/email/auth/callback", async (request: any, reply: any) => {
    try {
      const { code, state, error } = request.query as any;

      if (error) {
        return reply.redirect(`${process.env.FRONTEND_URL || "http://localhost:8081"}/settings/email?error=${error}`);
      }

      if (!state || !oauthStates.has(state)) {
        return reply.code(400).send({ error: "Invalid or expired state" });
      }

      const stateData = oauthStates.get(state)!;
      oauthStates.delete(state);

      // Exchange code for tokens
      const tokens = await exchangeCodeForToken(code);

      // Get user profile
      const profile = await getUserProfile(tokens.access_token);

      // Store email account in database
      const emailAccount = await prisma.emailAccount.create({
        data: {
          userId: stateData.userId,
          email: profile.mail || profile.userPrincipalName,
          displayName: profile.displayName,
          accessToken: tokens.access_token,
          refreshToken: tokens.refresh_token,
          expiresAt: new Date(Date.now() + tokens.expires_in * 1000),
          isActive: true,
        },
      });

      // Redirect to settings page
      return reply.redirect(`${process.env.FRONTEND_URL || "http://localhost:8081"}/settings/email?success=true`);
    } catch (error: any) {
      request.log.error(error);
      return reply.redirect(`${process.env.FRONTEND_URL || "http://localhost:8081"}/settings/email?error=auth_failed`);
    }
  });

  /**
   * GET /api/email/accounts
   * Get all email accounts for the user
   */
  app.get("/api/email/accounts", async (request: any, reply: any) => {
    try {
      const userId = request.user?.sub;
      if (!userId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      const accounts = await prisma.emailAccount.findMany({
        where: { userId },
        select: {
          id: true,
          email: true,
          displayName: true,
          isActive: true,
          createdAt: true,
        },
      });

      return reply.send({ data: accounts });
    } catch (error: any) {
      request.log.error(error);
      return reply.code(500).send({ error: "Failed to fetch email accounts" });
    }
  });

  /**
   * GET /api/email/inbox
   * Get inbox messages
   */
  app.get("/api/email/inbox", async (request: any, reply: any) => {
    try {
      const userId = request.user?.sub;
      if (!userId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      const { accountId, top = 50, skip = 0 } = request.query as any;

      // Get email account
      const account = await prisma.emailAccount.findFirst({
        where: { userId, id: accountId, isActive: true },
      });

      if (!account) {
        return reply.code(404).send({ error: "Email account not found" });
      }

      // Refresh token if expired
      let accessToken = account.accessToken;
      if (new Date() >= account.expiresAt) {
        const tokens = await refreshAccessToken(account.refreshToken);
        accessToken = tokens.access_token;

        await prisma.emailAccount.update({
          where: { id: account.id },
          data: {
            accessToken: tokens.access_token,
            expiresAt: new Date(Date.now() + tokens.expires_in * 1000),
          },
        });
      }

      // Get inbox messages
      const result = await getInboxMessages(accessToken, {
        top: Number(top),
        skip: Number(skip),
      });

      return reply.send(result);
    } catch (error: any) {
      request.log.error(error);
      return reply.code(500).send({ error: "Failed to fetch inbox" });
    }
  });

  /**
   * POST /api/email/send
   * Send email
   */
  app.post("/api/email/send", async (request: any, reply: any) => {
    try {
      const userId = request.user?.sub;
      if (!userId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      const { accountId, subject, body, toRecipients, ccRecipients, bccRecipients, importance } = request.body as any;

      // Get email account
      const account = await prisma.emailAccount.findFirst({
        where: { userId, id: accountId, isActive: true },
      });

      if (!account) {
        return reply.code(404).send({ error: "Email account not found" });
      }

      // Refresh token if expired
      let accessToken = account.accessToken;
      if (new Date() >= account.expiresAt) {
        const tokens = await refreshAccessToken(account.refreshToken);
        accessToken = tokens.access_token;

        await prisma.emailAccount.update({
          where: { id: account.id },
          data: {
            accessToken: tokens.access_token,
            expiresAt: new Date(Date.now() + tokens.expires_in * 1000),
          },
        });
      }

      // Send email
      const result = await sendEmail(accessToken, {
        subject,
        body,
        toRecipients,
        ccRecipients,
        bccRecipients,
        importance,
      });

      return reply.send(result);
    } catch (error: any) {
      request.log.error(error);
      return reply.code(500).send({ error: "Failed to send email" });
    }
  });

  /**
   * GET /api/email/folders
   * Get mail folders
   */
  app.get("/api/email/folders", async (request: any, reply: any) => {
    try {
      const userId = request.user?.sub;
      if (!userId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      const { accountId } = request.query as any;

      // Get email account
      const account = await prisma.emailAccount.findFirst({
        where: { userId, id: accountId, isActive: true },
      });

      if (!account) {
        return reply.code(404).send({ error: "Email account not found" });
      }

      // Refresh token if expired
      let accessToken = account.accessToken;
      if (new Date() >= account.expiresAt) {
        const tokens = await refreshAccessToken(account.refreshToken);
        accessToken = tokens.access_token;

        await prisma.emailAccount.update({
          where: { id: account.id },
          data: {
            accessToken: tokens.access_token,
            expiresAt: new Date(Date.now() + tokens.expires_in * 1000),
          },
        });
      }

      // Get folders
      const result = await getMailFolders(accessToken);

      return reply.send(result);
    } catch (error: any) {
      request.log.error(error);
      return reply.code(500).send({ error: "Failed to fetch folders" });
    }
  });

  /**
   * GET /api/email/folders/:folderId/messages
   * Get messages in specific folder
   */
  app.get("/api/email/folders/:folderId/messages", async (request: any, reply: any) => {
    try {
      const userId = request.user?.sub;
      if (!userId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      const { folderId } = request.params as any;
      const { accountId, top = 50, skip = 0 } = request.query as any;

      // Get email account
      const account = await prisma.emailAccount.findFirst({
        where: { userId, id: accountId, isActive: true },
      });

      if (!account) {
        return reply.code(404).send({ error: "Email account not found" });
      }

      // Refresh token if expired
      let accessToken = account.accessToken;
      if (new Date() >= account.expiresAt) {
        const tokens = await refreshAccessToken(account.refreshToken);
        accessToken = tokens.access_token;

        await prisma.emailAccount.update({
          where: { id: account.id },
          data: {
            accessToken: tokens.access_token,
            expiresAt: new Date(Date.now() + tokens.expires_in * 1000),
          },
        });
      }

      // Get folder messages
      const result = await getFolderMessages(accessToken, folderId, {
        top: Number(top),
        skip: Number(skip),
      });

      return reply.send(result);
    } catch (error: any) {
      request.log.error(error);
      return reply.code(500).send({ error: "Failed to fetch folder messages" });
    }
  });

  /**
   * PATCH /api/email/messages/:messageId
   * Mark message as read/unread
   */
  app.patch("/api/email/messages/:messageId", async (request: any, reply: any) => {
    try {
      const userId = request.user?.sub;
      if (!userId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      const { messageId } = request.params as any;
      const { accountId, isRead } = request.body as any;

      // Get email account
      const account = await prisma.emailAccount.findFirst({
        where: { userId, id: accountId, isActive: true },
      });

      if (!account) {
        return reply.code(404).send({ error: "Email account not found" });
      }

      // Refresh token if expired
      let accessToken = account.accessToken;
      if (new Date() >= account.expiresAt) {
        const tokens = await refreshAccessToken(account.refreshToken);
        accessToken = tokens.access_token;

        await prisma.emailAccount.update({
          where: { id: account.id },
          data: {
            accessToken: tokens.access_token,
            expiresAt: new Date(Date.now() + tokens.expires_in * 1000),
          },
        });
      }

      // Mark message
      const result = await markMessageAsRead(accessToken, messageId, isRead);

      return reply.send(result);
    } catch (error: any) {
      request.log.error(error);
      return reply.code(500).send({ error: "Failed to update message" });
    }
  });

  /**
   * DELETE /api/email/messages/:messageId
   * Delete message
   */
  app.delete("/api/email/messages/:messageId", async (request: any, reply: any) => {
    try {
      const userId = request.user?.sub;
      if (!userId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      const { messageId } = request.params as any;
      const { accountId } = request.query as any;

      // Get email account
      const account = await prisma.emailAccount.findFirst({
        where: { userId, id: accountId, isActive: true },
      });

      if (!account) {
        return reply.code(404).send({ error: "Email account not found" });
      }

      // Refresh token if expired
      let accessToken = account.accessToken;
      if (new Date() >= account.expiresAt) {
        const tokens = await refreshAccessToken(account.refreshToken);
        accessToken = tokens.access_token;

        await prisma.emailAccount.update({
          where: { id: account.id },
          data: {
            accessToken: tokens.access_token,
            expiresAt: new Date(Date.now() + tokens.expires_in * 1000),
          },
        });
      }

      // Delete message
      const result = await deleteMessage(accessToken, messageId);

      return reply.send(result);
    } catch (error: any) {
      request.log.error(error);
      return reply.code(500).send({ error: "Failed to delete message" });
    }
  });

  /**
   * GET /api/email/search
   * Search messages
   */
  app.get("/api/email/search", async (request: any, reply: any) => {
    try {
      const userId = request.user?.sub;
      if (!userId) {
        return reply.code(401).send({ error: "Unauthorized" });
      }

      const { accountId, q, top = 50 } = request.query as any;

      if (!q) {
        return reply.code(400).send({ error: "Search query required" });
      }

      // Get email account
      const account = await prisma.emailAccount.findFirst({
        where: { userId, id: accountId, isActive: true },
      });

      if (!account) {
        return reply.code(404).send({ error: "Email account not found" });
      }

      // Refresh token if expired
      let accessToken = account.accessToken;
      if (new Date() >= account.expiresAt) {
        const tokens = await refreshAccessToken(account.refreshToken);
        accessToken = tokens.access_token;

        await prisma.emailAccount.update({
          where: { id: account.id },
          data: {
            accessToken: tokens.access_token,
            expiresAt: new Date(Date.now() + tokens.expires_in * 1000),
          },
        });
      }

      // Search messages
      const result = await searchMessages(accessToken, q, {
        top: Number(top),
      });

      return reply.send(result);
    } catch (error: any) {
      request.log.error(error);
      return reply.code(500).send({ error: "Failed to search messages" });
    }
  });
}
