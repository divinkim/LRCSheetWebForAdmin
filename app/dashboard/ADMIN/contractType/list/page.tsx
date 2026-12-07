"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faSearch,
  faTrashAlt,
  faPen,
  faFileContract,
  faFileDownload,
  faPlus,
  faLayerGroup,
  faBuilding,
} from "@fortawesome/free-solid-svg-icons";
import Swal from "sweetalert2";

import { providers, REQUIRED_ADMIN_ROLES } from "@/index";
import { useToast } from "@/components/toast";
import { ContractType, ContractTypesResponseDto } from "@/types/global";
import {
  RHHero,
  RHAsideStat,
  RHSectionTitle,
  RHStatCard,
  RHEmptyState,
  RHPagination,
  RHActionButton,
  RH_PAGE,
  RH_CONTAINER,
  RH_CARD,
  RH_SEARCH_BASE,
  RH_TABLE,
  RH_TABLE_HEAD,
  RH_TH,
  RH_TABLE_ROW,
  RH_TD,
  RH_SKELETON,
  RH_BTN_PRIMARY,
  RH_BTN_SECONDARY,
} from "@/app/dashboard/ADMIN/_ui";

export default function ContractTypesList() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const toast = useToast();

  const limit = 8;

  const user = session?.user as any;
  const adminRole = user?.adminRole ?? "";
  const mainEnterpriseId = Number(user?.MainEnterpriseId || 0);
  const enterpriseId = Number(user?.EnterpriseId || 0);
  const hasAdminAccess = REQUIRED_ADMIN_ROLES.includes(adminRole);

  const [contractTypes, setContractTypes] = useState<ContractType[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchContractTypes() {
      if (status === "loading") return;

      if (status !== "authenticated" || !session?.user) {
        setLoading(false);
        return;
      }

      if (!REQUIRED_ADMIN_ROLES.includes(adminRole)) {
        window.location.href = "/home";
        return;
      }

      try {
        setLoading(true);
        const response = await providers.API.getAll<ContractTypesResponseDto>(
          providers.APIUrl,
          "contract-types",
          null
        );
        const raw = response.data || [];

        let filtered: ContractType[] = [];

        if (adminRole === REQUIRED_ADMIN_ROLES[0]) {
          filtered = raw;
        } else if (adminRole === REQUIRED_ADMIN_ROLES[1]) {
          filtered = raw.filter((ct) => ct.EnterpriseId === mainEnterpriseId);
        } else {
          filtered = raw.filter((ct) => ct.EnterpriseId === enterpriseId);
        }

        setContractTypes(filtered);
      } catch (error) {
        toast.error("Erreur", "Erreur lors de la récupération des types de contrat");
        console.error("Erreur fetchContractTypes:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchContractTypes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, session, adminRole, enterpriseId]);

  const filteredContractTypes = useMemo(() => {
    const query = search.trim().toLowerCase();
    return contractTypes.filter((ct) => {
      return (
        !query ||
        ct.title?.toLowerCase().includes(query) ||
        ct.description?.toLowerCase().includes(query) ||
        ct.Enterprise?.name?.toLowerCase().includes(query)
      );
    });
  }, [contractTypes, search]);

  const maxPage = Math.max(1, Math.ceil(filteredContractTypes.length / limit));

  const currentData = useMemo(() => {
    const startIdx = (page - 1) * limit;
    return filteredContractTypes.slice(startIdx, startIdx + limit);
  }, [filteredContractTypes, page, limit]);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const checkAccessAndExecute = (action: () => void) => {
    if (!hasAdminAccess) {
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
  };

  const exportToCSV = useCallback(() => {
    const headers = ["ID", "Titre", "Description", "Entreprise", "Créé le"];
    const rows = filteredContractTypes.map((ct) => [
      ct.id,
      `"${(ct.title || "").replace(/"/g, '""')}"`,
      `"${(ct.description || "").replace(/"/g, '""')}"`,
      `"${(ct.Enterprise?.name || "").replace(/"/g, '""')}"`,
      `"${ct.createdAt || ""}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `contract-types_export_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [filteredContractTypes]);

  const handleDeleteContractType = (id: number) => {
    checkAccessAndExecute(() => {
      Swal.fire({
        icon: "warning",
        title: "Confirmer la suppression",
        text: "Êtes-vous sûr de vouloir supprimer ce type de contrat ?",
        showCancelButton: true,
        cancelButtonText: "Annuler",
        confirmButtonText: "Oui, supprimer",
        confirmButtonColor: "#ef4444",
        cancelButtonColor: "#64748b",
        customClass: {
          popup:
            "dark:bg-slate-800 dark:text-white rounded-xl border dark:border-slate-700",
        },
      }).then(async (confirmed) => {
        if (confirmed.isConfirmed) {
          try {
            await providers.API.delete(providers.APIUrl, "contract-types", id, {});
            toast.success("Bravo", "Type de contrat supprimé avec succès");
            setContractTypes((prev) => prev.filter((ct) => ct.id !== id));
          } catch (err) {
            toast.error("Erreur", err instanceof Error ? err.message : "Erreur réseau");
          }
        }
      });
    });
  };

  return (
    <main className={RH_PAGE}>
      <div
        aria-hidden
        className="pointer-events-none absolute -right-32 -top-40 h-[420px] w-[420px] rounded-full bg-[#359ADE]/[0.06] blur-[110px]"
      />
      <div className={RH_CONTAINER}>
        <RHHero
          label="Gestion des contrats"
          title="Types de contrat"
          description="Gestion centralisée et suivi des types de contrat."
          icon={faFileContract}
          chips={[
            { label: "Administration", icon: faFileContract },
            { label: "Types", icon: faLayerGroup },
          ]}
          aside={
            <RHAsideStat
              label="Types"
              value={contractTypes.length}
              caption="Enregistrés"
              icon={faFileContract}
              loading={loading}
            />
          }
        />

        <section className="space-y-4">
          <RHSectionTitle
            eyebrow="Vue d'ensemble"
            title="Statistiques des types de contrat"
            subtitle="Suivi des types et des entreprises couvertes."
          />
          <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <RHStatCard
              label="Total types"
              value={contractTypes.length}
              icon={faFileContract}
              tone="blue"
              loading={loading}
              caption="Tous enregistrés"
            />
            <RHStatCard
              label="Entreprises"
              value={new Set(contractTypes.map((ct) => ct.Enterprise?.name || "-")).size}
              icon={faBuilding}
              tone="orange"
              loading={loading}
            />
          </div>
        </section>

        <section className="min-w-0 space-y-4">
          <RHSectionTitle
            eyebrow="Répertoire"
            title="Liste des types de contrat"
            subtitle="Consultez et gérez les types de contrat enregistrés."
            aside={
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                {filteredContractTypes.length} résultat(s)
              </div>
            }
          />

          <div className={`${RH_CARD} min-w-0 p-3 sm:p-4`}>
            <div className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative min-w-0 flex-1">
                <FontAwesomeIcon
                  icon={faSearch}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400"
                />
                <input
                  type="text"
                  placeholder="Rechercher par titre, description ou entreprise..."
                  value={search}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  className={RH_SEARCH_BASE}
                />
              </div>

              <div className="flex min-w-0 flex-col gap-2 sm:flex-row lg:shrink-0">
                <button
                  type="button"
                  onClick={exportToCSV}
                  disabled={filteredContractTypes.length === 0}
                  className={RH_BTN_SECONDARY}
                  title="Exporter au format CSV"
                >
                  <FontAwesomeIcon icon={faFileDownload} />
                  <span>Exporter CSV</span>
                </button>

                <Link href="/dashboard/ADMIN/contractType/new" className={RH_BTN_PRIMARY}>
                  <FontAwesomeIcon icon={faPlus} />
                  <span>Ajouter un type</span>
                </Link>
              </div>
            </div>
          </div>
        </section>

        <div className={`${RH_CARD} min-w-0 overflow-hidden`}>
          <div className="w-full min-w-0 max-w-full overflow-x-auto">
            <table className={RH_TABLE}>
              <thead className={RH_TABLE_HEAD}>
                <tr>
                  <th className={`${RH_TH} px-5`}>Titre</th>
                  <th className={`${RH_TH} px-5`}>Description</th>
                  <th className={`${RH_TH} px-5`}>Entreprise</th>
                  <th className={`${RH_TH} px-5 text-right`}>Actions</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  Array.from({ length: limit }).map((_, index) => (
                    <tr key={index} className="animate-pulse">
                      <td className={RH_TD}>
                        <div className={`h-4 w-40 ${RH_SKELETON}`} />
                      </td>
                      <td className={RH_TD}>
                        <div className={`h-4 w-64 ${RH_SKELETON}`} />
                      </td>
                      <td className={RH_TD}>
                        <div className="flex items-center gap-3">
                          <div className={`h-8 w-8 rounded-lg ${RH_SKELETON}`} />
                          <div className={`h-4 w-28 ${RH_SKELETON}`} />
                        </div>
                      </td>
                      <td className={RH_TD}>
                        <div className="flex items-center justify-end gap-2">
                          <div className={`h-8 w-8 rounded-lg ${RH_SKELETON}`} />
                          <div className={`h-8 w-8 rounded-lg ${RH_SKELETON}`} />
                        </div>
                      </td>
                    </tr>
                  ))
                ) : currentData.length > 0 ? (
                  currentData.map((ct) => (
                    <tr key={ct.id} className={RH_TABLE_ROW}>
                      <td className={`${RH_TD} whitespace-nowrap font-semibold text-slate-900 dark:text-slate-100`}>
                        {ct.title || "-"}
                      </td>

                      <td className={`${RH_TD} text-slate-600 dark:text-slate-400`}>
                        {ct.description ? `${ct.description.slice(0, 60)}${ct.description.length > 60 ? "..." : ""}` : "-"}
                      </td>

                      <td className={`${RH_TD} whitespace-nowrap text-slate-600 dark:text-slate-400`}>
                        <div className="flex items-center gap-3">
                          {ct.Enterprise?.logo && (
                            <img
                              src={`${providers.ImageUrl}/${ct.Enterprise.logo}`}
                              alt={`Logo ${ct.Enterprise?.name || ""}`}
                              width={32}
                              height={32}
                              className="h-8 w-8 rounded-lg border border-slate-200 bg-white object-contain p-0.5 dark:border-white/10"
                            />
                          )}
                          <span>{ct.Enterprise?.name || "-"}</span>
                        </div>
                      </td>

                      <td className={RH_TD}>
                        <div className="flex items-center justify-end gap-1">
                          <RHActionButton
                            icon={faPen}
                            title="Modifier"
                            tone="orange"
                            onClick={() =>
                              checkAccessAndExecute(() => {
                                router.push(`/dashboard/ADMIN/contractType/edit/${ct.id}`);
                              })
                            }
                          />

                          <RHActionButton
                            icon={faTrashAlt}
                            title="Supprimer"
                            tone="rose"
                            onClick={() => handleDeleteContractType(ct.id)}
                          />
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <RHEmptyState
                    icon={faFileContract}
                    title="Aucun type de contrat trouvé."
                    description="Aucun résultat ne correspond à votre recherche."
                    colSpan={4}
                  />
                )}
              </tbody>
            </table>
          </div>

          <RHPagination
            page={page}
            maxPage={maxPage}
            total={filteredContractTypes.length}
            from={filteredContractTypes.length === 0 ? 0 : (page - 1) * limit + 1}
            to={Math.min(page * limit, filteredContractTypes.length)}
            onPageChange={setPage}
          />
        </div>
      </div>
    </main>
  );
}
