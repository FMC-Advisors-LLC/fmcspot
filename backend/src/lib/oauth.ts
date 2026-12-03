import { FastifyInstance } from "fastify";
import fastifyOauth2, { ProviderConfiguration } from "@fastify/oauth2";
import fp from "fastify-plugin";

const googleConfig: ProviderConfiguration = {
  tokenHost: "https://oauth2.googleapis.com",
  tokenPath: "/token",
  authorizePath: "/o/oauth2/v2/auth",
};

const githubConfig: ProviderConfiguration = {
  tokenHost: "https://github.com",
  tokenPath: "/login/oauth/access_token",
  authorizePath: "/login/oauth/authorize",
};

const oauth = async (app: FastifyInstance) => {
  const appUrl = process.env.APP_URL || "http://localhost:3000";

  // ─── Google OAuth2 ──────────────────────────────────────
  await app.register(fastifyOauth2, {
    name: "googleAuth",
    credentials: {
      client: {
        id: process.env.GOOGLE_CLIENT_ID ?? "",
        secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      },
      auth: googleConfig,
    },
    callbackUri: `${appUrl}/api/auth/google/callback`,
    scope: ["email", "profile"],
  });

  // ─── GitHub OAuth2 ──────────────────────────────────────
  await app.register(fastifyOauth2, {
    name: "githubAuth",
    credentials: {
      client: {
        id: process.env.GITHUB_CLIENT_ID ?? "",
        secret: process.env.GITHUB_CLIENT_SECRET ?? "",
      },
      auth: githubConfig,
    },
    callbackUri: `${appUrl}/api/auth/github/callback`,
    scope: ["user:email"],
  });
};

export default fp(oauth, { name: "oauth" });
