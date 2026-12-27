"use client";

import { useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCalendarDay,
  faCheck,
  faCircleCheck,
  faFileDownload,
  faFileInvoiceDollar,
  faTriangleExclamation,
} from "@fortawesome/free-solid-svg-icons";

import {
  RH_BTN_SECONDARY,
  RH_CARD,
  RH_CONTAINER,
  RHHero,
  RH_PAGE,
  RHPill,
  RHSectionTitle,
  RHStatCard,
  type RHTone,
} from "@/app/dashboard/ADMIN/_ui";
import type { FiscalDeadline, FiscalDeadlineBucket } from "@/types/global";
import { useAccountingFiscal } from "@/app/dashboard/COMPTA/_hook";
import { AccountingFilterBar } from "@/app/dashboard/COMPTA/_filters";
import {
  ACCOUNTING_CURRENCY,
  downloadCSV,
  formatAmount,
  formatDateFR,
  formatNumber,
  getDeclarationStatusLabel,
  getDeclarationTypeLabel,
  getStatusTone,
} from "@/app/dashboard/COMPTA/_config";

const BUCKETS: { key: FiscalDeadlineBucket; title: string; subtitle: string; tone: RHTone }[] = [
  { key: "OVERDUE", title: "Échéances dépassées", subtitle: "Régularisation immédiate requise", tone: "rose" },
  { key: "SOON", title: "À venir sous 30 jours", subtitle: "À préparer ou à régler", tone: "orange" },
  { key: "LATER", title: "Échéances ultérieures", subtitle: "Planification à moyen terme", tone: "blue" },
  { key: "SETTLED", title: "Déclarations réglées", subtitle: "Obligations soldées", tone: "emerald" },
];

