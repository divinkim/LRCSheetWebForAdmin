"use client";

import { useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBalanceScale,
  faChartColumn,
  faFileDownload,
  faFileInvoiceDollar,
  faLandmark,
  faMoneyBillWave,
  faSackDollar,
} from "@fortawesome/free-solid-svg-icons";

import {
  RH_CARD,
  RH_CONTAINER,
  RHHero,
  RH_PAGE,
  RHPill,
  RHSectionTitle,
  RHStatCard,
  RH_TABLE,
  RH_TABLE_HEAD,
  RH_TABLE_ROW,
  RH_TD,
  RH_TH,
} from "@/app/dashboard/ADMIN/_ui";
import { useAccountingFiscal } from "@/app/dashboard/COMPTA/_hook";
import { AccountingFilterBar } from "@/app/dashboard/COMPTA/_filters";
import { BreakdownBars, MonthlyTrendChart } from "@/app/dashboard/COMPTA/_charts";
import {
  ACCOUNTING_CURRENCY,
  downloadCSV,
  formatAmount,
  formatDateFR,
  formatNumber,
  getDeclarationStatusLabel,
  getDeclarationTypeLabel,
  getTaxFrequencyLabel,
  getStatusTone,
} from "@/app/dashboard/COMPTA/_config";

export default function FiscalReportsPage() {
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
    periodDeclarations,
    scopedTaxes,
    scopedSalaries,
    years,
    getEnterpriseName,
  } = useAccountingFiscal();

  useEffect(() => {
    if (status === "authenticated" && !canAccess) router.replace("/home");
  }, [status, canAccess, router]);

  const balance = useMemo(() => {
    const receivables = summary.revenue - summary.fiscalCharges;
    const assets = Math.max(0, receivables) + summary.expensesPaid;
    const liabilities = summary.expensesPending + summary.fiscalPending + summary.fiscalOverdue;
    const equity = assets - liabilities;
    return { receivables, assets, liabilities, equity };
  }, [summary]);

  const exportReports = () => {
    downloadCSV(
      `rapport-comptable-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Section", "Libellé", "Montant"],
      [
        ["Compte de résultat", "Recettes reconnues", summary.revenue],
        ["Compte de résultat", "Dépenses", summary.expenses],
        ["Compte de résultat", "Charges fiscales", summary.fiscalCharges],
        ["Compte de résultat", "Résultat net estimé", summary.netResult],
        ["Bilan simplifié", "Créances commerciales nettes", balance.receivables],
        ["Bilan simplifié", "Total actif estimé", balance.assets],
        ["Bilan simplifié", "Dettes fournisseurs & dépenses en attente", summary.expensesPending],
        ["Bilan simplifié", "Obligations fiscales en attente", summary.fiscalPending + summary.fiscalOverdue],
        ["Bilan simplifié", "Total passif estimé", balance.liabilities],
        ["Bilan simplifié", "Capitaux propres estimés", balance.equity],
        ["Effectifs", "Salaires enregistrés", scopedSalaries.length],
        ["Effectifs", "Estimation masse salariale", summary.payrollEstimate],
      ]
    );
    downloadCSV(
      `detail-declarations-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Référence", "Type", "Période", "Échéance", "Montant", "Pénalité", "Statut", "Entreprise"],
      periodDeclarations.map((d) => [
        d.reference,
        getDeclarationTypeLabel(d.type),
        d.period,
        formatDateFR(d.dueDate),
        d.amount,
        d.penaltyAmount,
        getDeclarationStatusLabel(d.status),
        getEnterpriseName(d.EnterpriseId),
      ])
    );
  };

  const statementLines: { label: string; amount: number; kind: "positive" | "negative" | "total" }[] = [
    { label: "Recettes commerciales reconnues", amount: summary.revenue, kind: "positive" },
    { label: "Dépenses opérationnelles", amount: -summary.expenses, kind: "negative" },
    { label: "Obligations et charges fiscales", amount: -summary.fiscalCharges, kind: "negative" },
    { label: "Résultat net estimé", amount: summary.netResult, kind: "total" },
  ];

  return (
    <div className={RH_PAGE}>
      <div className={RH_CONTAINER}>
        <RHHero
          label="Fiscalité & Reporting"
          title="Rapports & bilan"
          description="États de synthèse calculés à partir des ventes, dépenses, salaires et déclarations fiscales de la période."
          icon={faChartColumn}
          chips={[
            { label: `${periodDeclarations.length} déclarations`, icon: faFileInvoiceDollar, tone: "blue" },
            { label: `${scopedTaxes.length} obligations fiscales`, icon: faLandmark, tone: "orange" },
          ]}
          aside={
            <div>
              <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Période</p>
              <p className="mt-1 text-xl font-extrabold text-white">
                {filters.year === "all" ? "Toutes" : filters.year}
              </p>
              <p className="text-[10px] text-slate-400">{ACCOUNTING_CURRENCY}</p>
            </div>
          }
        />

        <AccountingFilterBar
          title="Périmètre du rapport"
          subtitle="Générez vos états pour un exercice, un mois ou une entreprise donnée."
          filters={filters}
          updateFilter={updateFilter}
          resetFilters={resetFilters}
          enterprises={enterprises}
          years={years}
          isPlatformAdmin={isPlatformAdmin}
          showSearch={false}
        />

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <RHStatCard label="Chiffre d'affaires" value={summary.revenue} icon={faSackDollar} tone="emerald" loading={isLoading} caption={ACCOUNTING_CURRENCY} />
          <RHStatCard label="Total charges" value={summary.expenses + summary.fiscalCharges} icon={faMoneyBillWave} tone="orange" loading={isLoading} caption={ACCOUNTING_CURRENCY} />
          <RHStatCard label="Résultat net estimé" value={summary.netResult} icon={faBalanceScale} tone={summary.netResult >= 0 ? "emerald" : "rose"} loading={isLoading} caption={ACCOUNTING_CURRENCY} />
          <RHStatCard label="Masse salariale estimée" value={summary.payrollEstimate} icon={faLandmark} tone="blue" loading={isLoading} caption={`${scopedSalaries.length} salaires enregistrés`} />
        </section>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <section className={`${RH_CARD} space-y-5 p-5 sm:p-6`}>
            <RHSectionTitle
              eyebrow="Compte de résultat"
              title="Synthèse des produits & charges"
              subtitle="Estimation fondée sur les statuts Validée / Confirmée / Livrée / Payée pour les ventes."
            />
            <div className="divide-y divide-slate-100 dark:divide-white/[0.06]">
              {statementLines.map((line) => (
                <div key={line.label} className="flex items-center justify-between gap-4 py-3.5">
                  <span className={`text-xs ${line.kind === "total" ? "font-extrabold text-slate-900 dark:text-white" : "font-semibold text-slate-600 dark:text-slate-300"}`}>
                    {line.label}
                  </span>
                  <span className={`text-sm font-extrabold tabular-nums ${
                    line.kind === "total"
                      ? line.amount >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                      : line.amount >= 0 ? "text-slate-900 dark:text-white" : "text-rose-500"
                  }`}>
                    {line.amount > 0 ? "+" : ""}{formatNumber(line.amount)}
                  </span>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-slate-400">
              Tous les montants sont exprimés en {ACCOUNTING_CURRENCY}.
            </p>
          </section>

          <section className={`${RH_CARD} space-y-5 p-5 sm:p-6`}>
            <RHSectionTitle
              eyebrow="Bilan de gestion"
              title="Actif & passif estimatifs"
              subtitle="Agrégat de gestion, hors plan comptable officiel et amortissements."
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 dark:border-white/[0.06] dark:bg-white/[0.03]">
                <RHPill tone="blue" dot>Actif</RHPill>
                <dl className="mt-4 space-y-3 text-xs">
                  <div className="flex justify-between gap-2"><dt className="text-slate-500">Créances commerciales nettes</dt><dd className="font-bold text-slate-900 dark:text-white">{formatNumber(balance.receivables)}</dd></div>
                  <div className="flex justify-between gap-2"><dt className="text-slate-500">Dépenses réglées</dt><dd className="font-bold text-slate-900 dark:text-white">{formatNumber(summary.expensesPaid)}</dd></div>
                  <div className="flex justify-between gap-2 border-t border-slate-200 pt-2 dark:border-white/10"><dt className="font-bold text-slate-700 dark:text-slate-200">Total actif</dt><dd className="font-extrabold text-[#359ADE]">{formatAmount(balance.assets)}</dd></div>
                </dl>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 dark:border-white/[0.06] dark:bg-white/[0.03]">
                <RHPill tone="orange" dot>Passif</RHPill>
                <dl className="mt-4 space-y-3 text-xs">
                  <div className="flex justify-between gap-2"><dt className="text-slate-500">Dépenses en attente</dt><dd className="font-bold text-slate-900 dark:text-white">{formatNumber(summary.expensesPending)}</dd></div>
                  <div className="flex justify-between gap-2"><dt className="text-slate-500">Obligations fiscales</dt><dd className="font-bold text-slate-900 dark:text-white">{formatNumber(summary.fiscalPending + summary.fiscalOverdue)}</dd></div>
                  <div className="flex justify-between gap-2 border-t border-slate-200 pt-2 dark:border-white/10"><dt className="font-bold text-slate-700 dark:text-slate-200">Capitaux estimés</dt><dd className="font-extrabold text-emerald-600 dark:text-emerald-400">{formatAmount(balance.equity)}</dd></div>
                </dl>
              </div>
            </div>
          </section>
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
          <section className={`${RH_CARD} space-y-5 p-5 sm:p-6 xl:col-span-3`}>
            <RHSectionTitle eyebrow="Tendance" title="Recettes, dépenses & fiscalité" subtitle="Évolution mensuelle consolidée." />
            <MonthlyTrendChart points={monthlyTrend} loading={isLoading} />
          </section>
          <section className={`${RH_CARD} space-y-5 p-5 sm:p-6 xl:col-span-2`}>
            <RHSectionTitle eyebrow="Ventilation" title="Charges fiscales par type" subtitle="Répartition des déclarations de la période." />
            <BreakdownBars items={fiscalBreakdown} loading={isLoading} />
          </section>
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
          <section className={`${RH_CARD} space-y-5 p-5 sm:p-6 xl:col-span-2`}>
            <RHSectionTitle eyebrow="Analyse" title="Dépenses par catégorie" subtitle="Postes de charges les plus significatifs." />
            <BreakdownBars items={expenseBreakdown} loading={isLoading} />
          </section>
          <section className={`${RH_CARD} space-y-5 p-5 sm:p-6 xl:col-span-3`}>
            <RHSectionTitle
              eyebrow="Déclarations"
              title="Détail des obligations fiscales"
              subtitle="Références, échéances et statuts sur la période."
              aside={
                <button type="button" onClick={exportReports} className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-600 transition-all hover:border-[#359ADE]/40 hover:text-[#359ADE] dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-300">
                  <FontAwesomeIcon icon={faFileDownload} />
                  Exporter tout
                </button>
              }
            />
            <div className="overflow-x-auto">
              <table className={RH_TABLE}>
                <thead className={RH_TABLE_HEAD}>
                  <tr>
                    <th className={RH_TH}>Référence</th>
                    <th className={RH_TH}>Type</th>
                    <th className={RH_TH}>Échéance</th>
                    <th className={RH_TH}>Montant</th>
                    <th className={RH_TH}>Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                  {periodDeclarations.length === 0 ? (
                    <tr><td colSpan={5} className="py-8 text-center text-xs text-slate-400">Aucune déclaration sur la période.</td></tr>
                  ) : (
                    periodDeclarations.map((d) => (
                      <tr key={d.id} className={RH_TABLE_ROW}>
                        <td className={`${RH_TD} text-xs font-bold text-slate-900 dark:text-white`}>{d.reference || `#${d.id}`}</td>
                        <td className={`${RH_TD} text-xs`}>{getDeclarationTypeLabel(d.type)}</td>
                        <td className={`${RH_TD} whitespace-nowrap text-xs`}>{formatDateFR(d.dueDate)}</td>
                        <td className={`${RH_TD} whitespace-nowrap text-xs font-extrabold tabular-nums`}>{formatNumber(d.amount + d.penaltyAmount)}</td>
                        <td className={RH_TD}><RHPill tone={getStatusTone(d.status)} dot>{getDeclarationStatusLabel(d.status)}</RHPill></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <section className={`${RH_CARD} overflow-hidden`}>
          <div className="p-5 sm:p-6">
            <RHSectionTitle eyebrow="Référentiel" title="Taxes & obligations configurées" subtitle={`${scopedTaxes.length} obligation(s) dans le périmètre sélectionné.`} />
          </div>
          <div className="overflow-x-auto">
            <table className={RH_TABLE}>
              <thead className={RH_TABLE_HEAD}>
                <tr>
                  <th className={RH_TH}>Taxe</th>
                  <th className={RH_TH}>Code</th>
                  <th className={RH_TH}>Type</th>
                  <th className={RH_TH}>Taux</th>
                  <th className={RH_TH}>Fréquence</th>
                  <th className={RH_TH}>Entreprise</th>
                  <th className={RH_TH}>Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                {scopedTaxes.length === 0 ? (
                  <tr><td colSpan={7} className="py-8 text-center text-xs text-slate-400">Aucune taxe configurée.</td></tr>
                ) : (
                  scopedTaxes.map((tax) => (
                    <tr key={tax.id} className={RH_TABLE_ROW}>
                      <td className={`${RH_TD} text-xs font-bold text-slate-900 dark:text-white`}>{tax.name}</td>
                      <td className={`${RH_TD} text-xs`}>{tax.code || "—"}</td>
                      <td className={`${RH_TD} text-xs`}>{getDeclarationTypeLabel(tax.type)}</td>
                      <td className={`${RH_TD} text-xs font-bold tabular-nums`}>{tax.rate === null ? "—" : `${tax.rate}%`}</td>
                      <td className={`${RH_TD} text-xs`}>{getTaxFrequencyLabel(tax.frequency)}</td>
                      <td className={`${RH_TD} text-xs`}>{getEnterpriseName(tax.EnterpriseId)}</td>
                      <td className={RH_TD}><RHPill tone={getStatusTone(tax.status)} dot>{tax.status === "ACTIVE" ? "Active" : "Inactive"}</RHPill></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
