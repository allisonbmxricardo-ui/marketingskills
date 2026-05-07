import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { SLUG_REGEX } from "@/lib/constants";

export async function middleware(request: NextRequest) {
  const response = NextResponse.next({ request });
  const { user } = await updateSession(request, response);

  const { pathname } = request.nextUrl;

  // ── Public routes (no auth required) ─────────────────────────────────────
  if (pathname.startsWith("/auth")) {
    return response;
  }

  // ── Unauthenticated → redirect to login ──────────────────────────────────
  if (!user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/auth/login";
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Fetch the public.users row for role + client_id checks.
  // Use service role to bypass RLS (this is middleware — no session cookie).
  const admin = createAdminSupabaseClient();
  const { data: appUser } = await admin
    .from("users")
    .select("role, client_id")
    .eq("auth_uid", user.id)
    .single();

  if (!appUser) {
    // User is authenticated in Supabase Auth but has no public.users row yet.
    // This shouldn't happen post-trigger, but guard defensively.
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/auth/login";
    return NextResponse.redirect(loginUrl);
  }

  // ── Admin routes ──────────────────────────────────────────────────────────
  if (pathname.startsWith("/admin")) {
    if (appUser.role !== "admin") {
      return new NextResponse("Forbidden", { status: 403 });
    }
    return response;
  }

  // ── API admin routes ──────────────────────────────────────────────────────
  if (pathname.startsWith("/api/admin")) {
    if (appUser.role !== "admin") {
      return new NextResponse(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { "Content-Type": "application/json" },
      });
    }
    return response;
  }

  // ── Client dashboard routes: /[client]/dashboard ─────────────────────────
  const clientRouteMatch = pathname.match(/^\/([^/]+)\//);
  if (clientRouteMatch) {
    const slug = clientRouteMatch[1];

    // Reject invalid slugs early to prevent injection attempts.
    if (!SLUG_REGEX.test(slug)) {
      return new NextResponse("Not Found", { status: 404 });
    }

    // Admins can view any client's dashboard.
    if (appUser.role === "admin") {
      return response;
    }

    // Clients can only access their own slug.
    if (appUser.client_id) {
      const { data: client } = await admin
        .from("clients")
        .select("id")
        .eq("slug", slug)
        .single();

      if (client?.id === appUser.client_id) {
        return response;
      }
    }

    return new NextResponse("Forbidden", { status: 403 });
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization)
     * - favicon.ico
     * - /api/sync (authenticated via SYNC_SECRET, not session)
     * - /api/meta/oauth/* (handles its own CSRF)
     */
    "/((?!_next/static|_next/image|favicon.ico|api/sync|api/meta/oauth).*)",
  ],
};