export default function FiscalCalendarPage() {
  const router = useRouter();
  const {
    status,
    canAccess,
    isPlatformAdmin,
    isLoading,
    isSaving,
    enterprises,
    filters,
    updateFilter,
    resetFilters,
    deadlines,
    years,
    getEnterpriseName,
    updateDeclarationStatus,
  } = useAccountingFiscal();

  useEffect(() => {
    if (status === "authenticated" && !canAccess) router.replace("/home");
  }, [status, canAccess, router]);

  const grouped = useMemo(() => {
    const map = new Map<FiscalDeadlineBucket, FiscalDeadline[]>(BUCKETS.map((b) => [b.key, []]));
    for (const item of deadlines) map.get(item.bucket)?.push(item);
    return map;
  }, [deadlines]);

  const openCount = (grouped.get("OVERDUE")?.length ?? 0) + (grouped.get("SOON")?.length ?? 0);
  const openAmount = [...(grouped.get("OVERDUE") ?? []), ...(grouped.get("SOON") ?? [])]
    .reduce((sum, d) => sum + d.amount + d.penaltyAmount, 0);
  const overduePenalties = deadlines.reduce((sum, d) => sum + d.penaltyAmount, 0);

  const exportCalendar = () => {
    const header = ["Référence", "Type", "Période", "Échéance", "Jours restants", "Montant", "Pénalité", "Statut", "Autorité", "Entreprise"];
    const data = deadlines.map((d) => [
      d.reference,
      getDeclarationTypeLabel(d.type),
      d.period,
      formatDateFR(d.dueDate),
      d.daysUntil,
      d.amount,
      d.penaltyAmount,
      getDeclarationStatusLabel(d.status),
      d.authority,
      getEnterpriseName(d.EnterpriseId),
    ]);
    downloadCSV(`echeancier-fiscal-${new Date().toISOString().slice(0, 10)}.csv`, header, data);
  };

  return (
    <div className={RH_PAGE}>
      <div className={RH_CONTAINER}>
        <RHHero
          label="Fiscalité"
          title="Échéancier fiscal"
          description="Anticipez les déclarations et obligations par échéance, avec suivi des retards et actions de régularisation rapides."
          icon={faCalendarDay}
          chips={[
            { label: `${openCount} échéance(s) ouverte(s)`, icon: faFileInvoiceDollar, tone: "orange" },
            { label: `Échéances réglées : ${grouped.get("SETTLED")?.length ?? 0}`, icon: faCircleCheck, tone: "emerald" },
          ]}
          aside={
            <RHAsideStatSummary amount={openAmount} loading={isLoading} />
          }
        />

        <AccountingFilterBar
          title="Filtrer l'échéancier"
          subtitle="Ciblez une période, un type de déclaration ou une entreprise."
          filters={filters}
          updateFilter={updateFilter}
          resetFilters={resetFilters}
          enterprises={enterprises}
          years={years}
          isPlatformAdmin={isPlatformAdmin}
          showType
          showStatus
          statusScope="declaration"
          aside={
            <button type="button" onClick={exportCalendar} className={RH_BTN_SECONDARY} disabled={isLoading}>
              <FontAwesomeIcon icon={faFileDownload} />
              Exporter CSV
            </button>
          }
        />

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <RHStatCard label="En retard" value={grouped.get("OVERDUE")?.length ?? 0} icon={faTriangleExclamation} tone="rose" loading={isLoading} />
          <RHStatCard label="Sous 30 jours" value={grouped.get("SOON")?.length ?? 0} icon={faCalendarDay} tone="orange" loading={isLoading} />
          <RHStatCard label="Montant à régler" value={openAmount} icon={faFileInvoiceDollar} tone="amber" loading={isLoading} caption={ACCOUNTING_CURRENCY} />
          <RHStatCard label="Pénalités cumulées" value={overduePenalties} icon={faTriangleExclamation} tone="rose" loading={isLoading} caption={ACCOUNTING_CURRENCY} />
        </section>

        {BUCKETS.map((bucket) => {
          const items = grouped.get(bucket.key) ?? [];
          return (
            <section key={bucket.key} className={`${RH_CARD} overflow-hidden`}>
              <div className="p-5 sm:p-6">
                <RHSectionTitle
                  eyebrow="Échéancier"
                  title={bucket.title}
                  subtitle={bucket.subtitle}
                  tone={bucket.tone}
                  aside={<RHPill tone={bucket.tone} dot>{items.length} déclaration(s)</RHPill>}
                />
              </div>
              {items.length === 0 ? (
                <p className="border-t border-slate-100 px-6 py-8 text-center text-xs text-slate-400 dark:border-white/[0.06]">
                  Aucune déclaration dans cette catégorie.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 border-t border-slate-100 dark:divide-white/[0.06] dark:border-white/[0.06]">
                  {items.map((item) => (
                    <div key={item.id} className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <RHPill tone={getStatusTone(item.status)} dot>{getDeclarationStatusLabel(item.status)}</RHPill>
                          <span className="text-[11px] font-bold text-slate-400">
                            {getDeclarationTypeLabel(item.type)}{item.period ? ` · ${item.period}` : ""}
                          </span>
                        </div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                          {item.reference || `Déclaration #${item.id}`} · {getEnterpriseName(item.EnterpriseId)}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Échéance : <span className="font-semibold">{formatDateFR(item.dueDate)}</span>
                          {item.authority ? ` · ${item.authority}` : ""}
                          {item.bucket !== "SETTLED" ? ` · ${item.daysUntil >= 0 ? `J-${item.daysUntil}` : `J+${Math.abs(item.daysUntil)}`}` : ""}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-4">
                        <div className="text-right">
                          <p className="text-sm font-extrabold tabular-nums text-slate-900 dark:text-white">
                            {formatAmount(item.amount + item.penaltyAmount)}
                          </p>
                          {item.penaltyAmount > 0 && (
                            <p className="text-[11px] font-semibold text-rose-500">dont {formatNumber(item.penaltyAmount)} de pénalité</p>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {item.status !== "DECLARED" && item.status !== "PAID" && (
                            <button
                              type="button"
                              disabled={isSaving}
                              onClick={() => updateDeclarationStatus(item.id, "DECLARED")}
                              className={RH_BTN_SECONDARY}
                            >
                              <FontAwesomeIcon icon={faFileInvoiceDollar} />
                              Déclarée
                            </button>
                          )}
                          {item.status !== "PAID" && (
                            <button
                              type="button"
                              disabled={isSaving}
                              onClick={() => updateDeclarationStatus(item.id, "PAID")}
                              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#359ADE] px-4 text-xs font-bold text-white shadow-md shadow-[#359ADE]/20 transition-all hover:bg-[#2387c8] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <FontAwesomeIcon icon={faCheck} />
                              Payée
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}

function RHAsideStatSummary({ amount, loading }: { amount: number; loading: boolean }) {
  return (
    <>
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FFAB02] text-[#10243E]">
        <FontAwesomeIcon icon={faFileInvoiceDollar} className="text-lg" />
      </div>
      <div>
        <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">À régler</p>
        <p className="mt-1 text-2xl font-extrabold text-white">{loading ? "..." : formatNumber(amount)}</p>
        <p className="text-[10px] text-slate-400">{ACCOUNTING_CURRENCY}</p>
      </div>
    </>
  );
}
