"use client";

import type { AccountingBreakdownItem, AccountingMonthlyPoint } from "@/types/global";
import { cn } from "@/lib/utils";
import { formatAmount, formatNumber } from "./_config";

const BAR_TONES = ["bg-[#359ADE]", "bg-[#FFAB02]", "bg-rose-500", "bg-emerald-500", "bg-violet-500", "bg-cyan-500"];

export function MonthlyTrendChart({ points, loading }: { points: AccountingMonthlyPoint[]; loading?: boolean }) {
  const max = Math.max(
    1,
    ...points.flatMap((p) => [p.revenue, p.expenses, p.fiscal])
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />Recettes</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#359ADE]" />Dépenses</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#FFAB02]" />Fiscalité</span>
      </div>
      {loading ? (
        <div className="grid h-48 grid-cols-6 items-end gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-full animate-pulse rounded-t-xl bg-slate-200 dark:bg-white/[0.06]" />
          ))}
        </div>
      ) : (
        <div className="grid h-52 grid-cols-6 items-end gap-2 sm:gap-4">
          {points.map((point) => (
            <div key={`${point.year}-${point.month}`} className="flex h-full flex-col items-center justify-end gap-2">
              <div className="flex h-full w-full items-end justify-center gap-1 sm:gap-1.5">
                <div
                  title={`Recettes : ${formatAmount(point.revenue)}`}
                  style={{ height: `${Math.max(2, (point.revenue / max) * 100)}%` }}
                  className="w-2.5 rounded-t-md bg-emerald-500/90 transition-all sm:w-3.5"
                />
                <div
                  title={`Dépenses : ${formatAmount(point.expenses)}`}
                  style={{ height: `${Math.max(2, (point.expenses / max) * 100)}%` }}
                  className="w-2.5 rounded-t-md bg-[#359ADE]/90 transition-all sm:w-3.5"
                />
                <div
                  title={`Fiscalité : ${formatAmount(point.fiscal)}`}
                  style={{ height: `${Math.max(2, (point.fiscal / max) * 100)}%` }}
                  className="w-2.5 rounded-t-md bg-[#FFAB02]/90 transition-all sm:w-3.5"
                />
              </div>
              <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500">{point.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function BreakdownBars({
  items,
  loading,
  emptyLabel = "Aucune donnée sur la période sélectionnée.",
}: {
  items: AccountingBreakdownItem[];
  loading?: boolean;
  emptyLabel?: string;
}) {
  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-8 animate-pulse rounded-lg bg-slate-200 dark:bg-white/[0.06]" />
        ))}
      </div>
    );
  }
  if (items.length === 0) {
    return <p className="py-6 text-center text-xs text-slate-400">{emptyLabel}</p>;
  }

  return (
    <div className="space-y-3.5">
      {items.map((item, index) => (
        <div key={item.value} className="space-y-1.5">
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="truncate font-semibold text-slate-700 dark:text-slate-200">{item.label}</span>
            <span className="shrink-0 font-bold tabular-nums text-slate-900 dark:text-white">
              {formatNumber(item.amount + (item.penalty ?? 0))} <span className="font-medium text-slate-400">({item.percentage}%)</span>
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/[0.06]">
            <div
              style={{ width: `${Math.max(3, item.percentage)}%` }}
              className={cn("h-full rounded-full transition-all", BAR_TONES[index % BAR_TONES.length])}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
