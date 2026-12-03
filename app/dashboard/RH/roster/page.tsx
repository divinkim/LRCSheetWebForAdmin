"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import { useSession } from "next-auth/react";
import Swal from "sweetalert2";
import { providers } from "@/index";
import { tablesModal } from "@/components/Tables/tablesModal";
import { UsersPlanningsDto, UsersPlanningsResponseDto } from "@/types/global";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faSearch,
  faTrashAlt,
  faCalendarAlt,
  faClock,
  faBuilding,
  faUserGroup,
  faFolderOpen,
  faFileDownload,
  faFilter,
  faLayerGroup,
} from "@fortawesome/free-solid-svg-icons";
import { useToast } from "@/components/toast";
import {
  RHHero,
  RHAsideStat,
  RHStatCard,
  RHSectionTitle,
  RHNavLink,
  RHEmptyState,
  RHActionButton,
  RHPagination,
  RH_PAGE,
  RH_CONTAINER,
  RH_CARD,
  RH_SEARCH_BASE,
  RH_SELECT_BASE,
  RH_BTN_SECONDARY,
  RH_TABLE,
  RH_TABLE_HEAD,
  RH_TABLE_ROW,
  RH_TH,
  RH_TD,
  RH_SKELETON,
} from "@/app/dashboard/RH/_ui";

const REQUIRED_ADMIN_ROLES = ["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE", "ENTERPRISE_ADMIN"];

const WEEKDAY_COLORS: Record<string, string> = {
  Lundi: "bg-[#359ADE]/10 text-[#359ADE] border-[#359ADE]/20 dark:bg-[#359ADE]/15 dark:text-[#8ccfff] dark:border-[#359ADE]/25",
  Mardi: "bg-[#FFAB02]/10 text-[#d18c00] border-[#FFAB02]/20 dark:bg-[#FFAB02]/15 dark:text-[#FFAB02] dark:border-[#FFAB02]/25",
  Mercredi: "bg-slate-500/10 text-slate-600 border-slate-500/20 dark:bg-slate-400/10 dark:text-slate-300 dark:border-slate-500/20",
  Jeudi: "bg-sky-500/10 text-sky-600 border-sky-500/20 dark:bg-sky-400/10 dark:text-sky-400 dark:border-sky-500/20",
  Vendredi: "bg-amber-500/10 text-amber-600 border-amber-500/20 dark:bg-amber-400/10 dark:text-amber-400 dark:border-amber-500/20",
  Samedi: "bg-slate-500/10 text-slate-700 border-slate-500/20 dark:bg-slate-400/10 dark:text-slate-300 dark:border-slate-500/20",
  Dimanche: "bg-slate-400/10 text-slate-500 border-slate-400/20 dark:bg-slate-500/10 dark:text-slate-400 dark:border-slate-500/20",
};

