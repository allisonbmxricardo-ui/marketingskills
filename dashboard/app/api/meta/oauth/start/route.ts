import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { cookies } from "next/headers";
import { buildOAuthDialogUrl, buildOAuthState, generateCsrfNonce } from "@/lib/meta/auth";

// GET /api/meta/oauth/start?clientId=<uuid>
// Admin-only: initiates Meta OAuth flow for a given client.
export async function GET(request: NextRequest) {
  const clientId = request.nextUrl.searchParams.get("clientId");
  if (!clientId) {
    return NextResponse.json({ error: "clientId is required" }, { status: 400 });
  }

  const nonce       = generateCsrfNonce();
  const state       = buildOAuthState(clientId, nonce);
  const redirectUri = `${process.env.NEXT_PUBLIC_APP_URL}/api/meta/oauth/callback`;
  const dialogUrl   = buildOAuthDialogUrl(redirectUri, state);

  // Store the nonce in a short-lived cookie for CSRF validation on callback.
  const cookieStore = await cookies();
  cookieStore.set("meta_oauth_nonce", nonce, {
    httpOnly: true,
    secure:   process.env.NODE_ENV === "production",
    maxAge:   600, // 10 minutes
    path:     "/",
    sameSite: "lax",
  });

  return NextResponse.redirect(dialogUrl);
}
