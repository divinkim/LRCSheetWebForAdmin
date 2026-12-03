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
  faUserPlus,
  faUserGroup,
  faBuilding,
  faFileDownload,
  faLayerGroup,
} from "@fortawesome/free-solid-svg-icons";
import Swal from "sweetalert2";

import { providers } from "@/index";
import { tablesModal } from "@/components/Tables/tablesModal";
import { useToast } from "@/components/toast";
import { Post, PostsResponseDto } from "@/types/global";
import {
  RHHero,
  RHAsideStat,
  RHSectionTitle,
  RHStatCard,
  RHPill,
  RHEmptyState,
  RHPagination,
  RHActionButton,
  RH_CARD,
  RH_PAGE,
  RH_CONTAINER,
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

export default function postsList() {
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
  const [postsList, setPostsList] = useState<Post[]>([]);
  const [search, setSearch] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  // 3. Récupération des données utilisateurs
  useEffect(() => {
    async function fetchUsers() {
      if (status === "loading") return;

      if (status !== "authenticated" || !session?.user) {
        setLoading(false);
        return;
      }

      if (!REQUIRED_ADMIN_ROLES.includes(adminRole)) return window.location.href = "/home";

      try {
        setLoading(true);
        const posts = await providers.API.getAll<PostsResponseDto>(providers.APIUrl, "posts", null);
        const rawUsers: Post[] = posts.data;

        let filtered: Post[] = [];

        if (adminRole === "Super_Admin_Platform") {
          filtered = rawUsers;
        } else if (adminRole === "Super_Admin_Enterprise") {
          filtered = rawUsers.filter(
            (u) => u.Enterprise?.MainEnterpriseId === mainEnterpriseId
          );
        } else if (adminRole === "Enterprise_Admin") {
          filtered = rawUsers.filter(
            (u) => u.EnterpriseId === enterpriseId
          );
        }

        setPostsList(filtered);
      } catch (error) {
        toast.error("Erreur", "Erreur lors de la récupération des collaborateurs");
        console.error("Erreur fetchUsers:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchUsers();
  }, [status, session, adminRole, mainEnterpriseId, enterpriseId]);

  // 4. Métriques KPI
  const stats = useMemo(() => {
    // const totalUsers = postsList.length;
    // const activeUsers = postsList.filter((u) => u.status === true).length;
    // const totalEnterprises = new Set(
    //   postsList.map((u) => u.Enterprise?.name).filter(Boolean)
    // ).size;

    // return {
    //   totalUsers,
    //   activeUsers,
    //   totalEnterprises,
    // };
  }, [postsList]);

  // 5. Filtrage & Recherche
  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return postsList.filter((post) => {
      const matchesSearch =
        !query ||
        post.title?.toLowerCase().includes(query)
      //   const matchesStatus =
      //     selectedStatus === "ALL" ||
      //     (selectedStatus === "ACTIVE" && user.status === true) ||
      //     (selectedStatus === "INACTIVE" && user.status === false);
      return matchesSearch;
    });
  }, [postsList, search, selectedStatus]);

  //Pagination & Découpage des données
  const maxPage = Math.max(1, Math.ceil(filteredUsers.length / limit));

  const currentData = useMemo(() => {
    const startIdx = (page - 1) * limit;
    return filteredUsers.slice(startIdx, startIdx + limit);
  }, [filteredUsers, page, limit]);

  //Gestionnaires d'événements (Handlers)
  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleStatusFilterChange = (statusValue: string) => {
    setSelectedStatus(statusValue);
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
    const headers = ["Nom", "Prénom", "Email", "Genre", "Entreprise", "Statut"];
    const rows = filteredUsers.map((user) => [
      //   `"${user.lastname || ""}"`,
      //   `"${user.firstname || ""}"`,
      //   `"${user.email || ""}"`,
      //   `"${user.gender || ""}"`,
      //   `"${user.Enterprise?.name || "N/A"}"`,
      //   `"${user.status ? "Actif" : "Inactif"}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `collaborateurs_export_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [filteredUsers]);

  // Suppression d'un utilisateur
  const handleDeletePost = (id: number) => {
    checkAccessAndExecute(() => {
      Swal.fire({
        icon: "warning",
        title: "Confirmer la suppression",
        text: "Êtes-vous sûr de vouloir supprimer ce collaborateur ?",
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
              "posts",
              id,
              {}
            );
            toast.success("Bravo", "Poste supprimé avec succès");
            setPostsList((prev) => prev.filter((u) => u.id !== id));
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
        {tablesModal.map((e, index) => (
          <RHHero
            key={index}
            label="Administration"
            title={e.postsList.pageTitle}
            description="Gestion centralisée et suivi des profils collaborateurs."
            icon={faUserGroup}
            chips={[
              { label: "Administration", icon: faUserGroup, tone: "blue" },
              { label: "Postes", icon: faLayerGroup, tone: "orange" },
            ]}
            aside={
              <RHAsideStat
                label="Postes"
                value={postsList.length}
                caption="Enregistrés"
                icon={faUserGroup}
                loading={loading}
              />
            }
          />
        ))}

        <section className="space-y-4">
          <RHSectionTitle
            eyebrow="Vue d'ensemble"
            title="Statistiques des postes"
            subtitle="Suivi des postes, départements et entreprises couverts."
          />
          <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <RHStatCard
              label="Total postes"
              value={postsList.length}
              icon={faUserGroup}
              tone="blue"
              loading={loading}
              caption="Tous les postes"
            />
            <RHStatCard
              label="Départements"
              value={new Set(postsList.map((post) => post.DepartmentPost?.name).filter(Boolean)).size}
              icon={faLayerGroup}
              tone="orange"
              loading={loading}
            />
            <RHStatCard
              label="Entreprises"
              value={new Set(postsList.map((post) => post.Enterprise?.name).filter(Boolean)).size}
              icon={faBuilding}
              tone="emerald"
              loading={loading}
            />
          </div>
        </section>

        <section className="min-w-0 space-y-4">
          <RHSectionTitle
            eyebrow="Répertoire"
            title="Liste des postes"
            subtitle="Consultez et gérez les postes enregistrés."
            aside={
              <RHPill tone="emerald" dot>
                {filteredUsers.length} résultat(s)
              </RHPill>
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
                  placeholder="Rechercher par le titre...."
                  value={search}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  className={RH_SEARCH_BASE}
                />
              </div>

              <div className="flex min-w-0 flex-col gap-2 sm:flex-row lg:shrink-0">
                <button
                  type="button"
                  onClick={exportToCSV}
                  disabled={filteredUsers.length === 0}
                  className={RH_BTN_SECONDARY}
                  title="Exporter au format CSV"
                >
                  <FontAwesomeIcon icon={faFileDownload} />
                  <span>Exporter</span>
                </button>

                <Link
                  href="/dashboard/ADMIN/post/new"
                  className={`${RH_BTN_PRIMARY} ${!["Super_Admin_Platform", "Super_Admin_Enterprise"].includes(adminRole) ? "hidden" : "block"}`}
                >
                  <FontAwesomeIcon icon={faUserPlus} />
                  <span>Ajouter un poste</span>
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
                  {tablesModal.flatMap((e) =>
                    e.postsList.table.titles.map((item, idx) => (
                      <th key={idx} scope="col" className={`${RH_TH} px-5`}>
                        {item.title}
                      </th>
                    ))
                  )}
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
                        <div className={`h-4 w-44 ${RH_SKELETON}`} />
                      </td>
                      <td className={RH_TD}>
                        <div className={`h-4 w-24 ${RH_SKELETON}`} />
                      </td>
                      <td className={RH_TD}>
                        <div className={`h-4 w-28 ${RH_SKELETON}`} />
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
                  currentData.map((post) => (
                    <tr key={post.id} className={RH_TABLE_ROW}>
                      <td className={`${RH_TD} whitespace-nowrap font-semibold text-slate-900 dark:text-slate-100`}>
                        {post.title ?? ""}
                      </td>

                      <td className={`${RH_TD} text-slate-600 dark:text-slate-400`}>
                        <div className="max-w-[280px] truncate" title={post.description || undefined}>
                          {post.description?.slice(0, 7) ?? "-"} ...
                        </div>
                      </td>

                      <td className={RH_TD}>
                        {post.Enterprise?.logo ? (
                          <div className="relative h-8 w-8 overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700">
                            <img
                              src={`${providers.ImageUrl}/${post.Enterprise.logo}`}
                              alt={post.Enterprise.name || "Entreprise"}
                              sizes="32px"
                              className="object-cover"
                            />
                          </div>
                        ) : (
                          <span className="whitespace-nowrap rounded-md bg-slate-100 px-2.5 py-1 text-sm font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            {post.Enterprise?.name || "N/A"}
                          </span>
                        )}
                      </td>

                      <td className={`${RH_TD} whitespace-nowrap text-slate-600 dark:text-slate-400`}>
                        {post.DepartmentPost.name ?? "-"}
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
                                  `/dashboard/ADMIN/post/edit/${post.id}`
                                );
                              })
                            }
                          />

                          <RHActionButton
                            icon={faTrashAlt}
                            title="Supprimer"
                            tone="rose"
                            onClick={() => handleDeletePost(post.id)}
                          />
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <RHEmptyState
                    icon={faUserGroup}
                    title="Aucun collaborateur trouvé."
                    description="Aucun résultat ne correspond à votre recherche."
                    colSpan={5}
                  />
                )}
              </tbody>
            </table>
          </div>

          <RHPagination
            page={page}
            maxPage={maxPage}
            total={filteredUsers.length}
            from={filteredUsers.length === 0 ? 0 : (page - 1) * limit + 1}
            to={Math.min(page * limit, filteredUsers.length)}
            onPageChange={setPage}
          />
        </div>
      </div>
    </main>
  );
}
