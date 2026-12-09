"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import type { IconDefinition } from "@fortawesome/free-solid-svg-icons";
import {
  faBoxOpen,
  faBolt,
  faBuilding,
  faBullhorn,
  faCalculator,
  faCalendarAlt,
  faChartPie,
  faCheckCircle,
  faCircleInfo,
  faCreditCard,
  faEllipsis,
  faFileDownload,
  faHandshake,
  faHourglassHalf,
  faLandmark,
  faListCheck,
  faMagnifyingGlass,
  faMoneyBillWave,
  faPen,
  faPlus,
  faRotateRight,
  faSackDollar,
  faScrewdriverWrench,
  faShieldHalved,
  faTag,
  faTowerBroadcast,
  faTrashAlt,
  faTruckFast,
} from "@fortawesome/free-solid-svg-icons";
import Swal from "sweetalert2";

import {
  RHActionButton,
  RHAsideStat,
  RH_BTN_PRIMARY,
  RH_BTN_SECONDARY,
  RH_CARD,
  RHEmptyState,
  RHField,
  RHHero,
  RHPagination,
  RHPill,
  RHStatCard,
  RHSectionTitle,
  RH_PAGE,
  RH_CONTAINER,
  RH_SEARCH_BASE,
  RH_SELECT_BASE,
  RH_SKELETON,
  RH_TABLE,
  RH_TABLE_HEAD,
  RH_TABLE_ROW,
  RH_TD,
  RH_TH,
  type RHTone,
} from "@/app/dashboard/ADMIN/_ui";
import type { ExpenseDto, ExpensePaymentMethod } from "@/types/global";
import {
  EXPENSE_CATEGORIES,
  EXPENSE_CURRENCY,
  EXPENSE_MONTHS,
  EXPENSE_PAYMENT_METHODS,
  EXPENSE_STATUSES,
  getExpenseCategoryLabel,
  getExpensePaymentMethodLabel,
  getExpenseStatusLabel,
  useExpenses,
  type NormalizedExpense,
} from "./hook";
import { ExpenseFormModal } from "./components/ExpenseFormModal";
import SearchableSelect from "@/components/SearchAbaleSelect";

const PAGE_SIZE = 10;

const CATEGORY_META: Record<string, { icon: IconDefinition; tone: RHTone }> = {
  SALARY: { icon: faMoneyBillWave, tone: "blue" },
  RENT: { icon: faBuilding, tone: "orange" },
  UTILITIES: { icon: faBolt, tone: "amber" },
  SUPPLIES: { icon: faBoxOpen, tone: "emerald" },
  TRANSPORT: { icon: faTruckFast, tone: "blue" },
  TELECOM: { icon: faTowerBroadcast, tone: "slate" },
  MAINTENANCE: { icon: faScrewdriverWrench, tone: "rose" },
  MARKETING: { icon: faBullhorn, tone: "orange" },
  TAXES: { icon: faLandmark, tone: "rose" },
  INSURANCE: { icon: faShieldHalved, tone: "emerald" },
  SERVICES: { icon: faHandshake, tone: "blue" },
  OTHER: { icon: faEllipsis, tone: "slate" },
};

const PAYMENT_METHOD_ICONS: Record<ExpensePaymentMethod, IconDefinition> = {
  CASH: faMoneyBillWave,
  MOBILE_MONEY: faSackDollar,
  BANK_TRANSFER: faBuilding,
  CARD: faCreditCard,
  CHECK: faTag,
  OTHER: faEllipsis,
};

const STATUS_TONES: Record<string, RHTone> = {
  PAID: "emerald",
  PENDING: "orange",
};

const formatNumber = (value: number) =>
  new Intl.NumberFormat("fr-FR").format(Number.isFinite(value) ? value : 0);

const formatAmount = (value: number) => `${formatNumber(value)} ${EXPENSE_CURRENCY}`;

