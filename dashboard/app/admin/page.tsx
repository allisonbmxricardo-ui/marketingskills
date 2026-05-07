import Link from "next/link";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { formatCurrency, formatMultiplier } from "@/lib/analytics";
import { ExternalLinkIcon } from "lucide-react";

export const metadata = { title: "Admin Overview — Ads Dashboard" };

export default async function AdminOverviewPage() {
  const supabase = createAdminSupabaseClient();

  // Fetch all active clients
  const { data: clients } = await supabase
    .from("clients")
    .select("id, slug, name, status")
    .order("name");

  const now = new Date();
  const thisYear  = now.getFullYear();
  const thisMonth = now.getMonth() + 1;

  // Fetch current month summaries for all clients
  const clientIds = (clients ?? []).map((c) => c.id);
  const { data: summaries } = await supabase
    .from("monthly_summaries")
    .select("client_id, spend, leads, roas, cost_per_result")
    .in("client_id", clientIds)
    .eq("year",  thisYear)
    .eq("month", thisMonth);

  // Fetch last sync for each client
  const { data: syncLogs } = await supabase
    .from("sync_logs")
    .select("client_id, status, completed_at, started_at")
    .in("client_id", clientIds)
    .order("started_at", { ascending: false });

  const summaryMap = Object.fromEntries(
    (summaries ?? []).map((s) => [s.client_id, s])
  );

  // Most recent sync per client
  const syncMap: Record<string, typeof syncLogs extends (infer T)[] | null ? T : never> = {};
  for (const log of syncLogs ?? []) {
    if (!syncMap[log.client_id!]) syncMap[log.client_id!] = log;
  }

  const statusColor = (s: string) =>
    s === "active"    ? "bg-green-100 text-green-700" :
    s === "inactive"  ? "bg-yellow-100 text-yellow-700" :
                        "bg-red-100 text-red-600";

  const syncStatusColor = (s: string) =>
    s === "success"  ? "text-green-600" :
    s === "running"  ? "text-brand-600" :
    s === "failed"   ? "text-red-600"   : "text-gray-400";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">All Clients</h1>
          <p className="text-sm text-gray-500">Month-to-date performance overview</p>
        </div>
        <Link
          href="/admin/clients/new"
          className="px-4 py-2 bg-brand-600 text-white text-sm font-medium rounded-lg hover:bg-brand-700 transition-colors"
        >
          + New Client
        </Link>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wide text-left">Client</th>
              <th className="py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wide text-right">MTD Spend</th>
              <th className="py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wide text-right">Leads</th>
              <th className="py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wide text-right">ROAS</th>
              <th className="py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wide text-center">Status</th>
              <th className="py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wide text-center">Last Sync</th>
              <th className="py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wide text-right"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {(clients ?? []).length === 0 && (
              <tr>
                <td colSpan={7} className="py-12 text-center text-sm text-gray-400">
                  No clients yet.{" "}
                  <Link href="/admin/clients/new" className="text-brand-600 hover:underline">Add your first client.</Link>
                </td>
              </tr>
            )}
            {(clients ?? []).map((client) => {
              const summary = summaryMap[client.id];
              const sync    = syncMap[client.id];
              return (
                <tr key={client.id} className="hover:bg-gray-50 transition-colors">
                  <td className="py-3 px-4">
                    <div className="font-medium text-gray-900 text-sm">{client.name}</div>
                    <div className="text-xs text-gray-400">/{client.slug}/dashboard</div>
                  </td>
                  <td className="py-3 px-4 text-sm text-gray-700 text-right font-medium">
                    {summary ? formatCurrency(summary.spend) : "—"}
                  </td>
                  <td className="py-3 px-4 text-sm text-gray-700 text-right">
                    {summary ? (summary.leads ?? 0).toLocaleString() : "—"}
                  </td>
                  <td className="py-3 px-4 text-sm text-gray-700 text-right">
                    {summary?.roas ? formatMultiplier(summary.roas) : "—"}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${statusColor(client.status)}`}>
                      {client.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    {sync ? (
                      <span className={`text-xs font-medium ${syncStatusColor(sync.status)}`}>
                        {sync.status}
                      </span>
                    ) : (
                      <span className="text-xs text-gray-400">Never</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <Link
                      href={`/${client.slug}/dashboard`}
                      className="inline-flex items-center gap-1 text-xs text-brand-600 hover:text-brand-700 font-medium"
                    >
                      View <ExternalLinkIcon className="w-3 h-3" />
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
