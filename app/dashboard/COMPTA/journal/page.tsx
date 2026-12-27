"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowDown,
  faArrowUp,
  faFileDownload,
  faFileInvoiceDollar,
  faMagnifyingGlass,
  faMoneyBillWave,
  faReceipt,
} from "@fortawesome/free-solid-svg-icons";

import {
  RH_BTN_SECONDARY,
  RH_CARD,
  RH_CONTAINER,
  RHEmptyState,
  RHHero,
  RH_PAGE,
  RHPagination,
  RHPill,
  RHSectionTitle,
  RHStatCard,
  RH_TABLE,
  RH_TABLE_HEAD,
  RH_TABLE_ROW,
  RH_TD,
  RH_TH,
  type RHTone,
} from "@/app/dashboard/ADMIN/_ui";
import type { AccountingJournalEntry } from "@/types/global";
import { useAccountingFiscal } from "../_hook";
import { AccountingFilterBar } from "../_filters";
import {
  ACCOUNTING_CURRENCY,
  downloadCSV,
  formatDateFR,
  formatNumber,
  getDeclarationStatusLabel,
  getExpenseStatusLabel,
  getJournalSourceLabel,
  getStatusTone,
} from "../_config";

const PAGE_SIZE = 12;

const SOURCE_TONES: Record<string, RHTone> = {
  EXPENSE: "blue",
  FISCAL_DECLARATION: "orange",
  SALE: "emerald",
};

const SOURCE_ICONS = {
  EXPENSE: faMoneyBillWave,
  FISCAL_DECLARATION: faFileInvoiceDollar,
  SALE: faReceipt,
};

function getEntryStatusLabel(entry: AccountingJournalEntry) {
  if (entry.source === "FISCAL_DECLARATION") return getDeclarationStatusLabel(String(entry.status));
  if (entry.source === "EXPENSE") return getExpenseStatusLabel(String(entry.status));
  return String(entry.status ?? "").replace(/_/g, " ");
}

