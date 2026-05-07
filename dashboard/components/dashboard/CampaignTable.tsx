"use client";

import { useEffect, useState, useMemo } from "react";
import { ArrowUpIcon, ArrowDownIcon } from "lucide-react";
import { formatCurrency, formatPct, formatMultiplier } from "@/lib/analytics";

interface CampaignRow {
  id:            string;
  name:          string;
  status:        string;
  objective:     string | null;
  spend:         number;
  impressions:   number;
  reach:         number;
  clicks:        number;
  ctr:           number | null;
  cpc:           number | null;
  cpm:           number | null;
  leads:         number;
  purchases:     number;
  roas:          number | null;
  costPerResult: number | null;
}

type SortKey = keyof CampaignRow;

interface CampaignTableProps {
  clientSlug: string;
}

export function CampaignTable({ clientSlug }: CampaignTableProps) {
  const [data,      setData]      = useState<CampaignRow[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [sortKey,   setSortKey]   = useState<SortKey>("spend");
  const [sortDir,   setSortDir]   = useState<"asc" | "desc">("desc");

  useEffect(() => {
    fetch(`/api/dashboard/campaigns?client=${encodeURIComponent(clientSlug)}`)
      .then((r) => r.json())
      .then((res) => { setData(res.data ?? []); setLoading(false); })
      .catch(() => setLoading(false));
  }, [clientSlug]);

  const sorted = useMemo(() => {
    return [...data].sort((a, b) => {
      const av = a[sortKey] ?? 0;
      const bv = b[sortKey] ?? 0;
      return sortDir === "asc"
        ? (av as number) - (bv as number)
        : (bv as number) - (av as number);
    });
  }, [data, sortKey, sortDir]);

  function handleSort(key: SortKey) {
    if (key === sortKey) {
      setSortDir((d) => d === "asc" ? "desc" : "asc");
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  }

  function SortIcon({ col }: { col: SortKey }) {
    if (col !== sortKey) return <span className="w-3 h-3" />;
    return sortDir === "asc"
      ? <ArrowUpIcon   className="w-3 h-3 text-brand-600" />
      : <ArrowDownIcon className="w-3 h-3 text-brand-600" />;
  }

  function Th({ label, col, right = true }: { label: string; col: SortKey; right?: boolean }) {
    return (
      <th
        className={`py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wide cursor-pointer
                    select-none whitespace-nowrap hover:text-gray-900 transition-colors
                    ${right ? "text-right" : "text-left"}`}
        onClick={() => handleSort(col)}
      >
        <span className="inline-flex items-center gap-1">
          {label} <SortIcon col={col} />
        </span>
      </th>
    );
  }

  const statusColor = (s: string) =>
    s === "ACTIVE"   ? "bg-green-100 text-green-700" :
    s === "PAUSED"   ? "bg-yellow-100 text-yellow-700" :
    s === "ARCHIVED" ? "bg-gray-100 text-gray-500" :
                       "bg-red-100 text-red-600";

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="h-32 flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border-4 border-brand-500 border-t-transparent animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
        <div>
          <h2 className="font-semibold text-gray-900">Campaigns</h2>
          <p className="text-sm text-gray-500">Month-to-date performance</p>
        </div>
        <span className="text-sm text-gray-400">{data.length} campaigns</span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <Th label="Campaign"    col="name"          right={false} />
              <Th label="Status"      col="status"        right={false} />
              <Th label="Spend"       col="spend"                       />
              <Th label="Leads"       col="leads"                       />
              <Th label="Purchases"   col="purchases"                   />
              <Th label="ROAS"        col="roas"                        />
              <Th label="CTR"         col="ctr"                         />
              <Th label="CPC"         col="cpc"                         />
              <Th label="CPM"         col="cpm"                         />
              <Th label="Cost/Result" col="costPerResult"               />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {sorted.length === 0 && (
              <tr><td colSpan={10} className="py-12 text-center text-sm text-gray-400">No data yet for this period.</td></tr>
            )}
            {sorted.map((row) => (
              <tr key={row.id} className="hover:bg-gray-50 transition-colors">
                <td className="py-3 px-4 text-sm font-medium text-gray-900 max-w-[200px] truncate">
                  {row.name}
                </td>
                <td className="py-3 px-4">
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${statusColor(row.status)}`}>
                    {row.status}
                  </span>
                </td>
                <td className="py-3 px-4 text-sm text-gray-700 text-right font-medium">
                  {formatCurrency(row.spend)}
                </td>
                <td className="py-3 px-4 text-sm text-gray-700 text-right">{row.leads.toLocaleString()}</td>
                <td className="py-3 px-4 text-sm text-gray-700 text-right">{row.purchases.toLocaleString()}</td>
                <td className="py-3 px-4 text-sm text-gray-700 text-right">{formatMultiplier(row.roas)}</td>
                <td className="py-3 px-4 text-sm text-gray-700 text-right">{formatPct(row.ctr)}</td>
                <td className="py-3 px-4 text-sm text-gray-700 text-right">{formatCurrency(row.cpc)}</td>
                <td className="py-3 px-4 text-sm text-gray-700 text-right">{formatCurrency(row.cpm)}</td>
                <td className="py-3 px-4 text-sm text-gray-700 text-right">{formatCurrency(row.costPerResult)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
