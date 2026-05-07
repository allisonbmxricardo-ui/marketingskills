"use client";

import { useEffect, useState } from "react";
import { RefreshCwIcon, CheckCircleIcon, AlertCircleIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface SyncStatusBarProps {
  clientId: string;
}

interface LastSync {
  status:      "success" | "failed" | "running" | "partial";
  completed_at: string | null;
  started_at:   string;
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1)   return "just now";
  if (minutes === 1) return "1 minute ago";
  if (minutes < 60)  return `${minutes} minutes ago`;
  const hours = Math.floor(minutes / 60);
  if (hours === 1)   return "1 hour ago";
  if (hours < 24)    return `${hours} hours ago`;
  return `${Math.floor(hours / 24)} days ago`;
}

export function SyncStatusBar({ clientId }: SyncStatusBarProps) {
  const [lastSync, setLastSync] = useState<LastSync | null>(null);
  const [tick,     setTick]     = useState(0);

  // Fetch initial sync status
  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("sync_logs")
      .select("status, completed_at, started_at")
      .eq("client_id", clientId)
      .order("started_at", { ascending: false })
      .limit(1)
      .single()
      .then(({ data }) => { if (data) setLastSync(data as LastSync); });

    // Subscribe to real-time updates on sync_logs for this client
    const channel = supabase
      .channel(`sync_logs_${clientId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "sync_logs", filter: `client_id=eq.${clientId}` },
        (payload) => {
          const row = payload.new as LastSync;
          if (row) setLastSync(row);
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [clientId]);

  // Tick every minute to update "X minutes ago" display
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 60_000);
    return () => clearInterval(id);
  }, []);

  if (!lastSync) return null;

  const isRunning = lastSync.status === "running";
  const isFailed  = lastSync.status === "failed";
  const timestamp = lastSync.completed_at ?? lastSync.started_at;

  return (
    <div className="flex items-center gap-2 text-sm text-gray-500">
      {isRunning ? (
        <>
          <RefreshCwIcon className="w-4 h-4 text-brand-500 animate-spin" />
          <span>Syncing data…</span>
        </>
      ) : isFailed ? (
        <>
          <AlertCircleIcon className="w-4 h-4 text-red-500" />
          <span>Last sync failed · {timeAgo(timestamp)}</span>
        </>
      ) : (
        <>
          <CheckCircleIcon className="w-4 h-4 text-green-500" />
          <span>Updated {timeAgo(timestamp)}</span>
        </>
      )}
    </div>
  );
}
