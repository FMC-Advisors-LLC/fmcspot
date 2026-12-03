import { FastifyInstance } from "fastify";
import crypto from "node:crypto";

const appUrl = process.env.APP_URL || "http://localhost:8080";

// ─── GitHub OAuth ─────────────────────────────────────────

export function getGithubAuthUrl(): string {
  const clientId = process.env.GITHUB_CLIENT_ID ?? "";
  const redirectUri = encodeURIComponent(`${appUrl}/api/auth/github/callback`);
  const scope = encodeURIComponent("read:user user:email");
  const state = crypto.randomBytes(16).toString("hex");
  return `https://github.com/login/oauth/authorize?client_id=${clientId}&redirect_uri=${redirectUri}&scope=${scope}&state=${state}`;
}

export async function exchangeGithubToken(code: string): Promise<{ access_token: string }> {
  const clientId = process.env.GITHUB_CLIENT_ID ?? "";
  const clientSecret = process.env.GITHUB_CLIENT_SECRET ?? "";
  const redirectUri = `${appUrl}/api/auth/github/callback`;

  const res = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      redirect_uri: redirectUri,
    }),
  });

  if (!res.ok) throw new Error(`GitHub token exchange failed: ${res.status}`);
  return res.json() as Promise<{ access_token: string }>;
}

export async function getGithubUser(accessToken: string): Promise<{ login: string; name?: string; email?: string; id: number }> {
  const [userRes, emailRes] = await Promise.all([
    fetch("https://api.github.com/user", { headers: { Authorization: `Bearer ${accessToken}`, "User-Agent": "FMCSpot" } }),
    fetch("https://api.github.com/user/emails", { headers: { Authorization: `Bearer ${accessToken}`, "User-Agent": "FMCSpot" } }),
  ]);

  const user = await userRes.json() as { login: string; name?: string; email?: string; id: number };
  let email = user.email;
  if (emailRes.ok) {
    const emails = await emailRes.json() as Array<{ email: string; primary: boolean; verified: boolean }>;
    const primary = emails.find((e) => e.primary && e.verified);
    if (primary) email = primary.email;
  }
  return { ...user, email };
}

// ─── Google OAuth ─────────────────────────────────────────

export function getGoogleAuthUrl(): string {
  const clientId = process.env.GOOGLE_CLIENT_ID ?? "";
  const redirectUri = encodeURIComponent(`${appUrl}/api/auth/google/callback`);
  const scope = encodeURIComponent("email profile");
  const state = crypto.randomBytes(16).toString("hex");
  return `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=code&scope=${scope}&state=${state}`;
}

export async function exchangeGoogleToken(code: string): Promise<{ access_token: string }> {
  const clientId = process.env.GOOGLE_CLIENT_ID ?? "";
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET ?? "";
  const redirectUri = `${appUrl}/api/auth/google/callback`;

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }).toString(),
  });

  if (!res.ok) throw new Error(`Google token exchange failed: ${res.status}`);
  return res.json() as Promise<{ access_token: string }>;
}

export async function getGoogleUser(accessToken: string): Promise<{ email: string; name?: string; picture?: string; sub: string }> {
  const res = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) throw new Error(`Google user info failed: ${res.status}`);
  return res.json() as Promise<{ email: string; name?: string; picture?: string; sub: string }>;
}
