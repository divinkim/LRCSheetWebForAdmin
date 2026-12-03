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
  faBuilding,
  faFileDownload,
  faPlus,
  faLayerGroup,
} from "@fortawesome/free-solid-svg-icons";
import Swal from "sweetalert2";

import { providers } from "@/index";
import { useToast } from "@/components/toast";
import { DepartmentPost, DepartmentsPostResponseDto } from "@/types/global";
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

const REQUIRED_ADMIN_ROLES = ["Super_Admin_Platform", "Super_Admin_Enterprise", "Enterprise_Admin"];

export default function DepartmentsList() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const toast = useToast();

  // Configuration & Constantes
  const limit = 8;

  // 1. Déstructuration sécurisée des données de session
  const user = session?.user as any;
  const adminRole = user?.adminRole ?? "";
  const mainEnterpriseId = Number(user?.MainEnterpriseId || 0);
  const enterpriseId = Number(user?.EnterpriseId || 0);
  const hasAdminAccess = REQUIRED_ADMIN_ROLES.includes(adminRole);

  // 2. États locaux
  const [departmentsList, setDepartmentsList] = useState<DepartmentPost[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  // 3. Récupération des données des départements
  useEffect(() => {
    async function fetchDepartments() {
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
        // Utilisation de la réponse typée DepartmentsPostResponseDto
        const response = await providers.API.getAll<DepartmentsPostResponseDto>(providers.APIUrl, "departments", null);
        const rawDepartments: DepartmentPost[] = response.data;

        let filtered: DepartmentPost[] = [];

        if (adminRole === "Super_Admin_Platform") {
          filtered = rawDepartments;
        } else if (adminRole === "Enterprise_Admin" || adminRole === "Super_Admin_Enterprise") {
          // Filtrage par EnterpriseId si nécessaire selon votre logique métier
          filtered = rawDepartments.filter(
            (dept) => dept.EnterpriseId === enterpriseId || adminRole === "Super_Admin_Enterprise"
          );
        }

        setDepartmentsList(filtered);
      } catch (error) {
        toast.error("Erreur", "Erreur lors de la récupération des départements");
        console.error("Erreur fetchDepartments:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchDepartments();
  }, [status, session, adminRole, enterpriseId]);

  // 4. Filtrage & Recherche
  const filteredDepartments = useMemo(() => {
    const query = search.trim().toLowerCase();

    return departmentsList.filter((dept) => {
      const matchesSearch =
        !query ||
        dept.name?.toLowerCase().includes(query) ||
        dept.description?.toLowerCase().includes(query);
      return matchesSearch;
    });
  }, [departmentsList, search]);

  // Pagination & Découpage des données
  const maxPage = Math.max(1, Math.ceil(filteredDepartments.length / limit));

  const currentData = useMemo(() => {
    const startIdx = (page - 1) * limit;
    return filteredDepartments.slice(startIdx, startIdx + limit);
  }, [filteredDepartments, page, limit]);

  // Gestionnaires d'événements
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

  // Export CSV
  const exportToCSV = useCallback(() => {
    const headers = ["ID", "Nom", "Description", "Entreprise", "Créé le"];
    const rows = filteredDepartments.map((dept) => [
      dept.id,
      `"${dept.name || ""}"`,
      `"${dept.description || ""}"`,
      dept.EnterpriseId,
      `"${dept.createdAt || ""}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `departements_export_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [filteredDepartments]);

  // Suppression d'un département
  const handleDeleteDepartment = (id: number) => {
    checkAccessAndExecute(() => {
      Swal.fire({
        icon: "warning",
        title: "Confirmer la suppression",
        text: "Êtes-vous sûr de vouloir supprimer ce département ?",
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
            await providers.API.delete(
              providers.APIUrl,
              "departments",
              id,
              {}
            );
            toast.success("Bravo", "Département supprimé avec succès");
            setDepartmentsList((prev) => prev.filter((dept) => dept.id !== id));
          } catch (err) {
            toast.error(
              "Erreur",
              err instanceof Error ? err.message : "Erreur réseau"
            );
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
          label="Gestion des départements"
          title="Départements"
          description="Gestion centralisée et suivi des départements de postes."
          icon={faBuilding}
          chips={[
            { label: "Administration", icon: faBuilding },
            { label: "Organisation", icon: faLayerGroup },
          ]}
          aside={
            <RHAsideStat
              label="Départements"
              value={departmentsList.length}
              caption="Enregistrés"
              icon={faBuilding}
              loading={loading}
            />
          }
        />

        <section className="space-y-4">
          <RHSectionTitle
            eyebrow="Vue d'ensemble"
            title="Statistiques des départements"
            subtitle="Suivi des départements et des entreprises couvertes."
          />
          <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <RHStatCard
              label="Total départements"
              value={departmentsList.length}
              icon={faBuilding}
              tone="blue"
              loading={loading}
              caption="Tous enregistrés"
            />
            <RHStatCard
              label="Entreprises"
              value={new Set(departmentsList.map((dept) => dept.Enterprise?.name ?? "-")).size}
              icon={faLayerGroup}
              tone="orange"
              loading={loading}
            />
            <RHStatCard
              label="Résultats affichés"
              value={filteredDepartments.length}
              icon={faLayerGroup}
              tone="emerald"
              loading={loading}
            />
          </div>
        </section>

        <section className="min-w-0 space-y-4">
          <RHSectionTitle
            eyebrow="Répertoire"
            title="Liste des départements"
            subtitle="Consultez et gérez les départements enregistrés."
            aside={
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                {filteredDepartments.length} résultat(s)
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
                  placeholder="Rechercher par nom ou description..."
                  value={search}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  className={RH_SEARCH_BASE}
                />
              </div>

              <div className="flex min-w-0 flex-col gap-2 sm:flex-row lg:shrink-0">
                <button
                  type="button"
                  onClick={exportToCSV}
                  disabled={filteredDepartments.length === 0}
                  className={RH_BTN_SECONDARY}
                  title="Exporter au format CSV"
                >
                  <FontAwesomeIcon icon={faFileDownload} />
                  <span>Exporter CSV</span>
                </button>

                <Link href="/dashboard/ADMIN/department/new" className={RH_BTN_PRIMARY}>
                  <FontAwesomeIcon icon={faPlus} />
                  <span>Ajouter un département</span>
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
                  <th className={`${RH_TH} px-5`}>Nom</th>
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
                        <div className={`h-4 w-32 ${RH_SKELETON}`} />
                      </td>
                      <td className={RH_TD}>
                        <div className={`h-4 w-48 ${RH_SKELETON}`} />
                      </td>
                      <td className={RH_TD}>
                        <div className={`h-4 w-24 ${RH_SKELETON}`} />
                      </td>
                      <td className={RH_TD}>
                        <div className="flex items-center gap-2">
                          <div className={`h-8 w-8 rounded-lg ${RH_SKELETON}`} />
                          <div className={`h-8 w-8 rounded-lg ${RH_SKELETON}`} />
                        </div>
                      </td>
                    </tr>
                  ))
                ) : currentData.length > 0 ? (
                  currentData.map((dept) => (
                    <tr key={dept.id} className={RH_TABLE_ROW}>
                      <td className={`${RH_TD} whitespace-nowrap font-semibold text-slate-900 dark:text-slate-100`}>
                        {dept.name ?? ""}
                      </td>

                      <td className={`${RH_TD} text-slate-600 dark:text-slate-400`}>
                        {dept.description ? `${dept.description.slice(0, 30)}...` : "-"}
                      </td>

                      <td className={`${RH_TD} whitespace-nowrap text-slate-600 dark:text-slate-400`}>
                        {dept.Enterprise?.name ?? "-"}
                      </td>

                      <td className={RH_TD}>
                        <div className="flex items-center justify-end gap-1">
                          <RHActionButton
                            icon={faPen}
                            title="Modifier"
                            tone="orange"
                            onClick={() =>
                              checkAccessAndExecute(() => {
                                router.push(
                                  `/dashboard/ADMIN/departments/edit/${dept.id}`
                                );
                              })
                            }
                          />

                          <RHActionButton
                            icon={faTrashAlt}
                            title="Supprimer"
                            tone="rose"
                            onClick={() => handleDeleteDepartment(dept.id)}
                          />
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <RHEmptyState
                    icon={faBuilding}
                    title="Aucun département trouvé."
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
            total={filteredDepartments.length}
            from={filteredDepartments.length === 0 ? 0 : (page - 1) * limit + 1}
            to={Math.min(page * limit, filteredDepartments.length)}
            onPageChange={setPage}
          />
        </div>
      </div>
    </main>
  );
}
