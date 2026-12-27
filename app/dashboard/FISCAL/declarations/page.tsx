"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import type { IconDefinition } from "@fortawesome/free-solid-svg-icons";
import { faBuilding, faCalculator, faCalendarAlt, faChartPie, faCircleInfo, faFileDownload, faFileInvoice, faLandmark, faMagnifyingGlass, faPen, faPlus, faRotateRight, faSackDollar, faTrashAlt } from "@fortawesome/free-solid-svg-icons";
import Swal from "sweetalert2";

import { RHActionButton, RHAsideStat, RH_BTN_PRIMARY, RH_BTN_SECONDARY, RH_CARD, RHEmptyState, RHField, RHHero, RHPagination, RHPill, RHStatCard, RHSectionTitle, RH_PAGE, RH_CONTAINER, RH_SEARCH_BASE, RH_SKELETON, RH_TABLE, RH_TABLE_HEAD, RH_TABLE_ROW, RH_TD, RH_TH, type RHTone } from "@/app/dashboard/ADMIN/_ui";
import { cn } from "@/lib/utils";
import type { FiscalDeclarationDto, FiscalDeclarationStatus } from "@/types/global";
import { FISCAL_CURRENCY, FISCAL_DECLARATION_STATUSES, FISCAL_DECLARATION_TYPES, FISCAL_MONTHS, getFiscalStatusLabel, getFiscalTypeLabel, useFiscalDeclarations, type NormalizedFiscalDeclaration } from "./hook";
import { DeclarationFormModal } from "./components/DeclarationFormModal";
import SearchableSelect from "@/components/SearchAbaleSelect";

const PAGE_SIZE = 10;
const STATUS_TONES: Record<FiscalDeclarationStatus, RHTone> = { PAID: "emerald", DECLARED: "blue", PENDING: "amber", DRAFT: "slate", OVERDUE: "rose" };
const TYPE_ICONS: Record<string, IconDefinition> = { TVA: faCalculator, IS: faLandmark, IRPP: faFileInvoice, CNPS: faBuilding, CFP: faChartPie, PATENTE: faFileInvoice, CAC: faChartPie, RETENUE_SOURCE: faSackDollar, IMPOT: faLandmark, OTHER: faFileInvoice };

