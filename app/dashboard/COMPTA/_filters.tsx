"use client";

import { useMemo } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faMagnifyingGlass, faRotateRight } from "@fortawesome/free-solid-svg-icons";

import SearchableSelect from "@/components/SearchAbaleSelect";
import {
  RH_BTN_SECONDARY,
  RH_CARD,
  RH_FIELD_BASE,
  RHField,
  RHSectionTitle,
} from "@/app/dashboard/ADMIN/_ui";
import { cn } from "@/lib/utils";
import type { AccountingFilters } from "@/types/global";
import type { ReactNode } from "react";
import {
  ACCOUNTING_MONTHS,
  DECLARATION_STATUSES,
  DECLARATION_TYPES,
  EXPENSE_STATUSES,
  JOURNAL_SOURCES,
} from "./_config";

export function AccountingFilterBar({
  title,
  subtitle,
  filters,
  updateFilter,
  resetFilters,
  enterprises,
  years,
  isPlatformAdmin,
  showSearch = true,
  showSource = false,
  showStatus = false,
  showType = false,
  statusScope = "all",
  aside,
}: {
  title: string;
  subtitle: string;
  filters: AccountingFilters;
  updateFilter: <K extends keyof AccountingFilters>(key: K, value: AccountingFilters[K]) => void;
  resetFilters: () => void;
  enterprises: { id: number; name: string }[];
  years: number[];
  isPlatformAdmin: boolean;
  showSearch?: boolean;
  showSource?: boolean;
  showStatus?: boolean;
  showType?: boolean;
  statusScope?: "all" | "declaration" | "expense";
  aside?: ReactNode;
}) {
  const monthOptions = useMemo(
    () => [{ value: "all", title: "Toutes les périodes" }, ...ACCOUNTING_MONTHS.map((m, i) => ({ value: i, title: m }))],
    []
  );
  const yearOptions = useMemo(
    () => [{ value: "all", title: "Toutes les années" }, ...years.map((y) => ({ value: y, title: String(y) }))],
    [years]
  );
  const enterpriseOptions = useMemo(
    () => [{ value: "all", title: "Toutes les entreprises" }, ...enterprises.map((e) => ({ value: e.id, title: e.name }))],
    [enterprises]
  );
  const sourceOptions = useMemo(
    () => [{ value: "all", title: "Toutes les sources" }, ...JOURNAL_SOURCES.map((s) => ({ value: s.value, title: s.label }))],
    []
  );
  const typeOptions = useMemo(
    () => [{ value: "all", title: "Tous les types" }, ...DECLARATION_TYPES.map((t) => ({ value: t.value, title: t.label }))],
    []
  );
  const statusOptions = useMemo(() => {
    const base =
      statusScope === "declaration"
        ? DECLARATION_STATUSES
        : statusScope === "expense"
          ? EXPENSE_STATUSES
          : [...DECLARATION_STATUSES, ...EXPENSE_STATUSES.filter((s) => s.value === "PAID" || s.value === "PENDING")];
    const unique = new Map<string, string>();
    for (const status of base) unique.set(status.value, status.label);
    return [{ value: "all", title: "Tous les statuts" }, ...[...unique.entries()].map(([value, title]) => ({ value, title }))];
  }, [statusScope]);

  const hasActiveFilters =
    filters.search !== "" ||
    filters.source !== "all" ||
    filters.status !== "all" ||
    filters.type !== "all" ||
    filters.month !== "all" ||
    filters.year !== "all" ||
    filters.enterpriseId !== "all";

  return (
    <section className={`${RH_CARD} space-y-5 p-5 sm:p-6`}>
      <RHSectionTitle
        eyebrow="Recherche & filtres"
        title={title}
        subtitle={subtitle}
        aside={<div className="flex flex-wrap items-center gap-2">
          {hasActiveFilters && (
            <button type="button" onClick={resetFilters} className={RH_BTN_SECONDARY}>
              <FontAwesomeIcon icon={faRotateRight} />
              Réinitialiser
            </button>
          )}
          {aside}
        </div>}
      />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {showSearch && (
          <RHField label="Recherche">
            <div className="relative">
              <FontAwesomeIcon icon={faMagnifyingGlass} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-slate-400" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) => updateFilter("search", e.target.value)}
                placeholder="Référence, libellé, autorité..."
                className={cn(RH_FIELD_BASE, "h-11 pl-10 py-0")}
              />
            </div>
          </RHField>
        )}
        {showSource && (
          <RHField label="Source">
            <SearchableSelect
              value={filters.source}
              options={sourceOptions}
              onChange={(v) => updateFilter("source", String(v) as AccountingFilters["source"])}
              placeholder="Toutes les sources"
              className="h-11 py-0"
            />
          </RHField>
        )}
        {showType && (
          <RHField label="Type fiscal">
            <SearchableSelect
              value={filters.type}
              options={typeOptions}
              onChange={(v) => updateFilter("type", String(v))}
              placeholder="Tous les types"
              className="h-11 py-0"
            />
          </RHField>
        )}
        {showStatus && (
          <RHField label="Statut">
            <SearchableSelect
              value={filters.status}
              options={statusOptions}
              onChange={(v) => updateFilter("status", String(v))}
              placeholder="Tous les statuts"
              className="h-11 py-0"
            />
          </RHField>
        )}
        <RHField label="Mois">
          <SearchableSelect
            value={filters.month}
            options={monthOptions}
            onChange={(v) => updateFilter("month", v === "all" ? "all" : Number(v))}
            placeholder="Toutes les périodes"
            className="h-11 py-0"
          />
        </RHField>
        <RHField label="Année">
          <SearchableSelect
            value={filters.year}
            options={yearOptions}
            onChange={(v) => updateFilter("year", v === "all" ? "all" : Number(v))}
            placeholder="Toutes les années"
            className="h-11 py-0"
          />
        </RHField>
        {isPlatformAdmin && (
          <RHField label="Entreprise">
            <SearchableSelect
              value={filters.enterpriseId}
              options={enterpriseOptions}
              onChange={(v) => updateFilter("enterpriseId", v === "all" ? "all" : Number(v))}
              placeholder="Toutes les entreprises"
              className="h-11 py-0"
            />
          </RHField>
        )}
      </div>
    </section>
  );
}
