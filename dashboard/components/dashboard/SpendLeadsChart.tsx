"use client";

import { useEffect, useState } from "react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer,
} from "recharts";

interface ChartDataPoint {
  month:       string;
  spend:       number;
  leads:       number;
  purchases:   number;
  impressions: number;
  clicks:      number;
}

interface SpendLeadsChartProps {
  clientSlug: string;
}

export function SpendLeadsChart({ clientSlug }: SpendLeadsChartProps) {
  const [data,    setData]    = useState<ChartDataPoint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/dashboard/chart?client=${encodeURIComponent(clientSlug)}`)
      .then((r) => r.json())
      .then((res) => { setData(res.data ?? []); setLoading(false); })
      .catch(() => setLoading(false));
  }, [clientSlug]);

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <div className="h-64 flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border-4 border-brand-500 border-t-transparent animate-spin" />
        </div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
        <p className="text-sm text-gray-500 text-center py-12">No chart data available yet.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
      <div className="mb-4">
        <h2 className="font-semibold text-gray-900">Spend & Leads Trend</h2>
        <p className="text-sm text-gray-500">12-month performance overview</p>
      </div>

      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={data} margin={{ top: 4, right: 16, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
          <XAxis
            dataKey="month"
            tick={{ fontSize: 12, fill: "#6B7280" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            yAxisId="spend"
            orientation="left"
            tick={{ fontSize: 12, fill: "#6B7280" }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
          />
          <YAxis
            yAxisId="leads"
            orientation="right"
            tick={{ fontSize: 12, fill: "#6B7280" }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              borderRadius: "12px",
              border: "1px solid #E5E7EB",
              boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1)",
              fontSize: "12px",
            }}
            formatter={(value: number, name: string) => {
              if (name === "Spend") return [`$${value.toLocaleString()}`, name];
              return [value.toLocaleString(), name];
            }}
          />
          <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "16px" }} />
          <Line
            yAxisId="spend"
            type="monotone"
            dataKey="spend"
            name="Spend"
            stroke="#4F46E5"
            strokeWidth={2.5}
            dot={{ fill: "#4F46E5", r: 3 }}
            activeDot={{ r: 5 }}
          />
          <Line
            yAxisId="leads"
            type="monotone"
            dataKey="leads"
            name="Leads"
            stroke="#10B981"
            strokeWidth={2.5}
            dot={{ fill: "#10B981", r: 3 }}
            activeDot={{ r: 5 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
