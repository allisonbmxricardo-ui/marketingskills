// Meta OAuth 2.0 helpers: code exchange, long-lived token exchange.

import { META_GRAPH_BASE, META_OAUTH_SCOPES } from "@/lib/constants";
import type { MetaTokenResponse } from "./types";

export function buildOAuthDialogUrl(
  redirectUri: string,
  state: string
): string {
  const params = new URLSearchParams({
    client_id:     process.env.META_APP_ID!,
    redirect_uri:  redirectUri,
    scope:         META_OAUTH_SCOPES,
    state,
    response_type: "code",
  });
  return `https://www.facebook.com/v20.0/dialog/oauth?${params}`;
}

// Exchange a short-lived code for a short-lived access token.
export async function exchangeCodeForToken(
  code: string,
  redirectUri: string
): Promise<MetaTokenResponse> {
  const params = new URLSearchParams({
    client_id:     process.env.META_APP_ID!,
    client_secret: process.env.META_APP_SECRET!,
    redirect_uri:  redirectUri,
    code,
  });
  const res = await fetch(`${META_GRAPH_BASE}/oauth/access_token?${params}`);
  const data = await res.json() as MetaTokenResponse & { error?: { message: string } };

  if (!res.ok || data.error) {
    throw new Error(data.error?.message ?? "Failed to exchange code for token");
  }
  return data;
}

// Exchange a short-lived token for a long-lived token (~60 days).
export async function exchangeForLongLivedToken(
  shortLivedToken: string
): Promise<MetaTokenResponse> {
  const params = new URLSearchParams({
    grant_type:        "fb_exchange_token",
    client_id:         process.env.META_APP_ID!,
    client_secret:     process.env.META_APP_SECRET!,
    fb_exchange_token: shortLivedToken,
  });
  const res = await fetch(`${META_GRAPH_BASE}/oauth/access_token?${params}`);
  const data = await res.json() as MetaTokenResponse & { error?: { message: string } };

  if (!res.ok || data.error) {
    throw new Error(data.error?.message ?? "Failed to exchange for long-lived token");
  }
  return data;
}

// Generate a cryptographically random CSRF nonce.
export function generateCsrfNonce(): string {
  const { randomBytes } = require("crypto") as typeof import("crypto");
  return randomBytes(16).toString("hex");
}

// Build the state parameter: "{clientId}|{csrfNonce}"
export function buildOAuthState(clientId: string, nonce: string): string {
  return `${clientId}|${nonce}`;
}

// Parse the state parameter back.
export function parseOAuthState(state: string): { clientId: string; nonce: string } | null {
  const parts = state.split("|");
  if (parts.length !== 2) return null;
  return { clientId: parts[0], nonce: parts[1] };
}
