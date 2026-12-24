"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBuilding,
  faCircleInfo,
  faMagnifyingGlass,
  faPen,
  faPlus,
  faRotateRight,
  faShieldHalved,
  faTrashAlt,
  faUserShield,
  faUsersGear,
} from "@fortawesome/free-solid-svg-icons";
import { cn } from "@/lib/utils";
import { providers } from "@/index";
import {
  RHActionButton,
  RHAsideStat,
  RH_BTN_PRIMARY,
  RH_BTN_SECONDARY,
  RH_CARD,
  RH_CONTAINER,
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
} from "@/app/dashboard/ADMIN/_ui";
import SearchableSelect from "@/components/SearchAbaleSelect";
import { ADMIN_ROLE_OPTIONS, getAdminRoleLabel, useAdminsList } from "./hook";

const PAGE_SIZE = 10;
const roleTone = (role: string) => {
  if (role === "SUPER_ADMIN_PLATFORM") return "orange" as const;
  if (role === "SUPER_ADMIN_ENTERPRISE") return "blue" as const;
  if (role === "Reception_Admin") return "slate" as const;
  return "emerald" as const;
};

export default function AdminAccountsPage() {
  const router = useRouter();
  const {
    status,
    canAccess,
    isPlatformAdmin,
    isLoading,
    error,
    enterprises,
    serviceTypes,
    filters,
    updateFilter,
    resetFilters,
    filteredRows,
    stats,
    getEnterpriseName,
    getServiceTypeName,
    deleteAdmin,
    currentAdminId,
  } = useAdminsList();

  const [page, setPage] = useState(1);
  useEffect(() => { if (status === "authenticated" && !canAccess) router.replace("/home"); }, [status, canAccess, router]);
  useEffect(() => { setPage(1); }, [filters]);

  const maxPage = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  useEffect(() => { if (page > maxPage) setPage(maxPage); }, [page, maxPage]);
  const currentRows = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredRows.slice(start, start + PAGE_SIZE);
  }, [filteredRows, page]);

  const roleOptions = useMemo(() => [{ value: "all", title: "Tous les rôles" }, ...ADMIN_ROLE_OPTIONS.map((r) => ({ value: r.value, title: r.label }))], []);
  const entOptions = useMemo(() => [{ value: "all", title: "Toutes les entreprises" }, ...enterprises.map((e) => ({ value: e.id, title: e.name }))], [enterprises]);
  const serviceOptions = useMemo(() => {
    const scoped = filters.enterpriseId === "all"
      ? serviceTypes
      : serviceTypes.filter((st) => st.EnterpriseId === Number(filters.enterpriseId));
    return [{ value: "all", title: "Tous les services" }, ...scoped.map((st) => ({ value: st.id, title: st.name }))];
  }, [serviceTypes, filters.enterpriseId]);
  const hasActiveFilters = filters.search !== "" || filters.role !== "all" || filters.enterpriseId !== "all" || filters.serviceTypeId !== "all";
  const columnCount = isPlatformAdmin ? 7 : 6;

  if (status === "loading") return <RHPageLoading label="Chargement des comptes administrateurs..." />;

  return (
    <main className={RH_PAGE}>
      <div aria-hidden className="pointer-events-none absolute -right-32 -top-40 h-[420px] w-[420px] rounded-full bg-[#359ADE]/[0.06] blur-[110px]" />
      <div className={RH_CONTAINER}>
        <RHHero
          label="Administration"
          title="Comptes administrateurs"
          description="Créez et gérez les comptes administrateurs, leurs rôles et leurs services."
          icon={faUserShield}
          chips={[{ label: "Sécurité & accès", icon: faShieldHalved }, { label: `${stats.total} compte(s)`, icon: faUsersGear, tone: "orange" }]}
          aside={<RHAsideStat label="Comptes actifs" value={stats.active} caption={`sur ${stats.total}`} icon={faUserShield} loading={isLoading} />}
        />

        <section className="space-y-4">
          <RHSectionTitle eyebrow="Vue d'ensemble" title="Indicateurs" subtitle="Aperçu des comptes administrateurs." />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <RHStatCard label="Total comptes" value={stats.total} icon={faUsersGear} tone="blue" loading={isLoading} />
            <RHStatCard label="Actifs" value={stats.active} icon={faUserShield} tone="emerald" loading={isLoading} />
            <RHStatCard label="Inactifs" value={stats.inactive} icon={faCircleInfo} tone="rose" loading={isLoading} />
            <RHStatCard label="Super admins" value={stats.superAdmins} icon={faShieldHalved} tone="orange" loading={isLoading} />
          </div>
        </section>

        <section className={cn(RH_CARD, "space-y-5 p-5 sm:p-6")}>
          <RHSectionTitle
            eyebrow="Recherche & filtres"
            title="Filtrer les comptes"
            subtitle="Nom, email, rôle, entreprise, service."
            aside={
              <div className="flex flex-wrap items-center gap-2">
                <Link href="/dashboard/ADMIN/serviceTypes" className={RH_BTN_SECONDARY}><FontAwesomeIcon icon={faBuilding} />Types de services</Link>
                <Link href="/dashboard/ADMIN/admins/new" className={RH_BTN_PRIMARY}><FontAwesomeIcon icon={faPlus} />Nouveau compte</Link>
              </div>
            }
          />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            <RHField label="Recherche">
              <div className="relative">
                <FontAwesomeIcon icon={faMagnifyingGlass} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-slate-400" />
                <input type="text" value={filters.search} onChange={(e) => updateFilter("search", e.target.value)} placeholder="Nom, email, téléphone..." className={RH_SEARCH_BASE} />
              </div>
            </RHField>
            <RHField label="Rôle">
              <SearchableSelect value={filters.role} options={roleOptions} onChange={(v) => updateFilter("role", String(v))} placeholder="Tous les rôles" searchPlaceholder="Rechercher..." className="h-11 py-0" />
            </RHField>
            {isPlatformAdmin && (
              <RHField label="Entreprise">
                <SearchableSelect
                  value={filters.enterpriseId}
                  options={entOptions}
                  onChange={(v) => {
                    updateFilter("enterpriseId", v === "all" ? "all" : Number(v));
                    updateFilter("serviceTypeId", "all");
                  }}
                  placeholder="Toutes les entreprises"
                  searchPlaceholder="Rechercher..."
                  className="h-11 py-0"
                />
              </RHField>
            )}
            <RHField label="Type de service">
              <SearchableSelect
                value={filters.serviceTypeId}
                options={serviceOptions}
                onChange={(v) => updateFilter("serviceTypeId", v === "all" ? "all" : Number(v))}
                placeholder="Tous les services"
                searchPlaceholder="Rechercher..."
                className="h-11 py-0"
              />
            </RHField>
          </div>
          {hasActiveFilters && (
            <div className="flex justify-end">
              <button type="button" onClick={resetFilters} className={RH_BTN_SECONDARY}><FontAwesomeIcon icon={faRotateRight} />Réinitialiser</button>
            </div>
          )}
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-white/[0.07] dark:bg-[#101d32]">
          <div className="flex h-1 w-full overflow-hidden">
            <div className="h-full w-1/3 bg-[#359ADE]" />
            <div className="h-full w-1/3 bg-[#FFAB02]" />
            <div className="h-full w-1/3 bg-[#359ADE]/40" />
          </div>
          <div className="border-b border-slate-200/80 px-6 py-4 dark:border-white/[0.06]">
            <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-white">Liste des administrateurs</h2>
            <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">{filteredRows.length} compte(s) trouvé(s)</p>
          </div>
          <div className="overflow-x-auto">
            <table className={RH_TABLE}>
              <thead className={RH_TABLE_HEAD}>
                <tr>
                  <th className={RH_TH}>Administrateur</th>
                  <th className={RH_TH}>Rôle</th>
                  <th className={RH_TH}>Contact</th>
                  {isPlatformAdmin && <th className={RH_TH}>Entreprise</th>}
                  <th className={RH_TH}>Type de service</th>
                  <th className={RH_TH}>Statut</th>
                  <th className={`${RH_TH} text-right`}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i} className={RH_TABLE_ROW}>{Array.from({ length: columnCount }).map((__, j) => <td key={j} className={RH_TD}><div className={cn("h-4 w-full max-w-[140px]", RH_SKELETON)} /></td>)}</tr>
                )) : error ? (
                  <RHEmptyState icon={faCircleInfo} title="Impossible de charger les comptes" description={error} colSpan={columnCount} />
                ) : currentRows.length === 0 ? (
                  <RHEmptyState icon={faUserShield} title="Aucun compte trouvé" description={hasActiveFilters ? "Aucun compte ne correspond aux filtres." : "Créez un compte administrateur."} colSpan={columnCount} />
                ) : currentRows.map((r) => (
                  <tr key={r.id} className={RH_TABLE_ROW}>
                    <td className={RH_TD}>
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#359ADE]/10 text-sm font-bold text-[#359ADE]">
                          {r.photo ? (
                            <img src={`${providers.ImageUrl}/${r.photo}`} alt={r.__displayName} className="h-full w-full object-cover" />
                          ) : (
                            r.__displayName.slice(0, 1).toUpperCase() || "A"
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-slate-900 dark:text-white">{r.__displayName}</p>
                          <p className="truncate text-[11px] text-slate-400">#{r.id}{r.id === currentAdminId ? " · Vous" : ""}</p>
                        </div>
                      </div>
                    </td>
                    <td className={RH_TD}><RHPill tone={roleTone(String(r.role))} dot>{getAdminRoleLabel(String(r.role))}</RHPill></td>
                    <td className={RH_TD}><div className="min-w-0 text-xs"><p className="truncate text-slate-700 dark:text-slate-200">{r.email || "—"}</p><p className="truncate text-slate-400">{r.phone || ""}</p></div></td>
                    {isPlatformAdmin && <td className={RH_TD}><div className="flex items-center gap-2 text-slate-600 dark:text-slate-300"><FontAwesomeIcon icon={faBuilding} className="text-xs text-slate-400" /><span className="max-w-[170px] truncate">{getEnterpriseName(r.EnterpriseId)}</span></div></td>}
                    <td className={`${RH_TD} max-w-[160px] truncate`}>{r.ServiceType?.name || getServiceTypeName(r.ServiceTypeId)}</td>
                    <td className={RH_TD}><RHPill tone={r.__status ? "emerald" : "rose"} dot>{r.__status ? "Actif" : "Inactif"}</RHPill></td>
                    <td className={RH_TD}>
                      <div className="flex items-center justify-end gap-1.5">
                        <RHActionButton icon={faPen} title="Modifier" tone="blue" onClick={() => router.push(`/dashboard/ADMIN/admins/edit/${r.id}`)} />
                        <RHActionButton icon={faTrashAlt} title="Supprimer" tone="rose" onClick={() => void deleteAdmin(r.id)} disabled={r.id === currentAdminId} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-slate-200/80 px-6 py-4 dark:border-white/[0.06]">
            <RHPagination page={page} maxPage={maxPage} total={filteredRows.length} onPageChange={setPage} />
          </div>
        </section>
      </div>
    </main>
  );
}