export default function WeekDaysPlanningsList() {
  const { data: session, status } = useSession();

  const [weekDaysPlannings, setWeekDaysPlannings] = useState<UsersPlanningsDto[]>([]);
  const [loading, setIsLoading] = useState(true);
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [selectedDay, setSelectedDay] = useState<string>("ALL");

  const [page, setPage] = useState(1);
  const limit = 8;

  useEffect(() => {
    let isMounted = true;

    const fetchPlannings = async () => {
      if (status !== "authenticated" || !session?.user) return;
      setIsLoading(true);

      try {
        const userEnterpriseId = Number((session.user as { EnterpriseId?: number | string })?.EnterpriseId);
        const response = await providers.API.getAll<UsersPlanningsResponseDto>(
          providers.APIUrl,
          "users-plannings",
          null
        );

        if (!isMounted) return;

        const rawData = response?.data || [];
        const filteredData = rawData.filter((item: { EnterpriseId: number | null }) => {
          if (userEnterpriseId === 1) {
            return [1, 2, 3, 4, null].includes(item.EnterpriseId);
          }
          return item.EnterpriseId === userEnterpriseId;
        });

        setWeekDaysPlannings(filteredData);
      } catch (err) {
        console.error("[Planning Error] Chargement impossible:", err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchPlannings();

    return () => {
      isMounted = false;
    };
  }, [session, status]);

  const availableDays = useMemo(() => {
    const days = new Set<string>();
    weekDaysPlannings.forEach((item) => {
      if (item.WeekDay?.name) days.add(item.WeekDay.name);
    });
    return Array.from(days);
  }, [weekDaysPlannings]);

  const stats = useMemo(() => {
    const totalCollaborators = new Set(weekDaysPlannings.map((p) => p.UserId)).size;
    const totalTypes = new Set(weekDaysPlannings.map((p) => p.PlanningTypeId)).size;
    return {
      totalPlannings: weekDaysPlannings.length,
      totalCollaborators,
      totalTypes,
    };
  }, [weekDaysPlannings]);

  const filteredPlannings = useMemo(() => {
    const query = search.trim().toLowerCase();
    return weekDaysPlannings.filter((item) => {
      const firstname = item?.User?.firstname?.toLowerCase() || "";
      const lastname = item?.User?.lastname?.toLowerCase() || "";
      const dayName = item?.WeekDay?.name?.toLowerCase() || "";

      const matchesSearch =
        !query ||
        firstname.includes(query) ||
        lastname.includes(query) ||
        dayName.includes(query);

      const matchesDay = selectedDay === "ALL" || item?.WeekDay?.name === selectedDay;

      return matchesSearch && matchesDay;
    });
  }, [weekDaysPlannings, search, selectedDay]);

  const maxPage = Math.max(1, Math.ceil(filteredPlannings.length / limit));
  const currentData = useMemo(() => {
    const startIdx = (page - 1) * limit;
    return filteredPlannings.slice(startIdx, startIdx + limit);
  }, [filteredPlannings, page, limit]);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleDayFilterChange = (day: string) => {
    setSelectedDay(day);
    setPage(1);
  };

  const exportToCSV = useCallback(() => {
    if (!filteredPlannings.length) return;

    const headers = ["Collaborateur", "Jour", "Type", "Début", "Fin", "Entreprise"];
    const rows = filteredPlannings.map((item) => [
      `"${item.User?.firstname || ""} ${item.User?.lastname || ""}"`,
      `"${item.WeekDay?.name || ""}"`,
      `"${item.PlanningType?.title || ""}"`,
      `"${item.Planning?.startTime?.split("T")[1]?.slice(0, 5) || ""}"`,
      `"${item.Planning?.endTime?.split("T")[1]?.slice(0, 5) || ""}"`,
      `"${item.Enterprise?.name || ""}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8,\uFEFF" +
      [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `export_planning_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [filteredPlannings]);

  const handleDelete = async (id: number) => {
    const userRole = (session?.user as { adminRole?: string })?.adminRole || "";

    if (!REQUIRED_ADMIN_ROLES.includes(userRole)) {
      return Swal.fire({
        icon: "warning",
        title: "Accès restreint",
        text: "Vous n'avez pas les privilèges nécessaires pour effectuer cette suppression.",
        customClass: {
          confirmButton:
            "bg-[#359ADE] hover:bg-[#2387c8] text-white font-medium rounded-xl px-5 py-2.5 shadow-sm transition-colors",
        },
      });
    }

    const result = await Swal.fire({
      icon: "warning",
      title: "Retirer du planning ?",
      text: "Cette action est irréversible et supprimera le collaborateur de la plage horaire.",
      showCancelButton: true,
      cancelButtonText: "Annuler",
      confirmButtonText: "Oui, supprimer",
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#64748b",
      customClass: {
        popup: "dark:bg-slate-900 dark:text-white rounded-2xl border dark:border-slate-800",
        confirmButton: "rounded-xl font-medium px-5 py-2.5",
        cancelButton: "rounded-xl font-medium px-5 py-2.5",
      },
    });

    if (result.isConfirmed) {
      try {
        await providers.API.delete(providers.APIUrl, "users-plannings", id, {});
        setWeekDaysPlannings((prev) => prev.filter((item) => item.id !== id));
        toast.success("Bravo", "Planning supprimé avec succès");
      } catch (error) {
        toast.error("Erreur", "Impossible de supprimer cet enregistrement.");
      }
    }
  };

  const firstItem = filteredPlannings.length === 0 ? 0 : (page - 1) * limit + 1;
  const lastItem = Math.min(page * limit, filteredPlannings.length);

  return (
    <main className={RH_PAGE}>
      <div
        aria-hidden
        className="pointer-events-none absolute -right-32 -top-40 h-[420px] w-[420px] rounded-full bg-[#359ADE]/[0.06] blur-[110px]"
      />

      <div className={RH_CONTAINER}>
        {tablesModal.map((modal, index) => (
          <RHHero
            key={index}
            label="Gestion RH"
            title={modal.weekDaysPlanningList.pageTitle}
            description="Vue d'ensemble et orchestration du temps de travail des équipes."
            icon={faCalendarAlt}
            chips={[
              { label: "Planning", icon: faCalendarAlt },
              { label: "Équipes", icon: faUserGroup, tone: "orange" },
            ]}
            aside={
              <RHAsideStat
                label="Total plannings"
                value={stats.totalPlannings}
                caption="Créneaux enregistrés"
                icon={faCalendarAlt}
                loading={loading}
              />
            }
          />
        ))}

        <section className="space-y-4">
          <RHSectionTitle
            eyebrow="Vue d'ensemble"
            title="Statistiques du planning"
            subtitle="Suivi global des créneaux et des collaborateurs."
            tone="orange"
          />

          <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <RHStatCard
              label="Total plannings"
              value={stats.totalPlannings}
              loading={loading}
              icon={faCalendarAlt}
              tone="blue"
              caption="Créneaux planifiés"
            />
            <RHStatCard
              label="Collaborateurs"
              value={stats.totalCollaborators}
              loading={loading}
              icon={faUserGroup}
              tone="emerald"
              caption="Effectif planifié"
            />
            <RHStatCard
              label="Types de service"
              value={stats.totalTypes}
              loading={loading}
              icon={faLayerGroup}
              tone="orange"
              caption="Services représentés"
            />
          </div>
        </section>

        <section className="min-w-0 space-y-4">
          <RHSectionTitle
            eyebrow="Répertoire du planning"
            title="Créneaux hebdomadaires"
            subtitle="Consultez et gérez les affectations enregistrées."
            aside={
              <span className="flex items-center gap-2 text-xs text-slate-400">
                <span className="h-2 w-2 rounded-full bg-[#359ADE]" />
                {filteredPlannings.length} résultat(s)
              </span>
            }
          />

          <div className={`${RH_CARD} min-w-0 p-3 sm:p-4`}>
            <div className="flex min-w-0 flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
              <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row">
                <div className="relative min-w-0 flex-1">
                  <FontAwesomeIcon
                    icon={faSearch}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400"
                  />
                  <input
                    type="text"
                    placeholder="Rechercher un nom, prénom ou jour..."
                    value={search}
                    onChange={(e) => handleSearchChange(e.target.value)}
                    className={RH_SEARCH_BASE}
                  />
                </div>

                <div className="relative w-full sm:w-[210px] sm:shrink-0">
                  <FontAwesomeIcon
                    icon={faFilter}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-[#359ADE]"
                  />
                  <select
                    value={selectedDay}
                    onChange={(e) => handleDayFilterChange(e.target.value)}
                    className={RH_SELECT_BASE}
                  >
                    <option value="ALL">Tous les jours</option>
                    {availableDays.map((day) => (
                      <option key={day} value={day}>
                        {day}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex min-w-0 flex-col gap-2 sm:flex-row xl:shrink-0">
                <button
                  type="button"
                  onClick={exportToCSV}
                  disabled={filteredPlannings.length === 0}
                  className={RH_BTN_SECONDARY}
                  title="Exporter au format CSV"
                >
                  <FontAwesomeIcon icon={faFileDownload} />
                  Exporter CSV
                </button>

                {tablesModal.flatMap((modal) =>
                  modal.weekDaysPlanningList.links.map((link) => (
                    <RHNavLink key={link.title} href={link.href || "#"} icon={link.icon}>
                      {link.title}
                    </RHNavLink>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className={`${RH_CARD} min-w-0 overflow-hidden`}>
            <div className="w-full min-w-0 max-w-full overflow-x-auto overscroll-x-contain">
              <table className={RH_TABLE}>
                <thead className={RH_TABLE_HEAD}>
                  <tr>
                    <th scope="col" className={`${RH_TH} px-5`}>Collaborateur</th>
                    <th scope="col" className={RH_TH}>Jour</th>
                    <th scope="col" className={RH_TH}>Service / Type</th>
                    <th scope="col" className={RH_TH}>Plage horaire</th>
                    <th scope="col" className={RH_TH}>Entreprise</th>
                    <th scope="col" className={`${RH_TH} pr-5 text-right`}>Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                  {loading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i} className="animate-pulse">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className={`h-10 w-10 rounded-full ${RH_SKELETON}`} />
                            <div className={`h-4 w-32 ${RH_SKELETON}`} />
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className={`h-6 w-20 ${RH_SKELETON}`} />
                        </td>
                        <td className="px-4 py-4">
                          <div className={`h-4 w-28 ${RH_SKELETON}`} />
                        </td>
                        <td className="px-4 py-4">
                          <div className={`h-7 w-36 ${RH_SKELETON}`} />
                        </td>
                        <td className="px-4 py-4">
                          <div className={`h-4 w-24 ${RH_SKELETON}`} />
                        </td>
                        <td className="px-4 py-4 pr-5 text-right">
                          <div className={`ml-auto h-8 w-8 ${RH_SKELETON}`} />
                        </td>
                      </tr>
                    ))
                  ) : currentData.length > 0 ? (
                    currentData.map((item) => {
                      const formatTime = (isoString?: string | null) =>
                        isoString ? isoString.split("T")[1]?.slice(0, 5) || null : null;

                      const startTime = formatTime(item.Planning?.startTime);
                      const breakStart = formatTime(item.Planning?.breakingStartTime);
                      const resume = formatTime(item.Planning?.resumeEndTime);
                      const endTime = formatTime(item.Planning?.endTime);
                      const hasBreak = Boolean(breakStart && resume);

                      const dayBadgeColor =
                        WEEKDAY_COLORS[item.WeekDay?.name] ||
                        "bg-slate-500/10 text-slate-600 border-slate-500/20 dark:bg-slate-400/10 dark:text-slate-400";

                      const firstname = item.User?.firstname || "";
                      const lastname = item.User?.lastname || "";
                      const userInitials =
                        `${firstname[0] || ""}${lastname[0] || ""}`.toUpperCase() || "U";

                      return (
                        <tr key={item.id} className={RH_TABLE_ROW}>
                          <td className={`${RH_TD} whitespace-nowrap`}>
                            <div className="flex items-center gap-3">
                              {item.User?.photo ? (
                                <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border border-slate-200 shadow-sm dark:border-slate-700">
                                  <img
                                    src={`${providers.ImageUrl}/${item.User.photo}`}
                                    alt={`${firstname} ${lastname}`}
                                    className="object-cover"
                                  />
                                </div>
                              ) : (
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-100 text-xs font-bold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                  {userInitials}
                                </div>
                              )}
                              <div>
                                <p className="font-bold text-slate-900 dark:text-slate-100">
                                  {firstname} {lastname}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className={`${RH_TD} whitespace-nowrap`}>
                            <span
                              className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-xs font-semibold ${dayBadgeColor}`}
                            >
                              {item.WeekDay?.name || "Non spécifié"}
                            </span>
                          </td>

                          <td className={`${RH_TD} whitespace-nowrap`}>
                            <span className="font-medium text-slate-800 dark:text-slate-200">
                              {item.PlanningType?.title || "Standard"}
                            </span>
                          </td>

                          <td className={`${RH_TD} whitespace-nowrap`}>
                            <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200/60 bg-slate-100/80 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                              <FontAwesomeIcon icon={faClock} className="text-[#359ADE]" />
                              <span>
                                {startTime || "--:--"} - {hasBreak ? breakStart : endTime || "--:--"}
                              </span>
                              {hasBreak && (
                                <>
                                  <span className="text-slate-300 dark:text-slate-600">|</span>
                                  <span>
                                    {resume} - {endTime || "--:--"}
                                  </span>
                                </>
                              )}
                            </div>
                          </td>

                          <td className={`${RH_TD} whitespace-nowrap`}>
                            <div className="flex items-center gap-2">
                              {item.Enterprise?.logo ? (
                                <div className="relative h-6 w-6 shrink-0 overflow-hidden rounded-full border border-slate-200 dark:border-slate-700">
                                  <img
                                    src={`${providers.ImageUrl}/${item.Enterprise.logo}`}
                                    alt={item.Enterprise?.name || "Logo"}
                                    sizes="24px"
                                    className="object-cover"
                                  />
                                </div>
                              ) : (
                                <FontAwesomeIcon icon={faBuilding} className="text-xs text-slate-400" />
                              )}
                              <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
                                {item.Enterprise?.name || "N/A"}
                              </span>
                            </div>
                          </td>

                          <td className={`${RH_TD} whitespace-nowrap pr-5 text-right`}>
                            <div className="flex items-center justify-end">
                              <RHActionButton
                                icon={faTrashAlt}
                                title="Retirer du planning"
                                tone="rose"
                                onClick={() => handleDelete(item.id)}
                              />
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <RHEmptyState
                      icon={faFolderOpen}
                      title="Aucun résultat trouvé"
                      description="Ajustez vos filtres ou la recherche pour trouver vos informations."
                      colSpan={6}
                    />
                  )}
                </tbody>
              </table>
            </div>

            <RHPagination
              page={page}
              maxPage={maxPage}
              total={filteredPlannings.length}
              from={firstItem}
              to={lastItem}
              onPageChange={setPage}
            />
          </div>
        </section>

        <footer className="flex flex-col items-center justify-between gap-3 border-t border-slate-200/80 py-5 text-[10px] text-slate-400 sm:flex-row dark:border-white/[0.07]">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#359ADE]" />
            <span className="font-semibold tracking-wide">LRCSheet Management System</span>
          </div>
          <span>Gestion du planning hebdomadaire</span>
        </footer>
      </div>
    </main>
  );
}
