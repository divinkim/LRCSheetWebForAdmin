"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowRight,
  faBalanceScale,
  faCalendarDay,
  faChartColumn,
  faFileDownload,
  faFileInvoiceDollar,
  faLandmark,
  faMoneyBillWave,
  faReceipt,
  faSackDollar,
  faScaleBalanced,
  faShieldHalved,
  faTriangleExclamation,
} from "@fortawesome/free-solid-svg-icons";

import {
  RHAsideStat,
  RH_BTN_SECONDARY,
  RH_CARD,
  RH_CONTAINER,
  RHHero,
  RH_PAGE,
  RHPill,
  RHSectionTitle,
  RHStatCard,
} from "@/app/dashboard/ADMIN/_ui";
import type { RHTone } from "@/app/dashboard/ADMIN/_ui";
import { useAccountingFiscal } from "../_hook";
import { AccountingFilterBar } from "../_filters";
import { BreakdownBars, MonthlyTrendChart } from "../_charts";
import {
  ACCOUNTING_CURRENCY,
  downloadCSV,
  formatAmount,
  formatDateFR,
  formatNumber,
  getDeclarationStatusLabel,
  getDeclarationTypeLabel,
  getStatusTone,
} from "../_config";

const QUICK_LINKS = [
  { href: "/dashboard/COMPTA/journal", title: "Journal comptable", description: "Dépenses, déclarations et ventes consolidées", icon: faReceipt, tone: "blue" as RHTone },
  { href: "/dashboard/FISCAL/calendar", title: "Échéancier fiscal", description: "Suivi des échéances et régularisations", icon: faCalendarDay, tone: "orange" as RHTone },
  { href: "/dashboard/FISCAL/reports", title: "Rapports & bilan", description: "Synthèse exhaustive et exports CSV", icon: faChartColumn, tone: "emerald" as RHTone },
  { href: "/dashboard/COMPTA/expenses", title: "Dépenses", description: "Saisie et suivi des justificatifs", icon: faMoneyBillWave, tone: "slate" as RHTone },
];

