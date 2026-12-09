"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBuilding, faCircleInfo, faHandshake, faMagnifyingGlass, faPen, faPlus, faRotateRight, faTrashAlt, faUsers } from "@fortawesome/free-solid-svg-icons";
import Swal from "sweetalert2";
import { cn } from "@/lib/utils";
import { RHActionButton, RHAsideStat, RH_BTN_PRIMARY, RH_BTN_SECONDARY, RH_CARD, RHEmptyState, RHField, RHHero, RHPagination, RHPill, RHStatCard, RHSectionTitle, RH_PAGE, RH_CONTAINER, RH_SEARCH_BASE, RH_SKELETON, RH_TABLE, RH_TABLE_HEAD, RH_TABLE_ROW, RH_TD, RH_TH } from "@/app/dashboard/ADMIN/_ui";
import type { CrmContactDto } from "@/types/global";
import { CRM_STATUSES, CRM_TYPES, getCrmStatusLabel, getCrmTypeLabel, useCrmContacts, type NormalizedCrmContact } from "./hook";
import { ContactFormModal } from "./components/ContactFormModal";
import SearchableSelect from "@/components/SearchAbaleSelect";

const PAGE_SIZE = 10;
const statusTone = (s: string) => (s === "ACTIVE" ? "emerald" : s === "PROSPECT" ? "blue" : s === "LOST" ? "rose" : "slate") as any;

