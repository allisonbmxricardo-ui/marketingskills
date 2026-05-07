import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { SLUG_REGEX } from "@/lib/constants";

// POST /api/admin/clients — create a new client (admin-only via middleware)
export async function POST(request: NextRequest) {
  const body = await request.json() as { name?: string; slug?: string };
  const { name, slug } = body;

  if (!name?.trim() || !slug?.trim()) {
    return NextResponse.json({ error: "name and slug are required" }, { status: 400 });
  }

  if (!SLUG_REGEX.test(slug)) {
    return NextResponse.json({ error: "Invalid slug format" }, { status: 400 });
  }

  const supabase = createAdminSupabaseClient();

  const { data, error } = await supabase
    .from("clients")
    .insert({ name: name.trim(), slug: slug.trim() })
    .select()
    .single();

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json({ error: "A client with this slug already exists" }, { status: 409 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ id: data.id }, { status: 201 });
}

// GET /api/admin/clients — list all clients
export async function GET() {
  const supabase = createAdminSupabaseClient();
  const { data, error } = await supabase
    .from("clients")
    .select("id, slug, name, status, created_at")
    .order("name");

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data });
}
