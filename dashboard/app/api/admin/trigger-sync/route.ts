import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// POST /api/admin/trigger-sync — admin-only manual sync trigger.
// Middleware guards this route to admin role.
export async function POST(request: NextRequest) {
  const { clientId } = await request.json() as { clientId?: string };

  const syncUrl = `${process.env.NEXT_PUBLIC_APP_URL}/api/sync`;

  const res = await fetch(syncUrl, {
    method:  "POST",
    headers: {
      "Content-Type":  "application/json",
      "Authorization": `Bearer ${process.env.SYNC_SECRET}`,
    },
    body: JSON.stringify({ clientId }),
  });

  if (!res.ok) {
    return NextResponse.json({ error: "Sync endpoint returned non-200" }, { status: 502 });
  }

  return NextResponse.json({ queued: true });
}
