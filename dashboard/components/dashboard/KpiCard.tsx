"use client";

import { ArrowUpIcon, ArrowDownIcon, MinusIcon } from "lucide-react";
import { formatChange } from "@/lib/analytics";
import type { KpiComparison } from "@/lib/analytics";

interface KpiCardProps {
  label:     string;
  value:     string;       // pre-formatted display value
  comparison: KpiComparison;
  higherIsBetter?: boolean; // some metrics (CPC, CPM) are better when lower
}

export function KpiCard({ label, value, comparison, higherIsBetter = true }: KpiCardProps) {
  const { momChange, vsThreeMonthAvg, trend } = comparison;

  // A "down" trend is good for cost metrics (CPC, CPM, cost per result)
  const effectiveTrend = higherIsBetter ? trend : (
    trend === "up" ? "down" : trend === "down" ? "up" : trend
  );

  const badgeClass =
    effectiveTrend === "up"   ? "badge-up"   :
    effectiveTrend === "down" ? "badge-down" :
    effectiveTrend === "flat" ? "badge-flat" : "badge-na";

  const TrendIcon =
    trend === "up"   ? ArrowUpIcon   :
    trend === "down" ? ArrowDownIcon : MinusIcon;

  const trendColor =
    effectiveTrend === "up"   ? "text-green-600" :
    effectiveTrend === "down" ? "text-red-600"   : "text-gray-400";

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition-shadow">
      <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">
        {label}
      </p>

      <div className="flex items-end justify-between gap-2">
        <p className="text-2xl font-bold text-gray-900 leading-tight">
          {value}
        </p>
        <TrendIcon className={`w-5 h-5 mb-1 flex-shrink-0 ${trendColor}`} />
      </div>

      {momChange !== null && (
        <div className="mt-3 space-y-1">
          <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${badgeClass}`}>
            {formatChange(momChange)} vs last month
          </span>
          {vsThreeMonthAvg !== null && (
            <p className="text-xs text-gray-400">
              {formatChange(vsThreeMonthAvg)} vs 3-month avg
            </p>
          )}
        </div>
      )}

      {momChange === null && (
        <p className="mt-3 text-xs text-gray-400">No previous month data</p>
      )}
    </div>
  );
}
