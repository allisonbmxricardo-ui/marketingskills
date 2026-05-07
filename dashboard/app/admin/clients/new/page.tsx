"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { SLUG_REGEX } from "@/lib/constants";

function slugify(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export default function NewClientPage() {
  const router  = useRouter();
  const supabase = createClient();

  const [name,    setName]    = useState("");
  const [slug,    setSlug]    = useState("");
  const [error,   setError]   = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function handleNameChange(value: string) {
    setName(value);
    setSlug(slugify(value));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!SLUG_REGEX.test(slug)) {
      setError("Slug must be lowercase letters, numbers, and hyphens only.");
      return;
    }

    setLoading(true);

    // Use service-role API route to create the client (bypasses RLS)
    const res = await fetch("/api/admin/clients", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ name: name.trim(), slug }),
    });

    const data = await res.json() as { id?: string; error?: string };

    if (!res.ok) {
      setError(data.error ?? "Failed to create client.");
      setLoading(false);
      return;
    }

    router.push(`/admin/clients/${data.id}`);
  }

  return (
    <div className="max-w-lg space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/admin/clients" className="text-sm text-gray-400 hover:text-gray-600">
          ← Clients
        </Link>
        <span className="text-gray-300">/</span>
        <h1 className="text-xl font-bold text-gray-900">New Client</h1>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-4">
        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Client Name</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => handleNameChange(e.target.value)}
            placeholder="Acme Corp"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm
                       focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Dashboard Slug
            <span className="ml-2 text-xs text-gray-400 font-normal">(auto-generated, editable)</span>
          </label>
          <div className="flex items-center gap-0">
            <span className="px-3 py-2 bg-gray-100 border border-r-0 border-gray-300 rounded-l-lg text-sm text-gray-400">
              /
            </span>
            <input
              type="text"
              required
              value={slug}
              onChange={(e) => setSlug(slugify(e.target.value))}
              placeholder="acme-corp"
              pattern="^[a-z0-9]+(?:-[a-z0-9]+)*$"
              className="flex-1 rounded-r-lg border border-gray-300 px-3 py-2 text-sm
                         focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
            />
            <span className="ml-2 text-sm text-gray-400">/dashboard</span>
          </div>
          <p className="mt-1 text-xs text-gray-400">
            Dashboard URL: app.yourwebsite.com/{slug || "acme-corp"}/dashboard
          </p>
        </div>

        <button
          type="submit"
          disabled={loading || !name.trim() || !slug}
          className="w-full py-2.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-60
                     text-white font-medium text-sm rounded-lg transition-colors"
        >
          {loading ? "Creating…" : "Create Client"}
        </button>
      </form>
    </div>
  );
}
