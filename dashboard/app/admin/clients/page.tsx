import Link from "next/link";
import { createAdminSupabaseClient } from "@/lib/supabase/server";

export const metadata = { title: "Clients — Admin" };

export default async function ClientsPage() {
  const supabase = createAdminSupabaseClient();
  const { data: clients } = await supabase
    .from("clients")
    .select("id, slug, name, status, created_at")
    .order("created_at", { ascending: false });

  const { data: connections } = await supabase
    .from("meta_connections")
    .select("client_id, ad_account_id, is_active");

  const connectionMap: Record<string, number> = {};
  for (const c of connections ?? []) {
    if (c.is_active && c.client_id) {
      connectionMap[c.client_id] = (connectionMap[c.client_id] ?? 0) + 1;
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Clients</h1>
          <p className="text-sm text-gray-500">{(clients ?? []).length} total</p>
        </div>
        <Link
          href="/admin/clients/new"
          className="px-4 py-2 bg-brand-600 text-white text-sm font-medium rounded-lg hover:bg-brand-700 transition-colors"
        >
          + New Client
        </Link>
      </div>

      <div className="grid gap-4">
        {(clients ?? []).map((client) => (
          <div key={client.id} className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 flex items-center justify-between">
            <div>
              <div className="font-semibold text-gray-900">{client.name}</div>
              <div className="text-sm text-gray-500 mt-0.5">
                /{client.slug}/dashboard ·{" "}
                {connectionMap[client.id] ?? 0} ad account(s) connected
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                client.status === "active" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"
              }`}>
                {client.status}
              </span>
              <Link
                href={`/admin/clients/${client.id}`}
                className="text-sm text-brand-600 hover:text-brand-700 font-medium"
              >
                Manage →
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
