"use client";

import { useState } from "react";
import { RefreshCwIcon, CheckCircleIcon, AlertCircleIcon, ClockIcon } from "lucide-react";

interface SyncLog {
  id:             string;
  status:         "running" | "success" | "failed" | "partial";
  started_at:     string;
  completed_at:   string | null;
  error_message:  string | null;
  records_synced: number | null;
}

interface SyncLogTableProps {
  logs:     SyncLog[];
  clientId: string;
}

export function SyncLogTable({ logs, clientId }: SyncLogTableProps) {
  const [triggering, setTriggering] = useState(false);
  const [message,    setMessage]    = useState<string | null>(null);

  async function triggerSync() {
    setTriggering(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/trigger-sync", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ clientId }),
      });
      const data = await res.json() as { queued?: boolean; error?: string };
      if (res.ok) {
        setMessage("Sync triggered. Check the log below in a few moments.");
      } else {
        setMessage(`Error: ${data.error ?? "Unknown error"}`);
      }
    } catch {
      setMessage("Failed to trigger sync. Check your network.");
    } finally {
      setTriggering(false);
    }
  }

  const StatusIcon = ({ status }: { status: SyncLog["status"] }) => {
    if (status === "success")  return <CheckCircleIcon className="w-4 h-4 text-green-500" />;
    if (status === "failed")   return <AlertCircleIcon className="w-4 h-4 text-red-500"   />;
    if (status === "running")  return <RefreshCwIcon   className="w-4 h-4 text-brand-500 animate-spin" />;
    return <ClockIcon className="w-4 h-4 text-yellow-500" />;
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
        <div>
          <h2 className="font-semibold text-gray-900">Sync Log</h2>
          <p className="text-sm text-gray-500">Last 20 sync runs</p>
        </div>
        <button
          onClick={triggerSync}
          disabled={triggering}
          className="inline-flex items-center gap-2 px-3 py-1.5 text-sm text-brand-600 border border-brand-200
                     rounded-lg hover:bg-brand-50 transition-colors disabled:opacity-50 font-medium"
        >
          <RefreshCwIcon className={`w-3.5 h-3.5 ${triggering ? "animate-spin" : ""}`} />
          {triggering ? "Triggering…" : "Trigger Sync"}
        </button>
      </div>

      {message && (
        <div className="px-6 py-3 border-b border-gray-100 text-sm text-gray-700 bg-gray-50">
          {message}
        </div>
      )}

      {logs.length === 0 ? (
        <p className="px-6 py-8 text-sm text-gray-400 text-center">No sync runs yet.</p>
      ) : (
        <div className="divide-y divide-gray-100">
          {logs.map((log) => (
            <div key={log.id} className="px-6 py-3 flex items-start gap-3">
              <StatusIcon status={log.status} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-gray-900 capitalize">{log.status}</span>
                  {log.records_synced !== null && (
                    <span className="text-xs text-gray-400">{log.records_synced} records</span>
                  )}
                  <span className="text-xs text-gray-400 ml-auto">
                    {new Date(log.started_at).toLocaleString()}
                  </span>
                </div>
                {log.error_message && (
                  <p className="text-xs text-red-600 mt-0.5 truncate" title={log.error_message}>
                    {log.error_message}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
