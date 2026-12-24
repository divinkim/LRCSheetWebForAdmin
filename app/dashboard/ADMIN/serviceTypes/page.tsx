"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBuilding,
  faCircleInfo,
  faLayerGroup,
  faMagnifyingGlass,
  faPen,
  faPlus,
  faRotateRight,
  faTrashAlt,
  faUsersGear,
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
  RHPageLoading,
  RHPagination,
  RHPill,
  RH_SEARCH_BASE,
  RHSectionTitle,
  RH_SKELETON,
  RHStatCard,
  RH_TABLE,
  RH_TABLE_HEAD,
  RH_TABLE_ROW,
  RH_TD,
  RH_TH,
  RH_PAGE,
  RH_CONTAINER,
} from "@/app/dashboard/ADMIN/_ui";
import { cn } from "@/lib/utils";
import type { ServiceTypeDto } from "@/types/global";
import SearchableSelect from "@/components/SearchAbaleSelect";
import { useServiceTypes, type NormalizedServiceType } from "./hook";
import { ServiceTypeFormModal } from "./components/ServiceTypeFormModal";

const PAGE_SIZE = 10;

export default function ServiceTypesPage() {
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
    getEnterpriseName,
    saveServiceType,
    deleteServiceType,
  } = useServiceTypes();

  const [page, setPage] = useState(1);
  const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null);
  const [selected, setSelected] = useState<NormalizedServiceType | null>(null);

  useEffect(() => { if (status === "authenticated" && !canAccess) router.replace("/home"); }, [status, canAccess, router]);
  useEffect(() => { setPage(1); }, [filters]);
  const maxPage = Math.max(1, Math.ceil(filteredEntries.length / PAGE_SIZE));
  useEffect(() => { if (page > maxPage) setPage(maxPage); }, [page, maxPage]);
  const currentEntries = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredEntries.slice(start, start + PAGE_SIZE);
  }, [filteredEntries, page]);

  const defaultEnterpriseId = isPlatformAdmin
    ? filters.enterpriseId !== "all" ? Number(filters.enterpriseId) : enterprises[0]?.id ?? null
    : sessionEnterpriseId || enterprises[0]?.id || null;
  const columnCount = isPlatformAdmin ? 6 : 5;
  const hasActiveFilters = filters.search !== "" || filters.enterpriseId !== "all";
  const enterpriseOptions = useMemo(
    () => [{ value: "all", title: "Toutes les entreprises" }, ...enterprises.map((e) => ({ value: e.id, title: e.name }))],
    [enterprises]
  );

  const guard = useCallback((action: () => void) => {
    if (!canAccess) {
      Swal.fire({ icon: "warning", title: "Accès restreint", text: "Vous n'avez pas les droits nécessaires pour effectuer cette action." });
      return;
    }
    action();
  }, [canAccess]);
  const openCreate = () => guard(() => { setSelected(null); setModalMode("create"); });
  const openEdit = (entry: NormalizedServiceType) => guard(() => { setSelected(entry); setModalMode("edit"); });
  const closeModal = () => { setModalMode(null); setSelected(null); };
  const handleSave = (draft: ServiceTypeDto, id?: number) => {
    void saveServiceType(draft, id).then((saved) => { if (saved) closeModal(); });
  };
  const handleDelete = (entry: NormalizedServiceType) => guard(() => {
    Swal.fire({
      icon: "warning",
      title: "Confirmer la suppression",
      html: `Supprimer le type de service <b>${entry.name}</b> ?`,
      showCancelButton: true,
      cancelButtonText: "Annuler",
      confirmButtonText: "Oui, supprimer",
      confirmButtonColor: "#ef4444",
    }).then((r) => { if (r.isConfirmed) void deleteServiceType(entry.id); });
  });

  if (status === "loading") return <RHPageLoading label="Chargement des types de services..." />;

  return (
    <main className={RH_PAGE}>
      <div aria-hidden className="pointer-events-none absolute -right-32 -top-40 h-[420px] w-[420px] rounded-full bg-[#359ADE]/[0.06] blur-[110px]" />
      <div className={RH_CONTAINER}>
        <RHHero
          label="Administration"
          title="Types de services"
          description="Définissez les services proposés par chaque entreprise et associez-les aux comptes administrateurs."
          icon={faLayerGroup}
          chips={[{ label: "Administration", icon: faLayerGroup }, { label: `${stats.total} type(s)`, icon: faCircleInfo, tone: "orange" }]}
          aside={<RHAsideStat label="Types enregistrés" value={stats.total} caption={`sur ${stats.enterprises} entreprise(s)`} icon={faLayerGroup} loading={isLoading} />}
        />

        <section className="space-y-4">
          <RHSectionTitle eyebrow="Vue d'ensemble" title="Indicateurs" subtitle="Aperçu des types de services configurés." />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <RHStatCard label="Total types" value={stats.total} icon={faLayerGroup} tone="blue" loading={isLoading} />
            <RHStatCard label="Avec code" value={stats.withCode} icon={faCircleInfo} tone="emerald" loading={isLoading} />
            <RHStatCard label="Entreprises" value={stats.enterprises} icon={faBuilding} tone="orange" loading={isLoading} />
          </div>
        </section>

        <section className={cn(RH_CARD, "space-y-5 p-5 sm:p-6")}>
          <RHSectionTitle
            eyebrow="Recherche & filtres"
            title="Filtrer les types de services"
            subtitle="Nom, code, description ou entreprise."
            aside={
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={openCreate} className={RH_BTN_PRIMARY}><FontAwesomeIcon icon={faPlus} />Nouveau type de service</button>
              </div>
            }
          />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <RHField label="Recherche">
              <div className="relative">
                <FontAwesomeIcon icon={faMagnifyingGlass} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-slate-400" />
                <input type="text" value={filters.search} onChange={(e) => updateFilter("search", e.target.value)} placeholder="Nom, code, description..." className={RH_SEARCH_BASE} />
              </div>
            </RHField>
            {isPlatformAdmin && (
              <RHField label="Entreprise">
                <SearchableSelect
                  value={filters.enterpriseId}
                  options={enterpriseOptions}
                  onChange={(v) => updateFilter("enterpriseId", v === "all" ? "all" : Number(v))}
                  placeholder="Toutes les entreprises"
                  searchPlaceholder="Rechercher une entreprise..."
                  className="h-11 py-0"
                />
              </RHField>
            )}
          </div>
          {hasActiveFilters && <div className="flex justify-end"><button type="button" onClick={resetFilters} className={RH_BTN_SECONDARY}><FontAwesomeIcon icon={faRotateRight} />Réinitialiser</button></div>}
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-white/[0.07] dark:bg-[#101d32]">
          <div className="flex h-1 w-full overflow-hidden">
            <div className="h-full w-1/3 bg-[#359ADE]" />
            <div className="h-full w-1/3 bg-[#FFAB02]" />
            <div className="h-full w-1/3 bg-[#359ADE]/40" />
          </div>
          <div className="border-b border-slate-200/80 px-6 py-4 dark:border-white/[0.06]">
            <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-white">Liste des types de services</h2>
            <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">{filteredEntries.length} type(s) trouvé(s)</p>
          </div>
          <div className="overflow-x-auto">
            <table className={RH_TABLE}>
              <thead className={RH_TABLE_HEAD}>
                <tr>
                  <th className={RH_TH}>Nom</th>
                  <th className={RH_TH}>Code</th>
                  <th className={RH_TH}>Description</th>
                  <th className={RH_TH}>Administrateurs</th>
                  {isPlatformAdmin && <th className={RH_TH}>Entreprise</th>}
                  <th className={`${RH_TH} text-right`}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i} className={RH_TABLE_ROW}>{Array.from({ length: columnCount }).map((__, j) => <td key={j} className={RH_TD}><div className={cn("h-4 w-full max-w-[140px]", RH_SKELETON)} /></td>)}</tr>
                )) : error ? (
                  <RHEmptyState icon={faCircleInfo} title="Impossible de charger les types de services" description={error} colSpan={columnCount} />
                ) : currentEntries.length === 0 ? (
                  <RHEmptyState icon={faLayerGroup} title="Aucun type de service trouvé" description={hasActiveFilters ? "Aucun type ne correspond aux filtres." : "Commencez par créer un type de service."} colSpan={columnCount} />
                ) : currentEntries.map((entry) => (
                  <tr key={entry.id} className={RH_TABLE_ROW}>
                    <td className={RH_TD}><div className="min-w-0"><p className="truncate font-semibold text-slate-900 dark:text-white">{entry.name}</p><p className="truncate text-[11px] text-slate-400">#{entry.id}</p></div></td>
                    <td className={RH_TD}>{entry.code ? <RHPill tone="blue">{entry.code}</RHPill> : <span className="text-slate-400">—</span>}</td>
                    <td className={`${RH_TD} max-w-[260px] truncate text-xs text-slate-600 dark:text-slate-300`}>{entry.description || "—"}</td>
                    <td className={RH_TD}>
                      <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                        <FontAwesomeIcon icon={faUsersGear} className="text-xs text-slate-400" />
                        <span>{Array.isArray(entry.Admins) ? entry.Admins.length : "—"}</span>
                      </div>
                    </td>
                    {isPlatformAdmin && <td className={RH_TD}><div className="flex items-center gap-2 text-slate-600 dark:text-slate-300"><FontAwesomeIcon icon={faBuilding} className="text-xs text-slate-400" /><span className="max-w-[170px] truncate">{entry.Enterprise?.name || getEnterpriseName(entry.EnterpriseId)}</span></div></td>}
                    <td className={RH_TD}>
                      <div className="flex items-center justify-end gap-1.5">
                        <RHActionButton icon={faPen} title="Modifier" tone="blue" onClick={() => openEdit(entry)} />
                        <RHActionButton icon={faTrashAlt} title="Supprimer" tone="rose" onClick={() => handleDelete(entry)} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-slate-200/80 px-6 py-4 dark:border-white/[0.06]">
            <RHPagination page={page} maxPage={maxPage} total={filteredEntries.length} onPageChange={setPage} />
          </div>
        </section>
      </div>

      {modalMode && (
        <ServiceTypeFormModal
          mode={modalMode}
          entry={selected}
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
