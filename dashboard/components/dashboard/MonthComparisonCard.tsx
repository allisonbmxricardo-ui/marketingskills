import { formatCurrency, formatChange, type KpiComparison } from "@/lib/analytics";

interface MonthComparisonCardProps {
  currentLabel:   string;  // e.g., "May 2025"
  previousLabel:  string;  // e.g., "Apr 2025"
  spend:          KpiComparison;
  leads:          KpiComparison;
  roas:           KpiComparison;
  costPerResult:  KpiComparison;
  purchases:      KpiComparison;
}

function Row({
  label,
  current,
  previous,
  threeMonthAvg,
  momChange,
}: {
  label:         string;
  current:       string;
  previous:      string;
  threeMonthAvg: string;
  momChange:     number | null;
}) {
  const changeColor =
    momChange === null ? "text-gray-400" :
    momChange > 0 ? "text-green-600" :
    momChange < 0 ? "text-red-600" : "text-gray-500";

  return (
    <tr className="border-t border-gray-100 hover:bg-gray-50 transition-colors">
      <td className="py-3 pr-4 text-sm font-medium text-gray-700">{label}</td>
      <td className="py-3 px-4 text-sm font-semibold text-gray-900 text-right">{current}</td>
      <td className="py-3 px-4 text-sm text-gray-600 text-right">{previous}</td>
      <td className="py-3 px-4 text-sm text-gray-600 text-right">{threeMonthAvg}</td>
      <td className={`py-3 pl-4 text-sm font-medium text-right ${changeColor}`}>
        {momChange !== null ? formatChange(momChange) : "N/A"}
      </td>
    </tr>
  );
}

export function MonthComparisonCard({
  currentLabel,
  previousLabel,
  spend,
  leads,
  roas,
  costPerResult,
  purchases,
}: MonthComparisonCardProps) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-100">
        <h2 className="font-semibold text-gray-900">Month Comparison</h2>
        <p className="text-sm text-gray-500 mt-0.5">Performance across periods</p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-50">
              <th className="py-3 pr-4 text-xs font-medium text-gray-500 uppercase tracking-wide text-left pl-6">
                Metric
              </th>
              <th className="py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wide text-right">
                {currentLabel}
              </th>
              <th className="py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wide text-right">
                {previousLabel}
              </th>
              <th className="py-3 px-4 text-xs font-medium text-gray-500 uppercase tracking-wide text-right">
                3-Month Avg
              </th>
              <th className="py-3 pl-4 pr-6 text-xs font-medium text-gray-500 uppercase tracking-wide text-right">
                MoM Change
              </th>
            </tr>
          </thead>
          <tbody className="pl-6">
            <tr><td colSpan={5} className="pl-6">
              <Row
                label="Spend"
                current={formatCurrency(spend.current)}
                previous={formatCurrency(spend.previous)}
                threeMonthAvg={formatCurrency(spend.threeMonthAvg)}
                momChange={spend.momChange}
              />
            </td></tr>
            <Row
              label="Leads"
              current={leads.current?.toLocaleString() ?? "N/A"}
              previous={leads.previous?.toLocaleString() ?? "N/A"}
              threeMonthAvg={leads.threeMonthAvg?.toFixed(0) ?? "N/A"}
              momChange={leads.momChange}
            />
            <Row
              label="Purchases"
              current={purchases.current?.toLocaleString() ?? "N/A"}
              previous={purchases.previous?.toLocaleString() ?? "N/A"}
              threeMonthAvg={purchases.threeMonthAvg?.toFixed(0) ?? "N/A"}
              momChange={purchases.momChange}
            />
            <Row
              label="ROAS"
              current={roas.current != null ? `${roas.current.toFixed(2)}×` : "N/A"}
              previous={roas.previous != null ? `${roas.previous.toFixed(2)}×` : "N/A"}
              threeMonthAvg={roas.threeMonthAvg != null ? `${roas.threeMonthAvg.toFixed(2)}×` : "N/A"}
              momChange={roas.momChange}
            />
            <Row
              label="Cost / Result"
              current={formatCurrency(costPerResult.current)}
              previous={formatCurrency(costPerResult.previous)}
              threeMonthAvg={formatCurrency(costPerResult.threeMonthAvg)}
              momChange={costPerResult.momChange ? -costPerResult.momChange : null}
            />
          </tbody>
        </table>
      </div>
    </div>
  );
}