export default function AccountingJournalPage() {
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
    filteredJournal,
    years,
    getEnterpriseName,
    updateDeclarationStatus,
    updateExpenseStatus,
  } = useAccountingFiscal();

  const [page, setPage] = useState(1);

  useEffect(() => {
    if (status === "authenticated" && !canAccess) router.replace("/home");
  }, [status, canAccess, router]);

  useEffect(() => {
    setPage(1);
  }, [filters]);

  const totals = useMemo(() => {
    let debits = 0;
    let credits = 0;
    for (const entry of filteredJournal) {
      if (entry.direction === "DEBIT") debits += entry.amount;
      else credits += entry.amount;
    }
    return { debits, credits };
  }, [filteredJournal]);

  const maxPage = Math.max(1, Math.ceil(filteredJournal.length / PAGE_SIZE));
  const currentPage = Math.min(page, maxPage);
  const rows = filteredJournal.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const exportJournal = () => {
    const header = ["Date", "Source", "Référence", "Libellé", "Catégorie", "Sens", "Montant", "Statut", "Entreprise", "Note"];
    const data = filteredJournal.map((entry) => [
      formatDateFR(entry.date),
      getJournalSourceLabel(entry.source),
      entry.reference,
      entry.label,
      entry.category,
      entry.direction === "DEBIT" ? "Débit" : "Crédit",
      entry.amount,
      getEntryStatusLabel(entry),
      getEnterpriseName(entry.EnterpriseId),
      entry.note,
    ]);
    downloadCSV(`journal-comptable-${new Date().toISOString().slice(0, 10)}.csv`, header, data);
  };

  const onQuickAction = async (entry: AccountingJournalEntry) => {
    if (entry.source === "FISCAL_DECLARATION" && String(entry.status) !== "PAID") {
      await updateDeclarationStatus(entry.sourceId, "PAID");
    } else if (entry.source === "EXPENSE" && String(entry.status) !== "PAID") {
      await updateExpenseStatus(entry.sourceId, "PAID");
    }
  };

  return (
    <div className={RH_PAGE}>
      <div className={RH_CONTAINER}>
        <RHHero
          label="Comptabilité"
          title="Journal comptable unifié"
          description="Chronologie consolidée des dépenses, déclarations fiscales et ventes, avec rapprochement débit / crédit."
          icon={faReceipt}
          chips={[
            { label: `${filteredJournal.length} écritures`, icon: faReceipt, tone: "blue" },
            { label: `${ACCOUNTING_CURRENCY}`, icon: faMoneyBillWave, tone: "orange" },
          ]}
          aside={
            <RHStatCard label="Total débits" value={totals.debits} icon={faArrowDown} tone="orange" loading={isLoading} />
          }
        />

        <AccountingFilterBar
          title="Filtrer le journal"
          subtitle="Combinez recherche, source, statut et période pour isoler les écritures."
          filters={filters}
          updateFilter={updateFilter}
          resetFilters={resetFilters}
          enterprises={enterprises}
          years={years}
          isPlatformAdmin={isPlatformAdmin}
          showSource
          showStatus
          aside={
            <button type="button" onClick={exportJournal} className={RH_BTN_SECONDARY} disabled={isLoading}>
              <FontAwesomeIcon icon={faFileDownload} />
              Exporter CSV
            </button>
          }
        />

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <RHStatCard label="Écritures affichées" value={filteredJournal.length} icon={faMagnifyingGlass} tone="blue" loading={isLoading} />
          <RHStatCard label="Total débits" value={totals.debits} icon={faArrowDown} tone="orange" loading={isLoading} caption="Dépenses & charges fiscales" />
          <RHStatCard label="Total crédits" value={totals.credits} icon={faArrowUp} tone="emerald" loading={isLoading} caption="Recettes commerciales" />
        </section>

        <section className={`${RH_CARD} overflow-hidden`}>
          <div className="p-5 sm:p-6">
            <RHSectionTitle
              eyebrow="Grand livre"
              title="Détail des écritures"
              subtitle={`Page ${currentPage} sur ${maxPage} · ${filteredJournal.length} résultat(s)`}
            />
          </div>
          <div className="overflow-x-auto">
            <table className={RH_TABLE}>
              <thead className={RH_TABLE_HEAD}>
                <tr>
                  <th className={RH_TH}>Date</th>
                  <th className={RH_TH}>Source</th>
                  <th className={RH_TH}>Référence / Libellé</th>
                  <th className={RH_TH}>Catégorie</th>
                  <th className={RH_TH}>Sens</th>
                  <th className={RH_TH}>Montant</th>
                  <th className={RH_TH}>Statut</th>
                  <th className={RH_TH}>Entreprise</th>
                  <th className={RH_TH}>Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                {isLoading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 9 }).map((__, j) => (
                        <td key={j} className={RH_TD}><div className="h-4 animate-pulse rounded bg-slate-200 dark:bg-white/[0.06]" /></td>
                      ))}
                    </tr>
                  ))
                ) : rows.length === 0 ? (
                  <RHEmptyState
                    colSpan={9}
                    icon={faMagnifyingGlass}
                    title="Aucune écriture trouvée"
                    description="Ajustez les filtres ou la période pour afficher des opérations."
                    action={<button type="button" onClick={resetFilters} className={RH_BTN_SECONDARY}>Réinitialiser les filtres</button>}
                  />
                ) : (
                  rows.map((entry) => {
                    const tone = getStatusTone(String(entry.status));
                    const canPay =
                      (entry.source === "FISCAL_DECLARATION" || entry.source === "EXPENSE") &&
                      String(entry.status) !== "PAID";
                    return (
                      <tr key={entry.id} className={RH_TABLE_ROW}>
                        <td className={`${RH_TD} whitespace-nowrap text-xs font-semibold`}>{formatDateFR(entry.date)}</td>
                        <td className={RH_TD}>
                          <RHPill tone={SOURCE_TONES[entry.source]} dot>
                            <FontAwesomeIcon icon={SOURCE_ICONS[entry.source]} />
                            {getJournalSourceLabel(entry.source)}
                          </RHPill>
                        </td>
                        <td className={`${RH_TD} max-w-[280px]`}>
                          <p className="truncate text-xs font-bold text-slate-900 dark:text-white">{entry.label}</p>
                          <p className="truncate text-[11px] text-slate-400">{entry.reference || "—"}</p>
                        </td>
                        <td className={`${RH_TD} text-xs`}>{entry.category || "—"}</td>
                        <td className={RH_TD}>
                          <span className={`inline-flex items-center gap-1 text-xs font-bold ${entry.direction === "DEBIT" ? "text-orange-600 dark:text-orange-400" : "text-emerald-600 dark:text-emerald-400"}`}>
                            <FontAwesomeIcon icon={entry.direction === "DEBIT" ? faArrowDown : faArrowUp} />
                            {entry.direction === "DEBIT" ? "Débit" : "Crédit"}
                          </span>
                        </td>
                        <td className={`${RH_TD} whitespace-nowrap text-xs font-extrabold tabular-nums text-slate-900 dark:text-white`}>
                          {formatNumber(entry.amount)}
                        </td>
                        <td className={RH_TD}><RHPill tone={tone} dot>{getEntryStatusLabel(entry)}</RHPill></td>
                        <td className={`${RH_TD} text-xs`}>{getEnterpriseName(entry.EnterpriseId)}</td>
                        <td className={RH_TD}>
                          {canPay ? (
                            <button
                              type="button"
                              disabled={isSaving}
                              onClick={() => onQuickAction(entry)}
                              className="text-[11px] font-bold text-[#359ADE] hover:underline disabled:opacity-40"
                            >
                              Marquer payé
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <div className="border-t border-slate-100 p-4 dark:border-white/[0.06]">
            <RHPagination
              page={currentPage}
              maxPage={maxPage}
              total={filteredJournal.length}
              from={filteredJournal.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1}
              to={Math.min(currentPage * PAGE_SIZE, filteredJournal.length)}
              onPageChange={setPage}
            />
          </div>
        </section>
      </div>
    </div>
  );
}
