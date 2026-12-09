"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBuilding, faCartShopping, faCircleInfo, faMagnifyingGlass, faPen, faPlus, faReceipt, faRotateRight, faTrashAlt } from "@fortawesome/free-solid-svg-icons";
import Swal from "sweetalert2";
import { cn } from "@/lib/utils";
import { RHActionButton, RHAsideStat, RH_BTN_PRIMARY, RH_BTN_SECONDARY, RH_CARD, RHEmptyState, RHField, RHHero, RHPagination, RHPill, RHStatCard, RHSectionTitle, RH_PAGE, RH_CONTAINER, RH_SEARCH_BASE, RH_SKELETON, RH_TABLE, RH_TABLE_HEAD, RH_TABLE_ROW, RH_TD, RH_TH } from "@/app/dashboard/ADMIN/_ui";
import type { SalesOrderDto } from "@/types/global";
import { SALES_STATUSES, SALES_TYPES, getSalesStatusLabel, getSalesTypeLabel, useSalesOrders, type NormalizedSalesOrder } from "./hook";
import { OrderFormModal } from "./components/OrderFormModal";
import SearchableSelect from "@/components/SearchAbaleSelect";

const PAGE_SIZE = 10;
const fmt = (v: number) => `${new Intl.NumberFormat("fr-FR").format(v)} XAF`;
const fmtDate = (v: string) => { if (!v) return "-"; const d = new Date(v.length === 10 ? `${v}T00:00:00` : v); return Number.isNaN(d.getTime()) ? "-" : d.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" }); };
const statusTone = (s: string) => (s === "PAID" || s === "DELIVERED" ? "emerald" : s === "CANCELLED" ? "rose" : s === "DRAFT" ? "slate" : s === "SENT" ? "blue" : "orange") as any;

export default function SalesOrdersPage() {
  const router = useRouter();
  const { status, canAccess, isPlatformAdmin, sessionEnterpriseId, isLoading, isSaving, error, enterprises, contacts, filters, updateFilter, resetFilters, filteredEntries, stats, getEnterpriseName, saveOrder, deleteOrder } = useSalesOrders();
  const [page, setPage] = useState(1); const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null); const [selected, setSelected] = useState<NormalizedSalesOrder | null>(null);
  useEffect(() => { if (status === "authenticated" && !canAccess) router.replace("/home"); }, [status, canAccess, router]);
  useEffect(() => { setPage(1); }, [filters]);
  const maxPage = Math.max(1, Math.ceil(filteredEntries.length / PAGE_SIZE)); useEffect(() => { if (page > maxPage) setPage(maxPage); }, [page, maxPage]);
  const currentEntries = useMemo(() => { const start = (page - 1) * PAGE_SIZE; return filteredEntries.slice(start, start + PAGE_SIZE); }, [filteredEntries, page]);
  const defaultEnterpriseId = isPlatformAdmin ? (filters.enterpriseId !== "all" ? (filters.enterpriseId as number) : enterprises[0]?.id ?? null) : (sessionEnterpriseId || enterprises[0]?.id || null);
  const columnCount = isPlatformAdmin ? 8 : 7;
  const guard = useCallback((action: () => void) => { if (!canAccess) { Swal.fire({ icon: "warning", title: "Accès restreint", text: "Action non autorisée." }); return; } action(); }, [canAccess]);
  const openCreate = () => guard(() => { setSelected(null); setModalMode("create"); }); const openEdit = (e: NormalizedSalesOrder) => guard(() => { setSelected(e); setModalMode("edit"); }); const closeModal = () => { setModalMode(null); setSelected(null); };
  const handleSave = (draft: SalesOrderDto, id?: number) => { if (!canAccess) { guard(() => {}); return; } void saveOrder(draft, id).then((s) => { if (s) closeModal(); }); };
  const handleDelete = (e: NormalizedSalesOrder) => guard(() => { Swal.fire({ icon: "warning", title: "Confirmer la suppression", html: `Supprimer <b>${e.reference || getSalesTypeLabel(e.type)}</b> ?`, showCancelButton: true, cancelButtonText: "Annuler", confirmButtonText: "Oui, supprimer", confirmButtonColor: "#ef4444" }).then((r) => { if (r.isConfirmed) void deleteOrder(e.id); }); });
  const hasActiveFilters = filters.search !== "" || filters.type !== "all" || filters.status !== "all" || filters.enterpriseId !== "all";
  const typeOptions = useMemo(() => [{ value: "all", title: "Tous les types" }, ...SALES_TYPES.map((t) => ({ value: t.value, title: t.label }))], []);
  const statusOptions = useMemo(() => [{ value: "all", title: "Tous les statuts" }, ...SALES_STATUSES.map((s) => ({ value: s.value, title: s.label }))], []);
  const entOptions = useMemo(() => [{ value: "all", title: "Toutes les entreprises" }, ...enterprises.map((e) => ({ value: e.id, title: e.name }))], [enterprises]);

  return (
    <main className={RH_PAGE}><div aria-hidden className="pointer-events-none absolute -right-32 -top-40 h-[420px] w-[420px] rounded-full bg-[#359ADE]/[0.06] blur-[110px]" />
      <div className={RH_CONTAINER}>
        <RHHero label="Ventes & CRM" title="Devis & Commandes" description="Suivez vos devis, commandes et leur statut." icon={faCartShopping} chips={[{ label: "Ventes", icon: faReceipt }, { label: `${stats.total} document(s)`, icon: faCartShopping, tone: "orange" }]} aside={<RHAsideStat label="Montant total" value={new Intl.NumberFormat("fr-FR").format(stats.amount)} caption="XAF" icon={faReceipt} loading={isLoading} />} />
        <section className="space-y-4"><RHSectionTitle eyebrow="Vue d'ensemble" title="Indicateurs" subtitle="Aperçu des ventes." /><div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"><RHStatCard label="Documents" value={stats.total} icon={faReceipt} tone="blue" loading={isLoading} /><RHStatCard label="Devis" value={stats.quotes} icon={faReceipt} tone="orange" loading={isLoading} /><RHStatCard label="Commandes" value={stats.orders} icon={faCartShopping} tone="emerald" loading={isLoading} /><RHStatCard label="Montant total" value={stats.amount} icon={faReceipt} tone="blue" loading={isLoading} caption="XAF" /></div></section>
        <section className={cn(RH_CARD, "space-y-5 p-5 sm:p-6")}><RHSectionTitle eyebrow="Recherche & filtres" title="Filtrer les documents" subtitle="Référence, client, type, statut." aside={<button type="button" onClick={openCreate} className={RH_BTN_PRIMARY}><FontAwesomeIcon icon={faPlus} />Nouveau document</button>} />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            <RHField label="Recherche"><div className="relative"><FontAwesomeIcon icon={faMagnifyingGlass} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-slate-400" /><input type="text" value={filters.search} onChange={(e) => updateFilter("search", e.target.value)} placeholder="Référence, client..." className={RH_SEARCH_BASE} /></div></RHField>
            <RHField label="Type"><SearchableSelect value={filters.type} options={typeOptions} onChange={(v) => updateFilter("type", String(v))} placeholder="Tous les types" searchPlaceholder="Rechercher..." className="h-11 py-0" /></RHField>
            <RHField label="Statut"><SearchableSelect value={filters.status} options={statusOptions} onChange={(v) => updateFilter("status", String(v))} placeholder="Tous les statuts" searchPlaceholder="Rechercher..." className="h-11 py-0" /></RHField>
            {isPlatformAdmin && <RHField label="Entreprise"><SearchableSelect value={filters.enterpriseId} options={entOptions} onChange={(v) => updateFilter("enterpriseId", v === "all" ? "all" : Number(v))} placeholder="Toutes les entreprises" searchPlaceholder="Rechercher..." className="h-11 py-0" /></RHField>}
          </div>
          {hasActiveFilters && <div className="flex justify-end"><button type="button" onClick={resetFilters} className={RH_BTN_SECONDARY}><FontAwesomeIcon icon={faRotateRight} />Réinitialiser</button></div>}
        </section>
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-white/[0.07] dark:bg-[#101d32]">
          <div className="flex h-1 w-full"><div className="w-1/3 bg-[#359ADE]" /><div className="w-1/3 bg-[#FFAB02]" /><div className="w-1/3 bg-[#359ADE]/40" /></div>
          <div className="border-b border-slate-200/80 px-6 py-4 dark:border-white/[0.06]"><h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-white">Devis & commandes</h2><p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">{filteredEntries.length} document(s) trouvé(s)</p></div>
          <div className="overflow-x-auto"><table className={RH_TABLE}><thead className={RH_TABLE_HEAD}><tr><th className={RH_TH}>Référence</th><th className={RH_TH}>Type</th><th className={RH_TH}>Client</th><th className={RH_TH}>Date</th>{isPlatformAdmin && <th className={RH_TH}>Entreprise</th>}<th className={`${RH_TH} text-right`}>Montant</th><th className={RH_TH}>Statut</th><th className={`${RH_TH} text-right`}>Actions</th></tr></thead>
            <tbody>
              {isLoading ? Array.from({ length: 6 }).map((_, i) => <tr key={i} className={RH_TABLE_ROW}>{Array.from({ length: columnCount }).map((__, j) => <td key={j} className={RH_TD}><div className={cn("h-4 w-full max-w-[140px]", RH_SKELETON)} /></td>)}</tr>)
              : error ? <RHEmptyState icon={faCircleInfo} title="Impossible de charger les documents" description={error} colSpan={columnCount} />
              : currentEntries.length === 0 ? <RHEmptyState icon={faCartShopping} title="Aucun document trouvé" description={hasActiveFilters ? "Aucun document ne correspond aux filtres." : "Créez un devis ou une commande."} colSpan={columnCount} />
              : currentEntries.map((e) => (
                <tr key={e.id} className={RH_TABLE_ROW}>
                  <td className={RH_TD}><div className="min-w-0"><p className="truncate font-semibold text-slate-900 dark:text-white">{e.reference || `#${e.id}`}</p><p className="truncate text-[11px] text-slate-400">{e.note || "—"}</p></div></td>
                  <td className={RH_TD}><RHPill tone={e.type === "QUOTE" ? "orange" : "blue"} dot>{getSalesTypeLabel(e.type)}</RHPill></td>
                  <td className={`${RH_TD} max-w-[180px] truncate`}>{e.clientName || e.CrmContact?.name || "-"}</td>
                  <td className={`${RH_TD} whitespace-nowrap`}>{fmtDate(e.issueDate)}</td>
                  {isPlatformAdmin && <td className={RH_TD}><div className="flex items-center gap-2 text-slate-600 dark:text-slate-300"><FontAwesomeIcon icon={faBuilding} className="text-xs text-slate-400" /><span className="max-w-[160px] truncate">{getEnterpriseName(e.EnterpriseId)}</span></div></td>}
                  <td className={`${RH_TD} whitespace-nowrap text-right font-semibold tabular-nums text-slate-900 dark:text-white`}>{fmt(e.totalAmount)}</td>
                  <td className={RH_TD}><RHPill tone={statusTone(e.status)} dot>{getSalesStatusLabel(e.status)}</RHPill></td>
                  <td className={RH_TD}><div className="flex items-center justify-end gap-1.5"><RHActionButton icon={faPen} title="Modifier" tone="blue" onClick={() => openEdit(e)} /><RHActionButton icon={faTrashAlt} title="Supprimer" tone="rose" onClick={() => handleDelete(e)} /></div></td>
                </tr>
              ))}
            </tbody></table></div>
          <div className="border-t border-slate-200/80 px-6 py-4 dark:border-white/[0.06]"><RHPagination page={page} maxPage={maxPage} total={filteredEntries.length} from={filteredEntries.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1} to={Math.min(page * PAGE_SIZE, filteredEntries.length)} onPageChange={setPage} /></div>
        </section>
      </div>
      {modalMode && <OrderFormModal mode={modalMode} entry={selected} enterprises={enterprises} contacts={contacts} isPlatformAdmin={isPlatformAdmin} isSaving={isSaving} defaultEnterpriseId={defaultEnterpriseId} onClose={closeModal} onSubmit={handleSave} />}
    </main>
  );
}