export default function CrmClientsPage() {
  const router = useRouter();
  const { status, canAccess, isPlatformAdmin, sessionEnterpriseId, isLoading, isSaving, error, enterprises, filters, updateFilter, resetFilters, filteredEntries, stats, getEnterpriseName, saveContact, deleteContact } = useCrmContacts();
  const [page, setPage] = useState(1);
  const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null);
  const [selected, setSelected] = useState<NormalizedCrmContact | null>(null);
  useEffect(() => { if (status === "authenticated" && !canAccess) router.replace("/home"); }, [status, canAccess, router]);
  useEffect(() => { setPage(1); }, [filters]);
  const maxPage = Math.max(1, Math.ceil(filteredEntries.length / PAGE_SIZE));
  useEffect(() => { if (page > maxPage) setPage(maxPage); }, [page, maxPage]);
  const currentEntries = useMemo(() => { const start = (page - 1) * PAGE_SIZE; return filteredEntries.slice(start, start + PAGE_SIZE); }, [filteredEntries, page]);
  const defaultEnterpriseId = isPlatformAdmin ? (filters.enterpriseId !== "all" ? (filters.enterpriseId as number) : enterprises[0]?.id ?? null) : (sessionEnterpriseId || enterprises[0]?.id || null);
  const columnCount = isPlatformAdmin ? 7 : 6;
  const guard = useCallback((action: () => void) => { if (!canAccess) { Swal.fire({ icon: "warning", title: "Accès restreint", text: "Action non autorisée." }); return; } action(); }, [canAccess]);
  const openCreate = () => guard(() => { setSelected(null); setModalMode("create"); });
  const openEdit = (e: NormalizedCrmContact) => guard(() => { setSelected(e); setModalMode("edit"); });
  const closeModal = () => { setModalMode(null); setSelected(null); };
  const handleSave = (draft: CrmContactDto, id?: number) => { if (!canAccess) { guard(() => {}); return; } void saveContact(draft, id).then((s) => { if (s) closeModal(); }); };
  const handleDelete = (e: NormalizedCrmContact) => guard(() => { Swal.fire({ icon: "warning", title: "Confirmer la suppression", html: `Supprimer le contact <b>${e.name}</b> ?`, showCancelButton: true, cancelButtonText: "Annuler", confirmButtonText: "Oui, supprimer", confirmButtonColor: "#ef4444" }).then((r) => { if (r.isConfirmed) void deleteContact(e.id); }); });
  const hasActiveFilters = filters.search !== "" || filters.type !== "all" || filters.status !== "all" || filters.enterpriseId !== "all";
  const typeOptions = useMemo(() => [{ value: "all", title: "Tous les types" }, ...CRM_TYPES.map((t) => ({ value: t.value, title: t.label }))], []);
  const statusOptions = useMemo(() => [{ value: "all", title: "Tous les statuts" }, ...CRM_STATUSES.map((s) => ({ value: s.value, title: s.label }))], []);
  const entOptions = useMemo(() => [{ value: "all", title: "Toutes les entreprises" }, ...enterprises.map((e) => ({ value: e.id, title: e.name }))], [enterprises]);

  return (
    <main className={RH_PAGE}><div aria-hidden className="pointer-events-none absolute -right-32 -top-40 h-[420px] w-[420px] rounded-full bg-[#359ADE]/[0.06] blur-[110px]" />
      <div className={RH_CONTAINER}>
        <RHHero label="Ventes & CRM" title="Clients & Leads" description="Gérez votre portefeuille clients et prospects." icon={faHandshake} chips={[{ label: "CRM", icon: faUsers }, { label: `${stats.total} contact(s)`, icon: faHandshake, tone: "orange" }]} aside={<RHAsideStat label="Contacts actifs" value={stats.active} caption={`sur ${stats.total}`} icon={faUsers} loading={isLoading} />} />
        <section className="space-y-4"><RHSectionTitle eyebrow="Vue d'ensemble" title="Indicateurs" subtitle="Aperçu du portefeuille." />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <RHStatCard label="Total contacts" value={stats.total} icon={faUsers} tone="blue" loading={isLoading} />
            <RHStatCard label="Clients" value={stats.clients} icon={faHandshake} tone="emerald" loading={isLoading} />
            <RHStatCard label="Prospects" value={stats.leads} icon={faCircleInfo} tone="orange" loading={isLoading} />
            <RHStatCard label="Actifs" value={stats.active} icon={faUsers} tone="emerald" loading={isLoading} />
          </div>
        </section>
        <section className={cn(RH_CARD, "space-y-5 p-5 sm:p-6")}>
          <RHSectionTitle eyebrow="Recherche & filtres" title="Filtrer les contacts" subtitle="Nom, type, statut, entreprise." aside={<button type="button" onClick={openCreate} className={RH_BTN_PRIMARY}><FontAwesomeIcon icon={faPlus} />Nouveau contact</button>} />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            <RHField label="Recherche"><div className="relative"><FontAwesomeIcon icon={faMagnifyingGlass} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-slate-400" /><input type="text" value={filters.search} onChange={(e) => updateFilter("search", e.target.value)} placeholder="Nom, société, email, téléphone..." className={RH_SEARCH_BASE} /></div></RHField>
            <RHField label="Type"><SearchableSelect value={filters.type} options={typeOptions} onChange={(v) => updateFilter("type", String(v))} placeholder="Tous les types" searchPlaceholder="Rechercher..." className="h-11 py-0" /></RHField>
            <RHField label="Statut"><SearchableSelect value={filters.status} options={statusOptions} onChange={(v) => updateFilter("status", String(v))} placeholder="Tous les statuts" searchPlaceholder="Rechercher..." className="h-11 py-0" /></RHField>
            {isPlatformAdmin && <RHField label="Entreprise"><SearchableSelect value={filters.enterpriseId} options={entOptions} onChange={(v) => updateFilter("enterpriseId", v === "all" ? "all" : Number(v))} placeholder="Toutes les entreprises" searchPlaceholder="Rechercher..." className="h-11 py-0" /></RHField>}
          </div>
          {hasActiveFilters && <div className="flex justify-end"><button type="button" onClick={resetFilters} className={RH_BTN_SECONDARY}><FontAwesomeIcon icon={faRotateRight} />Réinitialiser</button></div>}
        </section>
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-white/[0.07] dark:bg-[#101d32]">
          <div className="flex h-1 w-full"><div className="w-1/3 bg-[#359ADE]" /><div className="w-1/3 bg-[#FFAB02]" /><div className="w-1/3 bg-[#359ADE]/40" /></div>
          <div className="border-b border-slate-200/80 px-6 py-4 dark:border-white/[0.06]"><h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-white">Contacts</h2><p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">{filteredEntries.length} contact(s) trouvé(s)</p></div>
          <div className="overflow-x-auto"><table className={RH_TABLE}><thead className={RH_TABLE_HEAD}><tr><th className={RH_TH}>Nom</th><th className={RH_TH}>Type</th><th className={RH_TH}>Contact</th>{isPlatformAdmin && <th className={RH_TH}>Entreprise</th>}<th className={RH_TH}>Source</th><th className={RH_TH}>Statut</th><th className={`${RH_TH} text-right`}>Actions</th></tr></thead>
            <tbody>
              {isLoading ? Array.from({ length: 6 }).map((_, i) => <tr key={i} className={RH_TABLE_ROW}>{Array.from({ length: columnCount }).map((__, j) => <td key={j} className={RH_TD}><div className={cn("h-4 w-full max-w-[140px]", RH_SKELETON)} /></td>)}</tr>)
              : error ? <RHEmptyState icon={faCircleInfo} title="Impossible de charger les contacts" description={error} colSpan={columnCount} />
              : currentEntries.length === 0 ? <RHEmptyState icon={faHandshake} title="Aucun contact trouvé" description={hasActiveFilters ? "Aucun contact ne correspond aux filtres." : "Ajoutez un client ou prospect."} colSpan={columnCount} />
              : currentEntries.map((e) => (
                <tr key={e.id} className={RH_TABLE_ROW}>
                  <td className={RH_TD}><div className="min-w-0"><p className="truncate font-semibold text-slate-900 dark:text-white">{e.name}</p><p className="truncate text-[11px] text-slate-400">{e.companyName || "—"}</p></div></td>
                  <td className={RH_TD}><RHPill tone={e.type === "CLIENT" ? "blue" : "orange"} dot>{getCrmTypeLabel(e.type)}</RHPill></td>
                  <td className={RH_TD}><div className="min-w-0 text-xs"><p className="truncate text-slate-700 dark:text-slate-200">{e.phone || "—"}</p><p className="truncate text-slate-400">{e.email || ""}</p></div></td>
                  {isPlatformAdmin && <td className={RH_TD}><div className="flex items-center gap-2 text-slate-600 dark:text-slate-300"><FontAwesomeIcon icon={faBuilding} className="text-xs text-slate-400" /><span className="max-w-[160px] truncate">{getEnterpriseName(e.EnterpriseId)}</span></div></td>}
                  <td className={`${RH_TD} max-w-[140px] truncate`}>{e.source || "-"}</td>
                  <td className={RH_TD}><RHPill tone={statusTone(e.status)} dot>{getCrmStatusLabel(e.status)}</RHPill></td>
                  <td className={RH_TD}><div className="flex items-center justify-end gap-1.5"><RHActionButton icon={faPen} title="Modifier" tone="blue" onClick={() => openEdit(e)} /><RHActionButton icon={faTrashAlt} title="Supprimer" tone="rose" onClick={() => handleDelete(e)} /></div></td>
                </tr>
              ))}
            </tbody></table></div>
          <div className="border-t border-slate-200/80 px-6 py-4 dark:border-white/[0.06]"><RHPagination page={page} maxPage={maxPage} total={filteredEntries.length} from={filteredEntries.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1} to={Math.min(page * PAGE_SIZE, filteredEntries.length)} onPageChange={setPage} /></div>
        </section>
      </div>
      {modalMode && <ContactFormModal mode={modalMode} entry={selected} enterprises={enterprises} isPlatformAdmin={isPlatformAdmin} isSaving={isSaving} defaultEnterpriseId={defaultEnterpriseId} onClose={closeModal} onSubmit={handleSave} />}
    </main>
  );
}
