import { KpiCard } from "./KpiCard";
import {
  formatCurrency,
  formatPct,
  formatMultiplier,
  type KpiComparison,
} from "@/lib/analytics";

interface KpiData {
  spend:          KpiComparison;
  leads:          KpiComparison;
  purchases:      KpiComparison;
  roas:           KpiComparison;
  ctr:            KpiComparison;
  cpc:            KpiComparison;
  cpm:            KpiComparison;
  cost_per_result: KpiComparison;
}

interface KpiGridProps {
  kpis: KpiData;
}

export function KpiGrid({ kpis }: KpiGridProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-4">
      <KpiCard
        label="Spend"
        value={formatCurrency(kpis.spend.current)}
        comparison={kpis.spend}
        higherIsBetter={false}
      />
      <KpiCard
        label="Leads"
        value={kpis.leads.current?.toLocaleString() ?? "N/A"}
        comparison={kpis.leads}
      />
      <KpiCard
        label="ROAS"
        value={formatMultiplier(kpis.roas.current)}
        comparison={kpis.roas}
      />
      <KpiCard
        label="CPC"
        value={formatCurrency(kpis.cpc.current)}
        comparison={kpis.cpc}
        higherIsBetter={false}
      />
      <KpiCard
        label="CPM"
        value={formatCurrency(kpis.cpm.current)}
        comparison={kpis.cpm}
        higherIsBetter={false}
      />
      <KpiCard
        label="CTR"
        value={formatPct(kpis.ctr.current)}
        comparison={kpis.ctr}
      />
    </div>
  );
}
