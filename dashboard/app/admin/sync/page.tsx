import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { SyncLogTable } from "@/components/admin/SyncLogTable";

export const metadata = { title: "Sync — Admin" };

export default async function SyncPage() {
  const supabase = createAdminSupabaseClient();

  const { data: logs } = await supabase
    .from("sync_logs")
    .select("id, client_id, status, started_at, completed_at, error_message, records_synced, clients(name)")
    .order("started_at", { ascending: false })
    .limit(50);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Data Sync</h1>
        <p className="text-sm text-gray-500">Auto-syncs every 6 hours via GitHub Actions. Trigger manually below.</p>
      </div>

      {/* Info box */}
      <div className="bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 text-sm text-blue-700">
        <strong>Sync schedule:</strong> Runs at 00:00, 06:00, 12:00, 18:00 UTC via GitHub Actions.
        Manual sync below triggers the same pipeline for all clients.
      </div>

      {/* Global sync log — no clientId filter */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-gray-900">Recent Sync Runs</h2>
            <p className="text-sm text-gray-500">All clients — last 50</p>
          </div>
        </div>
        <div className="divide-y divide-gray-100">
          {(logs ?? []).map((log) => {
            const client = log.clients as { name: string } | null;
            return (
              <div key={log.id} className="px-6 py-3 flex items-start gap-4">
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full mt-0.5 ${
                  log.status === "success"  ? "bg-green-100 text-green-700"  :
                  log.status === "failed"   ? "bg-red-100 text-red-600"      :
                  log.status === "running"  ? "bg-blue-100 text-blue-600"    :
                                              "bg-yellow-100 text-yellow-700"
                }`}>
                  {log.status}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-gray-900">
                    {client?.name ?? "All clients"}
                    {log.records_synced !== null && (
                      <span className="ml-2 text-xs text-gray-400">· {log.records_synced} records</span>
                    )}
                  </div>
                  {log.error_message && (
                    <p className="text-xs text-red-600 mt-0.5 truncate">{log.error_message}</p>
                  )}
                </div>
                <div className="text-xs text-gray-400 whitespace-nowrap">
                  {new Date(log.started_at).toLocaleString()}
                </div>
              </div>
            );
          })}
          {(logs ?? []).length === 0 && (
            <p className="px-6 py-8 text-sm text-gray-400 text-center">No sync runs yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}
