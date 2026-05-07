import { notFound } from "next/navigation";
import Link from "next/link";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { MetaConnectButton } from "@/components/admin/MetaConnectButton";
import { SyncLogTable } from "@/components/admin/SyncLogTable";

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ connected?: string; error?: string }>;
}

export default async function ClientDetailPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const sp = await searchParams;

  const supabase = createAdminSupabaseClient();

  const { data: client } = await supabase
    .from("clients")
    .select("*")
    .eq("id", id)
    .single();

  if (!client) notFound();

  const { data: connections } = await supabase
    .from("meta_connections")
    .select("id, ad_account_id, connected_at, last_refreshed_at, is_active, token_expires_at")
    .eq("client_id", id)
    .order("connected_at", { ascending: false });

  const { data: syncLogs } = await supabase
    .from("sync_logs")
    .select("id, status, started_at, completed_at, error_message, records_synced")
    .eq("client_id", id)
    .order("started_at", { ascending: false })
    .limit(20);

  const { data: users } = await supabase
    .from("users")
    .select("id, email, role")
    .eq("client_id", id);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link href="/admin/clients" className="text-sm text-gray-400 hover:text-gray-600">
          ← Clients
        </Link>
        <span className="text-gray-300">/</span>
        <h1 className="text-xl font-bold text-gray-900">{client.name}</h1>
      </div>

      {/* Alerts */}
      {sp.connected && (
        <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-3 text-sm text-green-700">
          Successfully connected {sp.connected} ad account(s) via Meta.
        </div>
      )}
      {sp.error && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">
          Error: {sp.error.replace(/_/g, " ")}. Please try connecting again.
        </div>
      )}

      {/* Client details card */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-4">
        <h2 className="font-semibold text-gray-900">Client Details</h2>
        <dl className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="text-gray-500">Dashboard URL</dt>
            <dd className="font-medium text-gray-900 mt-0.5">/{client.slug}/dashboard</dd>
          </div>
          <div>
            <dt className="text-gray-500">Status</dt>
            <dd className="mt-0.5">
              <span className={`font-medium ${client.status === "active" ? "text-green-600" : "text-gray-500"}`}>
                {client.status}
              </span>
            </dd>
          </div>
          <div>
            <dt className="text-gray-500">Created</dt>
            <dd className="font-medium text-gray-900 mt-0.5">
              {new Date(client.created_at).toLocaleDateString()}
            </dd>
          </div>
        </dl>
      </div>

      {/* Meta Connections */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-gray-900">Meta Ad Accounts</h2>
          <MetaConnectButton clientId={id} />
        </div>

        {(connections ?? []).length === 0 ? (
          <p className="text-sm text-gray-500">No ad accounts connected yet. Click "Connect Meta" to begin.</p>
        ) : (
          <div className="divide-y divide-gray-100">
            {(connections ?? []).map((conn) => (
              <div key={conn.id} className="py-3 flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium text-gray-900">{conn.ad_account_id}</div>
                  <div className="text-xs text-gray-400 mt-0.5">
                    Connected {new Date(conn.connected_at).toLocaleDateString()}
                    {conn.last_refreshed_at && ` · Last sync ${new Date(conn.last_refreshed_at).toLocaleDateString()}`}
                  </div>
                </div>
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                  conn.is_active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"
                }`}>
                  {conn.is_active ? "Active" : "Inactive"}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Users */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-gray-900">Users</h2>
        </div>
        {(users ?? []).length === 0 ? (
          <p className="text-sm text-gray-500">No users assigned yet.</p>
        ) : (
          <div className="divide-y divide-gray-100">
            {(users ?? []).map((u) => (
              <div key={u.id} className="py-3 flex items-center justify-between">
                <div className="text-sm text-gray-900">{u.email}</div>
                <span className="text-xs text-gray-400">{u.role}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Sync log */}
      <SyncLogTable logs={syncLogs ?? []} clientId={id} />
    </div>
  );
}
