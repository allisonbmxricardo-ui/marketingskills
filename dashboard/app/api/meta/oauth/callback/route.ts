import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { cookies } from "next/headers";
import { parseOAuthState, exchangeCodeForToken, exchangeForLongLivedToken } from "@/lib/meta/auth";
import { fetchAdAccounts } from "@/lib/meta/api";
import { encrypt } from "@/lib/crypto";
import { createAdminSupabaseClient } from "@/lib/supabase/server";

// GET /api/meta/oauth/callback?code=XXX&state=XXX
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code  = searchParams.get("code");
  const state = searchParams.get("state");
  const error = searchParams.get("error");

  const appUrl = process.env.NEXT_PUBLIC_APP_URL!;

  // User denied access
  if (error) {
    return NextResponse.redirect(`${appUrl}/admin/clients?error=meta_denied`);
  }

  if (!code || !state) {
    return NextResponse.redirect(`${appUrl}/admin/clients?error=invalid_callback`);
  }

  // Validate CSRF nonce
  const cookieStore = await cookies();
  const storedNonce = cookieStore.get("meta_oauth_nonce")?.value;
  const parsed = parseOAuthState(state);

  if (!parsed || !storedNonce || parsed.nonce !== storedNonce) {
    return NextResponse.redirect(`${appUrl}/admin/clients?error=csrf_mismatch`);
  }

  // Clear the nonce cookie
  cookieStore.delete("meta_oauth_nonce");

  const { clientId } = parsed;
  const redirectUri = `${appUrl}/api/meta/oauth/callback`;

  try {
    // Exchange code → short-lived token → long-lived token
    const shortLived  = await exchangeCodeForToken(code, redirectUri);
    const longLived   = await exchangeForLongLivedToken(shortLived.access_token);

    // Compute expiry: Meta long-lived tokens last ~60 days
    const expiresAt = longLived.expires_in
      ? new Date(Date.now() + longLived.expires_in * 1000).toISOString()
      : null;

    // Fetch the ad accounts this token can access
    const adAccounts = await fetchAdAccounts(longLived.access_token);

    // Encrypt and store each accessible ad account connection
    const encryptedToken = encrypt(longLived.access_token);
    const supabase = createAdminSupabaseClient();

    const upserts = adAccounts
      .filter((acc) => acc.account_status === 1) // 1 = active
      .map((acc) => ({
        client_id:        clientId,
        ad_account_id:    acc.id,
        access_token_enc: encryptedToken,
        token_expires_at: expiresAt,
        scopes:           ["ads_read", "ads_management", "business_management"],
        is_active:        true,
        last_refreshed_at: new Date().toISOString(),
      }));

    if (upserts.length > 0) {
      const { error: dbError } = await supabase
        .from("meta_connections")
        .upsert(upserts, { onConflict: "client_id,ad_account_id" });

      if (dbError) throw dbError;
    }

    return NextResponse.redirect(
      `${appUrl}/admin/clients/${clientId}?connected=${upserts.length}`
    );
  } catch (err) {
    console.error("Meta OAuth callback error:", err);
    return NextResponse.redirect(
      `${appUrl}/admin/clients/${clientId}?error=token_exchange_failed`
    );
  }
}