const formatNumber = (v: number) => new Intl.NumberFormat("fr-FR").format(Number.isFinite(v) ? v : 0);
const formatAmount = (v: number) => `${formatNumber(v)} ${FISCAL_CURRENCY}`;
const formatDate = (v: string) => { if (!v) return "-"; const d = new Date(v.length === 10 ? `${v}T00:00:00` : v); return Number.isNaN(d.getTime()) ? "-" : d.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" }); };
const escapeCSV = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;

export default function FiscalDeclarationsPage() {
  const router = useRouter();
  const { status, canAccess, isPlatformAdmin, sessionEnterpriseId, isLoading, isSaving, error, enterprises, filters, updateFilter, resetFilters, filteredEntries, stats, years, getEnterpriseName, saveDeclaration, deleteDeclaration } = useFiscalDeclarations();
  const [page, setPage] = useState(1);
  const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null);
  const [selected, setSelected] = useState<NormalizedFiscalDeclaration | null>(null);

  useEffect(() => { if (status === "authenticated" && !canAccess) router.replace("/home"); }, [status, canAccess, router]);
  useEffect(() => { setPage(1); }, [filters]);
  const maxPage = Math.max(1, Math.ceil(filteredEntries.length / PAGE_SIZE));
  useEffect(() => { if (page > maxPage) setPage(maxPage); }, [page, maxPage]);
  const currentEntries = useMemo(() => { const start = (page - 1) * PAGE_SIZE; return filteredEntries.slice(start, start + PAGE_SIZE); }, [filteredEntries, page]);

  const defaultEnterpriseId = isPlatformAdmin ? (filters.enterpriseId !== "all" ? filters.enterpriseId : enterprises[0]?.id ?? null) : (sessionEnterpriseId || enterprises[0]?.id || null);
  const columnCount = isPlatformAdmin ? 9 : 8;

  const guard = useCallback((action: () => void) => { if (!canAccess) { Swal.fire({ icon: "warning", title: "Accès restreint", text: "Vous n'avez pas les droits nécessaires pour effectuer cette action." }); return; } action(); }, [canAccess]);
  const openCreate = () => guard(() => { setSelected(null); setModalMode("create"); });
  const openEdit = (entry: NormalizedFiscalDeclaration) => guard(() => { setSelected(entry); setModalMode("edit"); });
  const closeModal = () => { setModalMode(null); setSelected(null); };
  const handleSave = (draft: FiscalDeclarationDto, id?: number) => { if (!canAccess) { guard(() => {}); return; } void saveDeclaration(draft, id).then((saved) => { if (saved) closeModal(); }); };
  const handleDelete = (entry: NormalizedFiscalDeclaration) => guard(() => { Swal.fire({ icon: "warning", title: "Confirmer la suppression", html: `Supprimer la déclaration <b>${getFiscalTypeLabel(entry.type)}</b> (${entry.period}) ?`, showCancelButton: true, cancelButtonText: "Annuler", confirmButtonText: "Oui, supprimer", confirmButtonColor: "#ef4444" }).then((r) => { if (r.isConfirmed) void deleteDeclaration(entry.id); }); });

  const exportToCSV = useCallback(() => {
    const headers = ["Référence", "Type", "Période", "Échéance", "Entreprise", `Montant (${FISCAL_CURRENCY})`, `Pénalités (${FISCAL_CURRENCY})`, "Statut", "Autorité", "Observation"];
    const rows = filteredEntries.map((e) => [escapeCSV(e.reference), escapeCSV(getFiscalTypeLabel(e.type)), escapeCSV(e.period), escapeCSV(formatDate(e.dueDate)), escapeCSV(getEnterpriseName(e.EnterpriseId)), e.amount, e.penaltyAmount, escapeCSV(getFiscalStatusLabel(e.status)), escapeCSV(e.authority), escapeCSV(e.note)]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = url; link.download = `declarations_fiscales_${new Date().toISOString().slice(0, 10)}.csv`; document.body.appendChild(link); link.click(); document.body.removeChild(link); URL.revokeObjectURL(url);
  }, [filteredEntries, getEnterpriseName]);

  const hasActiveFilters = filters.search !== "" || filters.type !== "all" || filters.status !== "all" || filters.month !== "all" || filters.year !== "all" || filters.enterpriseId !== "all";
  const typeOptions = useMemo(() => [{ value: "all", title: "Tous les types" }, ...FISCAL_DECLARATION_TYPES.map((t) => ({ value: t.value, title: t.label }))], []);
  const statusOptions = useMemo(() => [{ value: "all", title: "Tous les statuts" }, ...FISCAL_DECLARATION_STATUSES.map((s) => ({ value: s.value, title: s.label }))], []);
  const monthOptions = useMemo(() => [{ value: "all", title: "Tous les mois" }, ...FISCAL_MONTHS.map((m, i) => ({ value: i, title: m }))], []);
  const yearOptions = useMemo(() => [{ value: "all", title: "Toutes les années" }, ...years.map((y) => ({ value: y, title: String(y) }))], [years]);
  const enterpriseOptions = useMemo(() => [{ value: "all", title: "Toutes les entreprises" }, ...enterprises.map((e) => ({ value: e.id, title: e.name }))], [enterprises]);

  return (
    <main className={RH_PAGE}>
      <div aria-hidden className="pointer-events-none absolute -right-32 -top-40 h-[420px] w-[420px] rounded-full bg-[#359ADE]/[0.06] blur-[110px]" />
      <div className={RH_CONTAINER}>
        <RHHero label="Fiscalité" title="Déclarations fiscales" description="Suivez les déclarations, échéances et paiements fiscaux de l'entreprise." icon={faLandmark}
          chips={[{ label: "Fiscalité", icon: faChartPie }, { label: `${stats.count} déclaration(s)`, icon: faFileInvoice, tone: "orange" }]}
          aside={<RHAsideStat label="Total dû" value={formatNumber(stats.total)} caption={FISCAL_CURRENCY} icon={faSackDollar} loading={isLoading} />} />

        <section className="space-y-4">
          <RHSectionTitle eyebrow="Vue d'ensemble" title="Indicateurs fiscaux" subtitle="Synthèse des déclarations sur la sélection courante." />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <RHStatCard label="Total dû" value={stats.total} icon={faSackDollar} tone="orange" loading={isLoading} caption={FISCAL_CURRENCY} />
            <RHStatCard label="Payé" value={stats.paid} icon={faCalculator} tone="emerald" loading={isLoading} caption={FISCAL_CURRENCY} />
            <RHStatCard label="En attente" value={stats.pending} icon={faCalendarAlt} tone="blue" loading={isLoading} caption={FISCAL_CURRENCY} />
            <RHStatCard label="En retard" value={stats.overdue} icon={faCircleInfo} tone="rose" loading={isLoading} caption={FISCAL_CURRENCY} />
          </div>
        </section>

        <section className={cn(RH_CARD, "space-y-5 p-5 sm:p-6")}>
          <RHSectionTitle eyebrow="Recherche & filtres" title="Filtrer les déclarations" subtitle="Affinez par type, statut, période ou entreprise."
            aside={<div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={exportToCSV} disabled={filteredEntries.length === 0} className={RH_BTN_SECONDARY}><FontAwesomeIcon icon={faFileDownload} />Exporter</button>
              <button type="button" onClick={openCreate} className={RH_BTN_PRIMARY}><FontAwesomeIcon icon={faPlus} />Nouvelle déclaration</button>
            </div>} />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            <RHField label="Recherche"><div className="relative"><FontAwesomeIcon icon={faMagnifyingGlass} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-slate-400" /><input type="text" value={filters.search} onChange={(e) => updateFilter("search", e.target.value)} placeholder="Référence, période, autorité..." className={RH_SEARCH_BASE} /></div></RHField>
            <RHField label="Type"><SearchableSelect value={filters.type} options={typeOptions} onChange={(v) => updateFilter("type", String(v))} placeholder="Tous les types" searchPlaceholder="Rechercher un type..." className="h-11 py-0" /></RHField>
            <RHField label="Statut"><SearchableSelect value={filters.status} options={statusOptions} onChange={(v) => updateFilter("status", String(v))} placeholder="Tous les statuts" searchPlaceholder="Rechercher un statut..." className="h-11 py-0" /></RHField>
            <RHField label="Mois"><SearchableSelect value={filters.month} options={monthOptions} onChange={(v) => updateFilter("month", v === "all" ? "all" : Number(v))} placeholder="Tous les mois" searchPlaceholder="Rechercher un mois..." className="h-11 py-0" /></RHField>
            <RHField label="Année"><SearchableSelect value={filters.year} options={yearOptions} onChange={(v) => updateFilter("year", v === "all" ? "all" : Number(v))} placeholder="Toutes les années" searchPlaceholder="Rechercher une année..." className="h-11 py-0" /></RHField>
            {isPlatformAdmin && <RHField label="Entreprise"><SearchableSelect value={filters.enterpriseId} options={enterpriseOptions} onChange={(v) => updateFilter("enterpriseId", v === "all" ? "all" : Number(v))} placeholder="Toutes les entreprises" searchPlaceholder="Rechercher une entreprise..." className="h-11 py-0" /></RHField>}
          </div>
          {hasActiveFilters && <div className="flex justify-end"><button type="button" onClick={resetFilters} className={RH_BTN_SECONDARY}><FontAwesomeIcon icon={faRotateRight} />Réinitialiser</button></div>}
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-white/[0.07] dark:bg-[#101d32]">
          <div className="flex h-1 w-full"><div className="w-1/3 bg-[#359ADE]" /><div className="w-1/3 bg-[#FFAB02]" /><div className="w-1/3 bg-[#359ADE]/40" /></div>
          <div className="flex items-center justify-between gap-4 border-b border-slate-200/80 px-6 py-4 dark:border-white/[0.06]">
            <div><h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-white">Journal des déclarations</h2><p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">{filteredEntries.length} déclaration(s) trouvée(s)</p></div>
          </div>
          <div className="overflow-x-auto">
            <table className={RH_TABLE}>
              <thead className={RH_TABLE_HEAD}><tr>
                <th className={RH_TH}>Référence / Type</th>
                <th className={RH_TH}>Période</th>
                <th className={RH_TH}>Échéance</th>
                {isPlatformAdmin && <th className={RH_TH}>Entreprise</th>}
                <th className={`${RH_TH} text-right`}>Montant</th>
                <th className={`${RH_TH} text-right`}>Pénalités</th>
                <th className={RH_TH}>Statut</th>
                <th className={RH_TH}>Autorité</th>
                <th className={`${RH_TH} text-right`}>Actions</th>
              </tr></thead>
              <tbody>
                {isLoading ? Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i} className={RH_TABLE_ROW}>{Array.from({ length: columnCount }).map((__, j) => <td key={j} className={RH_TD}><div className={cn("h-4 w-full max-w-[140px]", RH_SKELETON)} /></td>)}</tr>
                )) : error ? (
                  <RHEmptyState icon={faCircleInfo} title="Impossible de charger les déclarations" description={error} colSpan={columnCount} />
                ) : currentEntries.length === 0 ? (
                  <RHEmptyState icon={faFileInvoice} title="Aucune déclaration trouvée" description={hasActiveFilters ? "Aucune déclaration ne correspond aux filtres." : "Commencez par enregistrer une déclaration fiscale."} colSpan={columnCount} />
                ) : currentEntries.map((entry) => {
                  const tone = STATUS_TONES[entry.status] ?? "slate";
                  const Icon = TYPE_ICONS[entry.type] ?? faFileInvoice;
                  return (
                    <tr key={entry.id} className={RH_TABLE_ROW}>
                      <td className={RH_TD}><div className="flex items-center gap-3"><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#359ADE]/10 text-[#359ADE]"><FontAwesomeIcon icon={Icon} className="text-sm" /></div><div className="min-w-0"><p className="truncate font-semibold text-slate-900 dark:text-white">{getFiscalTypeLabel(entry.type)}</p><p className="truncate text-[11px] text-slate-400">{entry.reference || "Sans référence"}</p></div></div></td>
                      <td className={`${RH_TD} whitespace-nowrap`}>{entry.period || "-"}</td>
                      <td className={`${RH_TD} whitespace-nowrap`}>{formatDate(entry.dueDate)}</td>
                      {isPlatformAdmin && <td className={RH_TD}><div className="flex items-center gap-2 text-slate-600 dark:text-slate-300"><FontAwesomeIcon icon={faBuilding} className="text-xs text-slate-400" /><span className="max-w-[180px] truncate">{getEnterpriseName(entry.EnterpriseId)}</span></div></td>}
                      <td className={`${RH_TD} whitespace-nowrap text-right font-semibold tabular-nums text-slate-900 dark:text-white`}>{formatAmount(entry.amount)}</td>
                      <td className={`${RH_TD} whitespace-nowrap text-right tabular-nums text-rose-600 dark:text-rose-400`}>{entry.penaltyAmount ? formatAmount(entry.penaltyAmount) : "-"}</td>
                      <td className={RH_TD}><RHPill tone={tone} dot>{getFiscalStatusLabel(entry.status)}</RHPill></td>
                      <td className={`${RH_TD} max-w-[180px] truncate`}>{entry.authority || "-"}</td>
                      <td className={RH_TD}><div className="flex items-center justify-end gap-1.5"><RHActionButton icon={faPen} title="Modifier" tone="blue" onClick={() => openEdit(entry)} /><RHActionButton icon={faTrashAlt} title="Supprimer" tone="rose" onClick={() => handleDelete(entry)} /></div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="border-t border-slate-200/80 px-6 py-4 dark:border-white/[0.06]"><RHPagination page={page} maxPage={maxPage} total={filteredEntries.length} from={filteredEntries.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1} to={Math.min(page * PAGE_SIZE, filteredEntries.length)} onPageChange={setPage} /></div>
        </section>
      </div>

      {modalMode && <DeclarationFormModal mode={modalMode} entry={selected} enterprises={enterprises} isPlatformAdmin={isPlatformAdmin} isSaving={isSaving} defaultEnterpriseId={defaultEnterpriseId} onClose={closeModal} onSubmit={handleSave} />}
    </main>
  );
}