const formatCompactAmount = (value: number) => {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1).replace(/\.0$/, "")}k`;
  return formatNumber(value);
};

const formatDate = (value: string) => {
  if (!value) return "-";
  const normalized = value.length === 10 ? `${value}T00:00:00` : value;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const escapeCSV = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;

const getCategoryMeta = (value: string) => CATEGORY_META[value] ?? CATEGORY_META.OTHER;

const getYearLabel = (year: number | "all") => (year === "all" ? "Toutes les années" : String(year));

export default function ExpensesJournalPage() {
  const router = useRouter();

  const {
    status,
    canAccess,
    isPlatformAdmin,
    sessionEnterpriseId,
    isLoading,
    isSaving,
    error,
    enterprises,
    filters,
    updateFilter,
    resetFilters,
    filteredEntries,
    stats,
    categoryBreakdown,
    monthlyTrend,
    years,
    getEnterpriseName,
    saveExpense,
    deleteExpense,
  } = useExpenses();

  const [page, setPage] = useState(1);
  const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null);
  const [selectedEntry, setSelectedEntry] = useState<NormalizedExpense | null>(null);

  useEffect(() => {
    if (status === "authenticated" && !canAccess) {
      router.replace("/home");
    }
  }, [status, canAccess, router]);

  useEffect(() => {
    setPage(1);
  }, [filters]);

  const maxPage = Math.max(1, Math.ceil(filteredEntries.length / PAGE_SIZE));

  useEffect(() => {
    if (page > maxPage) setPage(maxPage);
  }, [page, maxPage]);

  const currentEntries = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredEntries.slice(start, start + PAGE_SIZE);
  }, [filteredEntries, page]);

  const maxTrendAmount = useMemo(
    () => Math.max(...monthlyTrend.map((item) => item.amount), 1),
    [monthlyTrend]
  );

  const defaultEnterpriseId = isPlatformAdmin
    ? filters.enterpriseId !== "all"
      ? filters.enterpriseId
      : enterprises[0]?.id ?? null
    : sessionEnterpriseId || enterprises[0]?.id || null;
  const columnCount = isPlatformAdmin ? 8 : 7;

  const guardAccess = useCallback(
    (action: () => void) => {
      if (!canAccess) {
        Swal.fire({
          icon: "warning",
          title: "Accès restreint",
          text: "Vous n'avez pas les droits nécessaires pour effectuer cette action.",
          customClass: {
            confirmButton:
              "bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg px-5 py-2.5 shadow-sm transition-colors",
          },
        });
        return;
      }
      action();
    },
    [canAccess]
  );

  const openCreate = () => {
    guardAccess(() => {
      setSelectedEntry(null);
      setModalMode("create");
    });
  };

  const openEdit = (entry: NormalizedExpense) => {
    guardAccess(() => {
      setSelectedEntry(entry);
      setModalMode("edit");
    });
  };

  const closeModal = () => {
    setModalMode(null);
    setSelectedEntry(null);
  };

  const handleSave = (draft: ExpenseDto, expenseId?: number) => {
    if (!canAccess) {
      guardAccess(() => {});
      return;
    }

    void saveExpense(draft, expenseId).then((saved) => {
      if (saved) closeModal();
    });
  };

  const handleDelete = (entry: NormalizedExpense) => {
    guardAccess(() => {
      Swal.fire({
        icon: "warning",
        title: "Confirmer la suppression",
        html: `Supprimer l'écriture <b>${entry.label}</b> d'un montant de <b>${formatAmount(
          entry.amount
        )}</b> ?`,
        showCancelButton: true,
        cancelButtonText: "Annuler",
        confirmButtonText: "Oui, supprimer",
        confirmButtonColor: "#ef4444",
        cancelButtonColor: "#64748b",
        customClass: {
          popup: "dark:bg-slate-800 dark:text-white rounded-xl border dark:border-slate-700",
        },
      }).then((result) => {
        if (!result.isConfirmed) return;
        void deleteExpense(entry.id);
      });
    });
  };

  const exportToCSV = useCallback(() => {
    const headers = [
      "Date",
      "Libellé",
      "Catégorie",
      "Entreprise",
      `Montant (${EXPENSE_CURRENCY})`,
      "Mode de paiement",
      "Statut",
      "Fournisseur",
      "Référence",
      "Observation",
    ];

    const rows = filteredEntries.map((entry) => [
      escapeCSV(formatDate(entry.date)),
      escapeCSV(entry.label),
      escapeCSV(getExpenseCategoryLabel(entry.category)),
      escapeCSV(getEnterpriseName(entry.EnterpriseId)),
      entry.amount,
      escapeCSV(getExpensePaymentMethodLabel(entry.paymentMethod)),
      escapeCSV(getExpenseStatusLabel(entry.status)),
      escapeCSV(entry.supplier),
      escapeCSV(entry.reference),
      escapeCSV(entry.note),
    ]);

    const csvContent = [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");
    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `journal_depenses_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [filteredEntries, getEnterpriseName]);

  const hasActiveFilters =
    filters.search !== "" ||
    filters.category !== "all" ||
    filters.paymentMethod !== "all" ||
    filters.status !== "all" ||
    filters.month !== "all" ||
    filters.year !== "all" ||
    filters.enterpriseId !== "all";

  return (
    <main className={RH_PAGE}>
      <div
        aria-hidden
        className="pointer-events-none absolute -right-32 -top-40 h-[420px] w-[420px] rounded-full bg-[#359ADE]/[0.06] blur-[110px]"
      />
      <div className={RH_CONTAINER}>
        <RHHero
          label="Gestion comptable"
          title="Journal des dépenses"
          description="Enregistrez, catégorisez et suivez toutes les sorties de trésorerie de l'entreprise dans un journal centralisé."
          icon={faCalculator}
          chips={[
            { label: "Comptabilité", icon: faMoneyBillWave },
            { label: `${stats.count} écriture(s)`, icon: faListCheck, tone: "orange" },
          ]}
          aside={
            <RHAsideStat
              label="Total dépenses"
              value={formatNumber(stats.total)}
              caption={EXPENSE_CURRENCY}
              icon={faSackDollar}
              loading={isLoading}
            />
          }
        />

        <section className="space-y-4">
          <RHSectionTitle
            eyebrow="Vue d'ensemble"
            title="Indicateurs du journal"
            subtitle="Synthèse des écritures correspondant à la sélection courante."
            aside={
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Moyenne {formatAmount(stats.average)} / écriture
              </div>
            }
          />
          <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <RHStatCard
              label="Total dépenses"
              value={stats.total}
              icon={faSackDollar}
              tone="blue"
              loading={isLoading}
              caption="Montant cumulé"
            />
            <RHStatCard
              label="Montant payé"
              value={stats.paid}
              icon={faCheckCircle}
              tone="emerald"
              loading={isLoading}
              caption="Dépenses réglées"
            />
            <RHStatCard
              label="En attente"
              value={stats.pending}
              icon={faHourglassHalf}
              tone="orange"
              loading={isLoading}
              caption="À régler"
            />
            <RHStatCard
              label="Écritures"
              value={stats.count}
              icon={faListCheck}
              tone="rose"
              loading={isLoading}
              caption="Lignes du journal"
            />
          </div>
        </section>

        {error && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300">
            <FontAwesomeIcon icon={faCircleInfo} className="mr-2" />
            {error}
          </div>
        )}

        <section className="grid min-w-0 gap-4 lg:grid-cols-3">
          <div className={`${RH_CARD} min-w-0 p-5 sm:p-6 lg:col-span-2`}>
            <RHSectionTitle
              eyebrow="Analyse"
              title="Répartition par catégorie"
              subtitle="Poids de chaque poste de dépense dans la sélection."
              aside={
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#359ADE]/10 text-[#359ADE] dark:text-[#8ccfff]">
                  <FontAwesomeIcon icon={faChartPie} />
                </div>
              }
            />

            <div className="mt-5 space-y-4">
              {categoryBreakdown.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 px-4 py-10 text-center text-xs text-slate-500 dark:border-white/10 dark:text-slate-400">
                  <FontAwesomeIcon icon={faChartPie} className="mb-3 text-xl text-slate-300" />
                  <p>Aucune donnée à analyser pour le moment.</p>
                </div>
              ) : (
                categoryBreakdown.map((item) => {
                  const meta = getCategoryMeta(item.value);
                  return (
                    <div key={item.value} className="space-y-2">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#359ADE]/10 text-[#359ADE] dark:text-[#8ccfff] ${
                              meta.tone === "orange"
                                ? "bg-[#FFAB02]/10 text-[#d18c00] dark:text-[#FFAB02]"
                                : meta.tone === "emerald"
                                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                  : meta.tone === "rose"
                                    ? "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                                    : meta.tone === "amber"
                                      ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                                      : meta.tone === "slate"
                                        ? "bg-slate-500/10 text-slate-600 dark:text-slate-300"
                                        : ""
                            }`}
                          >
                            <FontAwesomeIcon icon={meta.icon} className="text-xs" />
                          </span>
                          <span className="truncate text-sm font-semibold text-slate-700 dark:text-slate-200">
                            {item.label}
                          </span>
                        </div>
                        <div className="shrink-0 text-right">
                          <span className="text-sm font-bold text-slate-900 dark:text-white">
                            {formatAmount(item.amount)}
                          </span>
                          <span className="ml-2 text-[10px] font-semibold text-slate-400">
                            {item.percentage}%
                          </span>
                        </div>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-white/[0.06]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#359ADE] to-[#8ccfff]"
                          style={{ width: `${Math.max(item.percentage, 2)}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className={`${RH_CARD} min-w-0 p-5 sm:p-6`}>
            <RHSectionTitle
              eyebrow="Tendance"
              title="6 derniers mois"
              subtitle="Évolution des dépenses enregistrées."
            />

            <div className="mt-6 flex h-44 items-end gap-2">
              {monthlyTrend.map((item) => {
                const height = Math.max(4, Math.round((item.amount / maxTrendAmount) * 100));
                return (
                  <div
                    key={`${item.year}-${item.month}`}
                    className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                  >
                    <span className="text-[9px] font-semibold text-slate-400">
                      {item.amount > 0 ? formatCompactAmount(item.amount) : "—"}
                    </span>
                    <div className="flex w-full flex-1 items-end">
                      <div
                        title={`${EXPENSE_MONTHS[item.month]} ${item.year} : ${formatAmount(
                          item.amount
                        )}`}
                        className="w-full rounded-t-lg bg-gradient-to-t from-[#359ADE] to-[#8ccfff] transition-all hover:from-[#2387c8]"
                        style={{ height: `${height}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="min-w-0 space-y-4">
          <RHSectionTitle
            eyebrow="Répertoire"
            title="Écritures du journal"
            subtitle="Filtrez et gérez les dépenses enregistrées."
            aside={
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                {filteredEntries.length} résultat(s)
              </div>
            }
          />
        </section>

        <div className={`${RH_CARD} min-w-0 p-3 sm:p-4`}>
          <div className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative min-w-0 flex-1">
              <FontAwesomeIcon
                icon={faMagnifyingGlass}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400"
              />
              <input
                type="text"
                placeholder="Rechercher un libellé, un fournisseur, une référence..."
                value={filters.search}
                onChange={(event) => updateFilter("search", event.target.value)}
                className={RH_SEARCH_BASE}
              />
            </div>

            <div className="flex min-w-0 flex-col gap-2 sm:flex-row lg:shrink-0">
              <button
                type="button"
                onClick={exportToCSV}
                disabled={filteredEntries.length === 0}
                className={RH_BTN_SECONDARY}
                title="Exporter au format CSV"
              >
                <FontAwesomeIcon icon={faFileDownload} />
                <span>Exporter CSV</span>
              </button>

              <button type="button" onClick={openCreate} className={RH_BTN_PRIMARY}>
                <FontAwesomeIcon icon={faPlus} />
                <span>Nouvelle dépense</span>
              </button>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
            <RHField label="Catégorie">
              <select
                value={filters.category}
                onChange={(event) => updateFilter("category", event.target.value)}
                className={RH_SELECT_BASE}
              >
                <option value="all">Toutes les catégories</option>
                {EXPENSE_CATEGORIES.map((category) => (
                  <option key={category.value} value={category.value}>
                    {category.label}
                  </option>
                ))}
              </select>
            </RHField>

            <RHField label="Statut">
              <select
                value={filters.status}
                onChange={(event) => updateFilter("status", event.target.value)}
                className={RH_SELECT_BASE}
              >
                <option value="all">Tous les statuts</option>
                {EXPENSE_STATUSES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </RHField>

            <RHField label="Paiement">
              <select
                value={filters.paymentMethod}
                onChange={(event) => updateFilter("paymentMethod", event.target.value)}
                className={RH_SELECT_BASE}
              >
                <option value="all">Tous les modes</option>
                {EXPENSE_PAYMENT_METHODS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </RHField>

            <RHField label="Mois">
              <select
                value={filters.month}
                onChange={(event) =>
                  updateFilter("month", event.target.value === "all" ? "all" : Number(event.target.value))
                }
                className={RH_SELECT_BASE}
              >
                <option value="all">Tous les mois</option>
                {EXPENSE_MONTHS.map((month, index) => (
                  <option key={month} value={index}>
                    {month}
                  </option>
                ))}
              </select>
            </RHField>

            <RHField label="Année">
              <select
                value={filters.year}
                onChange={(event) =>
                  updateFilter("year", event.target.value === "all" ? "all" : Number(event.target.value))
                }
                className={RH_SELECT_BASE}
              >
                <option value="all">Toutes les années</option>
                {years.map((year) => (
                  <option key={year} value={year}>
                    {getYearLabel(year)}
                  </option>
                ))}
              </select>
            </RHField>

            {isPlatformAdmin ? (
              <RHField label="Entreprise">
                <SearchableSelect
                  value={filters.enterpriseId}
                  options={[
                    { value: "all", title: "Toutes les entreprises" },
                    ...enterprises.map((enterprise) => ({
                      value: enterprise.id,
                      title: enterprise.name,
                    })),
                  ]}
                  onChange={(value) =>
                    updateFilter("enterpriseId", value === "all" ? "all" : Number(value))
                  }
                  placeholder="Toutes les entreprises"
                  searchPlaceholder="Rechercher une entreprise..."
                  className="h-11 py-0"
                />
              </RHField>
            ) : (
              <div className="flex items-end">
                <button
                  type="button"
                  onClick={resetFilters}
                  disabled={!hasActiveFilters}
                  className={`${RH_BTN_SECONDARY} w-full`}
                >
                  <FontAwesomeIcon icon={faRotateRight} />
                  <span>Réinitialiser</span>
                </button>
              </div>
            )}
          </div>

          {isPlatformAdmin && (
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={resetFilters}
                disabled={!hasActiveFilters}
                className={RH_BTN_SECONDARY}
              >
                <FontAwesomeIcon icon={faRotateRight} />
                <span>Réinitialiser les filtres</span>
              </button>
            </div>
          )}
        </div>

        <div className={`${RH_CARD} min-w-0 overflow-hidden`}>
          <div className="w-full min-w-0 max-w-full overflow-x-auto">
            <table className={RH_TABLE}>
              <thead className={RH_TABLE_HEAD}>
                <tr>
                  <th className={`${RH_TH} px-5`}>Date</th>
                  <th className={`${RH_TH} px-5`}>Libellé</th>
                  <th className={`${RH_TH} px-5`}>Catégorie</th>
                  {isPlatformAdmin && <th className={`${RH_TH} px-5`}>Entreprise</th>}
                  <th className={`${RH_TH} px-5`}>Paiement</th>
                  <th className={`${RH_TH} px-5`}>Statut</th>
                  <th className={`${RH_TH} px-5 text-right`}>Montant</th>
                  <th className={`${RH_TH} px-5 text-right`}>Actions</th>
                </tr>
              </thead>

              <tbody>
                {isLoading ? (
                  Array.from({ length: 6 }).map((_, index) => (
                    <tr key={index} className="animate-pulse">
                      <td className={RH_TD}><div className={`h-4 w-24 ${RH_SKELETON}`} /></td>
                      <td className={RH_TD}><div className={`h-4 w-40 ${RH_SKELETON}`} /></td>
                      <td className={RH_TD}><div className={`h-4 w-28 ${RH_SKELETON}`} /></td>
                      {isPlatformAdmin && (
                        <td className={RH_TD}><div className={`h-4 w-28 ${RH_SKELETON}`} /></td>
                      )}
                      <td className={RH_TD}><div className={`h-4 w-24 ${RH_SKELETON}`} /></td>
                      <td className={RH_TD}><div className={`h-4 w-20 ${RH_SKELETON}`} /></td>
                      <td className={RH_TD}><div className={`ml-auto h-4 w-24 ${RH_SKELETON}`} /></td>
                      <td className={RH_TD}>
                        <div className="flex items-center justify-end gap-2">
                          <div className={`h-8 w-8 rounded-lg ${RH_SKELETON}`} />
                          <div className={`h-8 w-8 rounded-lg ${RH_SKELETON}`} />
                        </div>
                      </td>
                    </tr>
                  ))
                ) : currentEntries.length > 0 ? (
                  currentEntries.map((entry) => {
                    const meta = getCategoryMeta(entry.category);
                    return (
                      <tr key={entry.id} className={RH_TABLE_ROW}>
                        <td className={`${RH_TD} whitespace-nowrap text-slate-600 dark:text-slate-400`}>
                          <span className="flex items-center gap-2">
                            <FontAwesomeIcon icon={faCalendarAlt} className="text-xs text-slate-400" />
                            {formatDate(entry.date)}
                          </span>
                        </td>
                        <td className={RH_TD}>
                          <p className="font-semibold text-slate-900 dark:text-slate-100">{entry.label}</p>
                          <p className="mt-0.5 text-[11px] text-slate-400">
                            {[entry.supplier, entry.reference].filter(Boolean).join(" · ") || "—"}
                          </p>
                        </td>
                        <td className={RH_TD}>
                          <RHPill tone={meta.tone}>
                            <FontAwesomeIcon icon={meta.icon} />
                            {getExpenseCategoryLabel(entry.category)}
                          </RHPill>
                        </td>
                        {isPlatformAdmin && (
                          <td className={`${RH_TD} whitespace-nowrap text-slate-600 dark:text-slate-400`}>
                            {getEnterpriseName(entry.EnterpriseId)}
                          </td>
                        )}
                        <td className={`${RH_TD} whitespace-nowrap text-slate-600 dark:text-slate-400`}>
                          <span className="flex items-center gap-2">
                            <FontAwesomeIcon
                              icon={PAYMENT_METHOD_ICONS[entry.paymentMethod] ?? faEllipsis}
                              className="text-xs text-slate-400"
                            />
                            {getExpensePaymentMethodLabel(entry.paymentMethod)}
                          </span>
                        </td>
                        <td className={RH_TD}>
                          <RHPill tone={STATUS_TONES[entry.status] ?? "slate"} dot>
                            {getExpenseStatusLabel(entry.status)}
                          </RHPill>
                        </td>
                        <td
                          className={`${RH_TD} whitespace-nowrap text-right font-bold tabular-nums ${
                            entry.status === "PAID"
                              ? "text-slate-900 dark:text-white"
                              : "text-[#d18c00] dark:text-[#FFAB02]"
                          }`}
                        >
                          {formatAmount(entry.amount)}
                        </td>
                        <td className={RH_TD}>
                          <div className="flex items-center justify-end gap-1">
                            <RHActionButton
                              icon={faPen}
                              title="Modifier"
                              tone="orange"
                              onClick={() => openEdit(entry)}
                            />
                            <RHActionButton
                              icon={faTrashAlt}
                              title="Supprimer"
                              tone="rose"
                              onClick={() => handleDelete(entry)}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <RHEmptyState
                    icon={faCalculator}
                    title="Aucune dépense enregistrée."
                    description="Aucune écriture ne correspond à votre recherche. Ajoutez une nouvelle dépense pour démarrer le journal."
                    colSpan={columnCount}
                    action={
                      <button type="button" onClick={openCreate} className={RH_BTN_PRIMARY}>
                        <FontAwesomeIcon icon={faPlus} />
                        Nouvelle dépense
                      </button>
                    }
                  />
                )}
              </tbody>
            </table>
          </div>

          <RHPagination
            page={page}
            maxPage={maxPage}
            total={filteredEntries.length}
            from={filteredEntries.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}
            to={Math.min(page * PAGE_SIZE, filteredEntries.length)}
            onPageChange={setPage}
          />
        </div>
      </div>

      {modalMode && (
        <ExpenseFormModal
          key={modalMode === "edit" ? `edit-${selectedEntry?.id ?? "entry"}` : "create"}
          mode={modalMode}
          entry={selectedEntry}
          enterprises={enterprises}
          isPlatformAdmin={isPlatformAdmin}
          isSaving={isSaving}
          defaultEnterpriseId={defaultEnterpriseId}
          onClose={closeModal}
          onSubmit={handleSave}
        />
      )}
    </main>
  );
}
