"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowDown, faArrowUp, faBuilding, faCircleInfo, faMagnifyingGlass, faPen, faPlus, faRotateRight, faTrashAlt, faTruck } from "@fortawesome/free-solid-svg-icons";
import Swal from "sweetalert2";
import { cn } from "@/lib/utils";
import { RHActionButton, RHAsideStat, RH_BTN_PRIMARY, RH_BTN_SECONDARY, RH_CARD, RHEmptyState, RHField, RHHero, RHPagination, RHPill, RHStatCard, RHSectionTitle, RH_PAGE, RH_CONTAINER, RH_SEARCH_BASE, RH_SKELETON, RH_TABLE, RH_TABLE_HEAD, RH_TABLE_ROW, RH_TD, RH_TH } from "@/app/dashboard/ADMIN/_ui";
import type { StockMovementDto } from "@/types/global";
import { MOVEMENT_TYPES, getMovementTypeLabel, useStockMovements, type NormalizedMovement } from "./hook";
import { MovementFormModal } from "./components/MovementFormModal";
import SearchableSelect from "@/components/SearchAbaleSelect";

const PAGE_SIZE = 10;
const fmt = (v: number) => new Intl.NumberFormat("fr-FR").format(v);
const fmtDate = (v: string) => { if (!v) return "-"; const d = new Date(v.length === 10 ? `${v}T00:00:00` : v); return Number.isNaN(d.getTime()) ? "-" : d.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" }); };
const tone = (t: string) => (t === "IN" ? "emerald" : t === "OUT" ? "rose" : t === "TRANSFER" ? "blue" : "orange") as any;

export default function StockMovementsPage() {
  const router = useRouter(); const { status, canAccess, isPlatformAdmin, sessionEnterpriseId, isLoading, isSaving, error, enterprises, products, warehouses, filters, updateFilter, resetFilters, filteredEntries, stats, getEnterpriseName, saveMovement, deleteMovement } = useStockMovements();
  const [page, setPage] = useState(1); const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null); const [selected, setSelected] = useState<NormalizedMovement | null>(null);
  useEffect(() => { if (status === "authenticated" && !canAccess) router.replace("/home"); }, [status, canAccess, router]); useEffect(() => { setPage(1); }, [filters]);
  const maxPage = Math.max(1, Math.ceil(filteredEntries.length / PAGE_SIZE)); useEffect(() => { if (page > maxPage) setPage(maxPage); }, [page, maxPage]);
  const currentEntries = useMemo(() => { const start = (page - 1) * PAGE_SIZE; return filteredEntries.slice(start, start + PAGE_SIZE); }, [filteredEntries, page]);
  const defaultEnterpriseId = isPlatformAdmin ? (filters.enterpriseId !== "all" ? (filters.enterpriseId as number) : enterprises[0]?.id ?? null) : (sessionEnterpriseId || enterprises[0]?.id || null);
  const columnCount = isPlatformAdmin ? 8 : 7;
  const guard = useCallback((action: () => void) => { if (!canAccess) { Swal.fire({ icon: "warning", title: "Accès restreint", text: "Action non autorisée." }); return; } action(); }, [canAccess]);
  const openCreate = () => guard(() => { setSelected(null); setModalMode("create"); }); const openEdit = (e: NormalizedMovement) => guard(() => { setSelected(e); setModalMode("edit"); }); const closeModal = () => { setModalMode(null); setSelected(null); };
  const handleSave = (draft: StockMovementDto, id?: number) => { if (!canAccess) { guard(() => {}); return; } void saveMovement(draft, id).then((s) => { if (s) closeModal(); }); };
  const handleDelete = (e: NormalizedMovement) => guard(() => { Swal.fire({ icon: "warning", title: "Confirmer la suppression", html: `Supprimer ce mouvement de stock ?`, showCancelButton: true, cancelButtonText: "Annuler", confirmButtonText: "Oui, supprimer", confirmButtonColor: "#ef4444" }).then((r) => { if (r.isConfirmed) void deleteMovement(e.id); }); });
  const hasActiveFilters = filters.search !== "" || filters.type !== "all" || filters.enterpriseId !== "all";
  const typeOptions = useMemo(() => [{ value: "all", title: "Tous les types" }, ...MOVEMENT_TYPES.map((t) => ({ value: t.value, title: t.label }))], []);
  const entOptions = useMemo(() => [{ value: "all", title: "Toutes les entreprises" }, ...enterprises.map((e) => ({ value: e.id, title: e.name }))], [enterprises]);

  return (
    <main className={RH_PAGE}><div aria-hidden className="pointer-events-none absolute -right-32 -top-40 h-[420px] w-[420px] rounded-full bg-[#359ADE]/[0.06] blur-[110px]" />
      <div className={RH_CONTAINER}>
        <RHHero label="Stocks & Logistique" title="Mouvements de stock" description="Suivez les entrées, sorties, ajustements et transferts." icon={faTruck} chips={[{ label: "Stock", icon: faTruck }, { label: `${stats.total} mouvement(s)`, icon: faTruck, tone: "orange" }]} aside={<RHAsideStat label="Mouvements" value={stats.total} caption="période affichée" icon={faTruck} loading={isLoading} />} />
        <section className="space-y-4"><RHSectionTitle eyebrow="Vue d'ensemble" title="Indicateurs" subtitle="Aperçu des mouvements." /><div className="grid grid-cols-1 gap-4 sm:grid-cols-3"><RHStatCard label="Total" value={stats.total} icon={faTruck} tone="blue" loading={isLoading} /><RHStatCard label="Entrées" value={stats.in} icon={faArrowDown} tone="emerald" loading={isLoading} /><RHStatCard label="Sorties" value={stats.out} icon={faArrowUp} tone="rose" loading={isLoading} /></div></section>
        <section className={cn(RH_CARD, "space-y-5 p-5 sm:p-6")}><RHSectionTitle eyebrow="Recherche & filtres" title="Filtrer les mouvements" subtitle="Produit, type, référence." aside={<button type="button" onClick={openCreate} className={RH_BTN_PRIMARY}><FontAwesomeIcon icon={faPlus} />Nouveau mouvement</button>} />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4"><RHField label="Recherche"><div className="relative"><FontAwesomeIcon icon={faMagnifyingGlass} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-slate-400" /><input type="text" value={filters.search} onChange={(e) => updateFilter("search", e.target.value)} placeholder="Produit, référence, motif..." className={RH_SEARCH_BASE} /></div></RHField><RHField label="Type"><SearchableSelect value={filters.type} options={typeOptions} onChange={(v) => updateFilter("type", String(v))} placeholder="Tous les types" searchPlaceholder="Rechercher..." className="h-11 py-0" /></RHField>{isPlatformAdmin && <RHField label="Entreprise"><SearchableSelect value={filters.enterpriseId} options={entOptions} onChange={(v) => updateFilter("enterpriseId", v === "all" ? "all" : Number(v))} placeholder="Toutes les entreprises" searchPlaceholder="Rechercher..." className="h-11 py-0" /></RHField>}</div>
          {hasActiveFilters && <div className="flex justify-end"><button type="button" onClick={resetFilters} className={RH_BTN_SECONDARY}><FontAwesomeIcon icon={faRotateRight} />Réinitialiser</button></div>}
        </section>
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-white/[0.07] dark:bg-[#101d32]">
          <div className="flex h-1 w-full"><div className="w-1/3 bg-[#359ADE]" /><div className="w-1/3 bg-[#FFAB02]" /><div className="w-1/3 bg-[#359ADE]/40" /></div>
          <div className="border-b border-slate-200/80 px-6 py-4 dark:border-white/[0.06]"><h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-white">Mouvements</h2><p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">{filteredEntries.length} mouvement(s) trouvé(s)</p></div>
          <div className="overflow-x-auto"><table className={RH_TABLE}><thead className={RH_TABLE_HEAD}><tr><th className={RH_TH}>Date</th><th className={RH_TH}>Type</th><th className={RH_TH}>Produit</th><th className={RH_TH}>Entrepôt</th><th className={`${RH_TH} text-right`}>Quantité</th>{isPlatformAdmin && <th className={RH_TH}>Entreprise</th>}<th className={RH_TH}>Référence</th><th className={`${RH_TH} text-right`}>Actions</th></tr></thead>
            <tbody>
              {isLoading ? Array.from({ length: 6 }).map((_, i) => <tr key={i} className={RH_TABLE_ROW}>{Array.from({ length: columnCount }).map((__, j) => <td key={j} className={RH_TD}><div className={cn("h-4 w-full max-w-[140px]", RH_SKELETON)} /></td>)}</tr>)
              : error ? <RHEmptyState icon={faCircleInfo} title="Impossible de charger les mouvements" description={error} colSpan={columnCount} />
              : currentEntries.length === 0 ? <RHEmptyState icon={faTruck} title="Aucun mouvement trouvé" description={hasActiveFilters ? "Aucun mouvement ne correspond aux filtres." : "Enregistrez un mouvement de stock."} colSpan={columnCount} />
              : currentEntries.map((e) => (<tr key={e.id} className={RH_TABLE_ROW}><td className={`${RH_TD} whitespace-nowrap`}>{fmtDate(e.date)}</td><td className={RH_TD}><RHPill tone={tone(e.type)} dot>{getMovementTypeLabel(e.type)}</RHPill></td><td className={`${RH_TD} max-w-[180px] truncate font-medium text-slate-900 dark:text-white`}>{e.StockProduct?.name ?? `#${e.StockProductId}`}</td><td className={`${RH_TD} max-w-[160px] truncate`}>{e.StockWarehouse?.name ?? "-"}</td><td className={`${RH_TD} whitespace-nowrap text-right tabular-nums font-semibold ${e.type === "OUT" ? "text-rose-600 dark:text-rose-400" : "text-emerald-600 dark:text-emerald-400"}`}>{e.type === "OUT" ? "-" : "+"}{fmt(e.quantity)}</td>{isPlatformAdmin && <td className={RH_TD}><div className="flex items-center gap-2 text-slate-600 dark:text-slate-300"><FontAwesomeIcon icon={faBuilding} className="text-xs text-slate-400" /><span className="max-w-[160px] truncate">{getEnterpriseName(e.EnterpriseId)}</span></div></td>}<td className={`${RH_TD} max-w-[140px] truncate`}>{e.reference || e.reason || "-"}</td><td className={RH_TD}><div className="flex items-center justify-end gap-1.5"><RHActionButton icon={faPen} title="Modifier" tone="blue" onClick={() => openEdit(e)} /><RHActionButton icon={faTrashAlt} title="Supprimer" tone="rose" onClick={() => handleDelete(e)} /></div></td></tr>))}
            </tbody></table></div>
          <div className="border-t border-slate-200/80 px-6 py-4 dark:border-white/[0.06]"><RHPagination page={page} maxPage={maxPage} total={filteredEntries.length} from={filteredEntries.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1} to={Math.min(page * PAGE_SIZE, filteredEntries.length)} onPageChange={setPage} /></div>
        </section>
      </div>
      {modalMode && <MovementFormModal mode={modalMode} entry={selected} enterprises={enterprises} products={products} warehouses={warehouses} isPlatformAdmin={isPlatformAdmin} isSaving={isSaving} defaultEnterpriseId={defaultEnterpriseId} onClose={closeModal} onSubmit={handleSave} />}
    </main>
  );
}