export default function AccountingOverviewPage() {
  const router = useRouter();
  const {
    status,
    canAccess,
    isPlatformAdmin,
    isLoading,
    enterprises,
    filters,
    updateFilter,
    resetFilters,
    summary,
    monthlyTrend,
    expenseBreakdown,
    fiscalBreakdown,
    deadlines,
    years,
    periodDeclarations,
    getEnterpriseName,
  } = useAccountingFiscal();

  useEffect(() => {
    if (status === "authenticated" && !canAccess) router.replace("/home");
  }, [status, canAccess, router]);

  const exportOverview = () => {
    const indicators: (string | number)[][] = [
      ["Recettes reconnues", summary.revenue],
      ["Dépenses", summary.expenses],
      ["Charges fiscales", summary.fiscalCharges],
      ["Résultat net estimé", summary.netResult],
      ["Estimation masse salariale", summary.payrollEstimate],
      ["Fiscalité réglée", summary.fiscalPaid],
      ["Fiscalité en attente", summary.fiscalPending],
      ["Fiscalité en retard", summary.fiscalOverdue],
      ["Pénalités", summary.penalties],
    ];
    const declarationRows: (string | number)[][] = periodDeclarations.map((d) => [
      d.reference,
      getDeclarationTypeLabel(d.type),
      d.period,
      formatDateFR(d.dueDate),
      d.amount,
      d.penaltyAmount,
      getDeclarationStatusLabel(d.status),
      getEnterpriseName(d.EnterpriseId),
    ]);
    downloadCSV(
      `synthese-comptable-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Indicateur", "Valeur"],
      indicators
    );
    downloadCSV(
      `declarations-periode-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Référence", "Type", "Période", "Échéance", "Montant", "Pénalité", "Statut", "Entreprise"],
      declarationRows
    );
  };

  return (
    <div className={RH_PAGE}>
      <div className={RH_CONTAINER}>
        <RHHero
          label="Comptabilité & Fiscalité"
          title="Synthèse comptable & fiscale"
          description="Vue consolidée des recettes, dépenses et obligations fiscales, calculée à partir des données métier en temps réel."
          icon={faScaleBalanced}
          chips={[
            { label: `${summary.declarationCount} déclarations`, icon: faFileInvoiceDollar, tone: "blue" },
            { label: `${summary.expenseCount} dépenses`, icon: faReceipt, tone: "orange" },
            { label: `${summary.saleCount} ventes`, icon: faSackDollar, tone: "emerald" },
          ]}
          aside={
            <RHAsideStat
              label="Résultat net estimé"
              value={formatNumber(summary.netResult)}
              caption={ACCOUNTING_CURRENCY}
              icon={faBalanceScale}
              loading={isLoading}
            />
          }
        />

        <AccountingFilterBar
          title="Périmètre d'analyse"
          subtitle="Affinez la synthèse par période, année et entreprise."
          filters={filters}
          updateFilter={updateFilter}
          resetFilters={resetFilters}
          enterprises={enterprises}
          years={years}
          isPlatformAdmin={isPlatformAdmin}
          showSearch={false}
          aside={
            <button type="button" onClick={exportOverview} className={RH_BTN_SECONDARY} disabled={isLoading}>
              <FontAwesomeIcon icon={faFileDownload} />
              Exporter CSV
            </button>
          }
        />

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <RHStatCard label="Recettes reconnues" value={summary.revenue} icon={faSackDollar} tone="emerald" loading={isLoading} caption={`${ACCOUNTING_CURRENCY} · ventes validées`} />
          <RHStatCard label="Dépenses" value={summary.expenses} icon={faMoneyBillWave} tone="blue" loading={isLoading} caption={`${summary.expensesPaid.toLocaleString("fr-FR")} réglées`} />
          <RHStatCard label="Charges fiscales" value={summary.fiscalCharges} icon={faLandmark} tone="orange" loading={isLoading} caption={`${summary.activeTaxes} taxes actives`} />
          <RHStatCard label="Résultat net estimé" value={summary.netResult} icon={faBalanceScale} tone={summary.netResult >= 0 ? "emerald" : "rose"} loading={isLoading} caption="Recettes − dépenses − fiscalité" />
        </section>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <RHStatCard label="Fiscalité réglée" value={summary.fiscalPaid} icon={faShieldHalved} tone="emerald" loading={isLoading} caption="Déclarations payées" />
          <RHStatCard label="Fiscalité en attente" value={summary.fiscalPending} icon={faFileInvoiceDollar} tone="amber" loading={isLoading} caption="À déclarer ou à régler" />
          <RHStatCard label="Fiscalité en retard" value={summary.fiscalOverdue} icon={faTriangleExclamation} tone="rose" loading={isLoading} caption="Échéances dépassées" />
          <RHStatCard label="Pénalités" value={summary.penalties} icon={faCalendarDay} tone="rose" loading={isLoading} caption={`Estimation paie : ${formatNumber(summary.payrollEstimate)} ${ACCOUNTING_CURRENCY}`} />
        </section>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
          <section className={`${RH_CARD} space-y-5 p-5 sm:p-6 xl:col-span-3`}>
            <RHSectionTitle eyebrow="Évolution" title="Tendance mensuelle" subtitle="Six mois glissants autour de la période sélectionnée." />
            <MonthlyTrendChart points={monthlyTrend} loading={isLoading} />
          </section>
          <section className={`${RH_CARD} space-y-5 p-5 sm:p-6 xl:col-span-2`}>
            <RHSectionTitle eyebrow="Répartition" title="Dépenses par catégorie" subtitle="Poids de chaque poste sur la période." />
            <BreakdownBars items={expenseBreakdown} loading={isLoading} />
          </section>
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
          <section className={`${RH_CARD} space-y-5 p-5 sm:p-6 xl:col-span-2`}>
            <RHSectionTitle eyebrow="Obligations" title="Fiscalité par type" subtitle="Montants et pénalités par nature d'obligation." />
            <BreakdownBars items={fiscalBreakdown} loading={isLoading} />
          </section>
          <section className={`${RH_CARD} space-y-4 p-5 sm:p-6 xl:col-span-3`}>
            <RHSectionTitle eyebrow="à traiter" title="Prochaines échéances" subtitle="Déclarations prioritaires sur la période." />
            {deadlines.filter((d) => d.bucket !== "SETTLED").length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">Aucune échéance ouverte sur cette période.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                {deadlines.filter((d) => d.bucket !== "SETTLED").slice(0, 5).map((item) => (
                  <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-slate-800 dark:text-slate-100">
                        {item.reference || item.type} · {getEnterpriseName(item.EnterpriseId)}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        Échéance {formatDateFR(item.dueDate)} · {item.period || "—"}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-extrabold tabular-nums text-slate-900 dark:text-white">{formatAmount(item.amount + item.penaltyAmount)}</span>
                      <RHPill tone={getStatusTone(item.status)} dot>{getDeclarationStatusLabel(item.status)}</RHPill>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {QUICK_LINKS.map((link) => (
            <Link key={link.href} href={link.href} className={`${RH_CARD} group flex items-start justify-between gap-4 p-5 transition-all hover:-translate-y-1 hover:shadow-lg`}>
              <div className="min-w-0">
                <RHPill tone={link.tone} dot>Accès rapide</RHPill>
                <p className="mt-3 text-sm font-bold text-slate-900 dark:text-white">{link.title}</p>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{link.description}</p>
              </div>
              <FontAwesomeIcon icon={link.icon} className="mt-1 shrink-0 text-lg text-[#359ADE] transition-transform group-hover:translate-x-1" />
              <FontAwesomeIcon icon={faArrowRight} className="sr-only" />
            </Link>
          ))}
        </section>
      </div>
    </div>
  );
}
