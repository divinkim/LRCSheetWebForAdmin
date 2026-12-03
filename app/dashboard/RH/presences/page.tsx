"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faChevronLeft,
  faChevronRight,
  faSearch,
  faTimes,
  faUserCheck,
  faClock,
  faUserXmark,
  faUsers,
  faEye,
  faTrashAlt,
  faFileDownload,
  faPlus,
  faSignInAlt,
  faCoffee,
  faRedoAlt,
  faSignOutAlt,
  faCheckCircle,
  faHourglassHalf,
  faTimesCircle,
  faExclamationCircle,
  faCalendarAlt,
} from "@fortawesome/free-solid-svg-icons";
import Swal from "sweetalert2";

import { providers } from "@/index";
import { tablesModal } from "@/components/Tables/tablesModal";
import { PresencesListHookModal } from "./hook";
import AddPresenceModal from "./new/page";
import { UpdatePresenceModal } from "./edit/modal";
import { useToast } from "@/components/toast";
import {
  RH_PAGE,
  RH_CONTAINER,
  RH_CARD,
  RH_TH,
  RH_TD,
  RH_TABLE_HEAD,
  RH_TABLE_ROW,
  RH_SEARCH_BASE,
  RH_BTN_PRIMARY,
  RH_BTN_SECONDARY,
  RHHero,
  RHAsideStat,
  RHSectionTitle,
  RHStatCard,
  RHEmptyState,
} from "@/app/dashboard/RH/_ui";

const REQUIRED_ADMIN_ROLES = [
  "SUPER_ADMIN_PLATFORM",
  "SUPER_ADMIN_ENTERPRISE",
];

const STATUS_STYLES = {
  onTime: {
    pill: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
    dot: "bg-emerald-500",
  },
  late: {
    pill: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20",
    dot: "bg-amber-500",
  },
  other: {
    pill: "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20",
    dot: "bg-rose-500",
  },
};

const statusKey = (status?: string | null) =>
  status === "A temps"
    ? "onTime"
    : status === "En retard"
      ? "late"
      : "other";

export default function PresencesList() {
  const {
    presencesListCloned,
    setPresencesList,
    adminRole,
    onSearch,
    isLoading,
    setPresencesListCloned,
  } = PresencesListHookModal();

  const toast = useToast();

  const [currentPage, setCurrentPage] = useState(1);
  const limit = 8;

  const [showAddPresenceModal, setShowAddPresenceModal] = useState(false);
  const [showUpdatePresenceModal, setShowUpdatePresenceModal] = useState(false);

  const totalPages = Math.max(
    1,
    Math.ceil(presencesListCloned.length / limit)
  );

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * limit;
    return presencesListCloned.slice(start, start + limit);
  }, [presencesListCloned, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [presencesListCloned.length]);

  const stats = useMemo(() => {
    const total = presencesListCloned.length;
    const onTime = presencesListCloned.filter(
      (p) => p.status === "A temps"
    ).length;
    const late = presencesListCloned.filter(
      (p) => p.status === "En retard"
    ).length;
    const absent = total - onTime - late;

    return { total, onTime, late, absent };
  }, [presencesListCloned]);

  const hasAdminAccess = useCallback(() => {
    if (!REQUIRED_ADMIN_ROLES.includes(adminRole ?? "")) {
      Swal.fire({
        icon: "warning",
        title: "Accès restreint",
        text: "Vous n'avez pas les droits nécessaires pour effectuer cette action.",
        customClass: {
          confirmButton:
            "bg-[#359ADE] hover:bg-[#2387c8] text-white font-medium rounded-full px-6 py-2.5 shadow-sm transition-colors",
        },
      });
      return false;
    }

    return true;
  }, [adminRole]);

  const exportToCSV = useCallback(() => {
    const headers = [
      "Collaborateur",
      "Arrivée",
      "Pause",
      "Reprise",
      "Départ",
      "Date",
      "Entreprise",
      "Statut",
    ];

    const rows = presencesListCloned.map((item) => [
      `"${item.User?.lastname || ""} ${item.User?.firstname || ""}"`,
      `"${item.arrivalTime || "--:--"}"`,
      `"${item.breakStartTime || "--:--"}"`,
      `"${item.resumeTime || "--:--"}"`,
      `"${item.departureTime || "--:--"}"`,
      `"${item.createdAt ? new Date(item.createdAt).toLocaleDateString("fr-FR") : ""}"`,
      `"${item.Enterprise?.name || "N/A"}"`,
      `"${item.status || "N/A"}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");

    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `presences_export_${new Date().toISOString().slice(0, 10)}.csv`
    );

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [presencesListCloned]);

  const handleDelete = (
    userId: number,
    date: string,
    itemId: number
  ) => {
    if (!hasAdminAccess()) return;

    Swal.fire({
      icon: "warning",
      title: "Confirmer la suppression",
      text: "Êtes-vous sûr de vouloir supprimer cet enregistrement de présence ?",
      showCancelButton: true,
      cancelButtonText: "Annuler",
      confirmButtonText: "Oui, supprimer",
      confirmButtonColor: "#e11d48",
      cancelButtonColor: "#64748b",
      customClass: {
        popup:
          "dark:bg-[#101d32] dark:text-white rounded-2xl border dark:border-white/10",
      },
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await providers.API.delete(
            providers.APIUrl,
            "attendances/from-admin",
            null,
            { usersId: [userId], date }
          );

          toast.success("Bravo", "Horaires supprimées avec succès.");

          setPresencesListCloned((prev) =>
            prev.filter((a) => a.id !== itemId)
          );
        } catch {
          toast.error(
            "Erreur",
            "Une erreur est survenue lors de la suppression."
          );
        }
      }
    });
  };

  const closeModals = () => {
    setShowAddPresenceModal(false);
    setShowUpdatePresenceModal(false);

    const presencesData = localStorage.getItem("presencesData");

    if (presencesData) {
      const parsedData = JSON.parse(presencesData);
      setPresencesListCloned(parsedData);
      setPresencesList(parsedData);
    }
  };

  const time = (v?: string | null) => v || "--:--";

  return (
    <main className={RH_PAGE}>
      <div
        aria-hidden
        className="pointer-events-none absolute -right-32 -top-40 h-[420px] w-[420px] rounded-full bg-[#359ADE]/[0.06] blur-[110px]"
      />

      <div className={RH_CONTAINER}>
        {(showAddPresenceModal || showUpdatePresenceModal) && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overflow-x-hidden bg-slate-950/50 p-3 backdrop-blur-sm sm:p-5">
            <div className={`${RH_CARD} relative box-border max-h-[calc(100dvh-1.5rem)] w-full min-w-0 max-w-2xl overflow-x-hidden overflow-y-auto p-4 shadow-2xl sm:max-h-[calc(100dvh-2.5rem)] sm:p-6`}>
              <button
                onClick={closeModals}
                aria-label="Fermer"
                className="absolute right-3 top-3 z-50 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#359ADE] dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"
              >
                <FontAwesomeIcon icon={faTimes} className="h-4 w-4" />
              </button>

              <div className="min-w-0 max-w-full">
                {showAddPresenceModal && <AddPresenceModal />}
                {showUpdatePresenceModal && <UpdatePresenceModal onClose={() => setShowUpdatePresenceModal(false)} />}
              </div>
            </div>
          </div>
        )}

        <RHHero
          label="Administration des ressources humaines"
          title={tablesModal[0]?.presencesList?.pageTitle || "Présences au poste"}
          description="Suivi en temps réel des pointages et de la ponctualité des équipes."
          chips={[
            { label: "Gestion RH", icon: faUsers, tone: "blue" },
            { label: "Pointages", icon: faClock, tone: "orange" },
          ]}
          aside={
            <RHAsideStat
              label="Enregistrés"
              value={stats.total}
              caption="Présences"
              icon={faCalendarAlt}
              loading={isLoading}
            />
          }
        />

        <section className="space-y-4">
          <RHSectionTitle
            eyebrow="Vue d'ensemble"
            title="Statistiques des présences"
            subtitle="Suivi global des pointages, retards et absences."
            tone="orange"
          />

          <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <RHStatCard
              label="Total enregistrés"
              value={stats.total}
              icon={faUsers}
              tone="blue"
              loading={isLoading}
              caption="Présences au poste"
            />
            <RHStatCard
              label="À temps"
              value={stats.onTime}
              icon={faUserCheck}
              tone="emerald"
              loading={isLoading}
              caption="Arrivées ponctuelles"
            />
            <RHStatCard
              label="En retard"
              value={stats.late}
              icon={faClock}
              tone="amber"
              loading={isLoading}
              caption="Arrivées tardives"
            />
            <RHStatCard
              label="Absences / autre"
              value={stats.absent}
              icon={faUserXmark}
              tone="rose"
              loading={isLoading}
              caption="Autres statuts"
            />
          </div>
        </section>

        <section className="min-w-0 space-y-4">
          <RHSectionTitle
            eyebrow="Suivi des présences"
            title="Liste des pointages"
            subtitle="Détail des horaires, statuts et validations de départ."
            aside={
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                {presencesListCloned.length} résultat(s)
              </div>
            }
          />

          <div className={`${RH_CARD} min-w-0 p-3 sm:p-4`}>
            <div className="flex min-w-0 flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
              <div className="relative w-full min-w-0 xl:max-w-md">
                <input
                  type="text"
                  placeholder="Rechercher un collaborateur…"
                  onChange={(e) => onSearch(e.target.value)}
                  className={RH_SEARCH_BASE}
                />
                <FontAwesomeIcon
                  icon={faSearch}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-slate-400"
                />
              </div>

              <div className="flex w-full min-w-0 max-w-full flex-col gap-2 sm:flex-row sm:flex-wrap xl:w-auto xl:justify-end">
                <button
                  onClick={exportToCSV}
                  disabled={isLoading || presencesListCloned.length === 0}
                  className={`${RH_BTN_SECONDARY} w-full sm:w-auto`}
                  title="Exporter au format CSV"
                >
                  <FontAwesomeIcon icon={faFileDownload} className="text-[#d18c00] dark:text-[#FFAB02]" />
                  Exporter
                </button>

                {tablesModal.flatMap((e) =>
                  e.presencesList.links.map((item) => (
                    <button
                      key={item.title}
                      onClick={() => {
                        if (!hasAdminAccess()) return;

                        if (!item.href) {
                          if (item.modal === "addPresenceModal") {
                            setShowAddPresenceModal(true);
                          } else {
                            setShowUpdatePresenceModal(true);
                          }
                        }
                      }}
                      className={`${RH_BTN_PRIMARY} w-full sm:w-auto`}
                    >
                      <FontAwesomeIcon
                        icon={item.icon || faPlus}
                        className="shrink-0 text-sm"
                      />
                      <span className="min-w-0 break-words">{item.title}</span>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className={`${RH_CARD} overflow-hidden`}>
            <div className="box-border w-full min-w-0 border-b border-slate-200/80 px-4 py-4 dark:border-white/[0.07] sm:px-5">
              <h2 className="break-words text-sm font-extrabold text-slate-900 dark:text-white">
                Liste des pointages
              </h2>
              <p className="mt-1 break-words text-xs text-slate-400">
                Détail des horaires, statuts et validations de départ.
              </p>
            </div>

          {/* Le tableau défile dans cette zone uniquement */}
          <div className="block box-border w-full min-w-0 max-w-full overflow-x-auto overflow-y-hidden overscroll-x-contain">
            <table className="w-full min-w-[1100px] table-fixed text-left text-sm text-gray-600 dark:text-gray-300">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/80 dark:border-gray-800 dark:bg-gray-800/50">
                  {[
                    "Collaborateur",
                    "Horaires",
                    "Date",
                    "Entreprise",
                    "Statut",
                    "Motif du départ",
                    "Actions",
                  ].map((label) => (
                    <th
                      key={label}
                      scope="col"
                      className="break-words px-4 py-4 text-[10px] font-bold uppercase tracking-wider text-gray-400"
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {isLoading ? (
                  Array.from({ length: limit }).map((_, idx) => (
                    <tr key={idx} className="animate-pulse">
                      {Array.from({ length: 7 }).map((__, col) => (
                        <td key={col} className="px-4 py-5">
                          <div className="h-4 w-24 rounded bg-gray-200 dark:bg-gray-800" />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : paginatedData.length > 0 ? (
                  paginatedData.map((u) => {
                    const st = STATUS_STYLES[statusKey(u.status)];

                      const extra = u as typeof u & {
                        isConfirmedReason?:
                        | "PENDING"
                        | "ACCEPTED"
                        | "DENIED"
                        | null;
                        departureReason?: string | null;
                        reason?: string | null;
                        motif?: string | null;
                      };

                      const reasonStatus = extra.isConfirmedReason;

                      const reasonConfig =
                        reasonStatus === "ACCEPTED"
                          ? {
                            label: "Confirmé",
                            className:
                              "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
                            icon: faCheckCircle,
                          }
                          : reasonStatus === "DENIED"
                            ? {
                              label: "Rejeté",
                              className:
                                "border-rose-500/20 bg-rose-500/10 text-rose-700 dark:text-rose-400",
                              icon: faTimesCircle,
                            }
                            : reasonStatus === "PENDING"
                              ? {
                                label: "En attente",
                                className:
                                  "border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400",
                                icon: faHourglassHalf,
                              }
                              : {
                                label: "Non renseigné",
                                className:
                                  "border-slate-200 bg-slate-100 text-slate-500 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-400",
                                icon: faExclamationCircle,
                              };

                      const reasonText =
                        extra.departureReason || extra.reason || extra.motif;

                      // const punctualityPercent = Math.round(
                      //   [
                      //     u.arrivalTime,
                      //     u.breakStartTime,
                      //     u.resumeTime,
                      //     u.departureTime,
                      //   ].filter(
                      //     (value) =>
                      //       value &&
                      //       !["00:00", "00:00:00"].includes(String(value))
                      //   ).length / 4 * 100
                      // );

                      return (
                        <tr
                          key={`${u.UserId}-${u.createdAt}`}
                          className={RH_TABLE_ROW}
                        >
                          <td className="overflow-hidden px-4 py-4">
                            <div className="flex min-w-0 items-center gap-3">
                              <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-white/10 dark:bg-white/[0.04]">
                                <img
                                  src={
                                    u.User?.photo
                                      ? `${providers.ImageUrl}/${u.User.photo}`
                                      : "/images/clientProfile.png"
                                  }
                                  alt={u.User?.lastname || "Collaborateur"}
                                  className="h-full w-full object-cover"
                                />
                              </div>

                              <div className="min-w-0 flex-1">
                                <p className="max-w-full break-words text-xs font-bold text-slate-800 dark:text-white">
                                  {[u.User?.firstname, u.User?.lastname]
                                    .filter(Boolean)
                                    .join(" ") || "Collaborateur"}
                                </p>
                                <p className="mt-1 text-[10px] text-slate-400">
                                  Collaborateur
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="overflow-hidden px-4 py-4">
                            <div className="min-w-0 space-y-2">
                              <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                                <span className="shrink-0 text-[#359ADE]">
                                  <FontAwesomeIcon icon={faSignInAlt} className="w-3" />
                                </span>
                                <span className="text-[10px] text-slate-400">Arrivée</span>
                                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                                  {time(u.arrivalTime)}
                                </span>
                              </div>

                              <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                                <span className="shrink-0 text-[#d18c00] dark:text-[#FFAB02]">
                                  <FontAwesomeIcon icon={faCoffee} className="w-3" />
                                </span>
                                <span className="text-[10px] text-slate-400">Pause</span>
                                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                                  {time(u.breakStartTime)}
                                </span>
                              </div>

                              <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                                <span className="shrink-0 text-emerald-500">
                                  <FontAwesomeIcon icon={faRedoAlt} className="w-3" />
                                </span>
                                <span className="text-[10px] text-slate-400">Reprise</span>
                                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                                  {time(u.resumeTime)}
                                </span>
                              </div>

                              <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                                <span className="shrink-0 text-rose-500">
                                  <FontAwesomeIcon icon={faSignOutAlt} className="w-3" />
                                </span>
                                <span className="text-[10px] text-slate-400">Départ</span>
                                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                                  {time(u.departureTime)}
                                </span>
                              </div>
                            </div>
                          </td>

                          <td className="overflow-hidden px-4 py-4">
                            <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                              <FontAwesomeIcon
                                icon={faCalendarAlt}
                                className="shrink-0 text-[#359ADE]"
                              />
                              <span className="break-words">
                                {u.createdAt
                                  ? new Date(u.createdAt).toLocaleDateString(
                                    "fr-FR",
                                    {
                                      day: "2-digit",
                                      month: "short",
                                      year: "numeric",
                                    }
                                  )
                                  : "—"}
                              </span>
                            </div>
                          </td>

                          <td className="overflow-hidden px-4 py-4">
                            <div className="flex min-w-0 items-center gap-2">
                              {u.Enterprise?.logo && (
                                <img
                                  src={`${providers.ImageUrl}/${u.Enterprise.logo}`}
                                  alt={u.Enterprise.name || "Entreprise"}
                                  className="h-8 w-8 shrink-0 rounded-lg border border-slate-200 object-cover dark:border-white/10"
                                />
                              )}
                              <span className="min-w-0 break-words text-xs font-semibold text-slate-600 dark:text-slate-300">
                                {u.Enterprise?.name || "—"}
                              </span>
                            </div>
                          </td>

                          <td className="overflow-hidden px-4 py-4">
                            <span
                              className={`inline-flex max-w-full items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1.5 text-[10px] font-bold ${st.pill}`}
                            >
                              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${st.dot}`} />
                              {u.status || "Non défini"}
                            </span>
                          </td>

                          <td className="overflow-hidden px-4 py-4">
                            <div className="w-full min-w-0 space-y-2">
                              <span
                                className={`inline-flex max-w-full flex-wrap items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[10px] font-bold ${reasonConfig.className}`}
                              >
                                <FontAwesomeIcon icon={reasonConfig.icon} className="shrink-0" />
                                <span className="break-words">{reasonConfig.label}</span>
                              </span>
                              <p className="break-words text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                                {reasonText ||
                                  (reasonStatus
                                    ? "Validation du départ anticipé"
                                    : "Aucun motif de départ communiqué")}
                              </p>
                            </div>
                          </td>

                        {/* PONCTUALITÉ */}
                        {/* <td className="overflow-hidden px-4 py-4">
                          <div className="w-full min-w-0">
                            <div className="mb-1.5 flex min-w-0 items-center justify-between gap-2">
                              <span className="text-[10px] text-gray-400">
                                Pointages
                              </span>

                              <span
                                className={`shrink-0 text-xs font-extrabold ${punctualityPercent === 100
                                  ? "text-emerald-600"
                                  : punctualityPercent >= 50
                                    ? "text-amber-600"
                                    : "text-rose-500"
                                  }`}
                              >
                                {punctualityPercent}%
                              </span>
                            </div>

                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                              <div
                                className={`h-full rounded-full ${punctualityPercent === 100
                                  ? "bg-emerald-500"
                                  : punctualityPercent >= 50
                                    ? "bg-amber-500"
                                    : "bg-rose-500"
                                  }`}
                                style={{ width: `${punctualityPercent}%` }}
                              />
                            </div>
                          </div>
                        </td> */}

                          <td className="overflow-hidden px-4 py-4">
                            <div className="flex min-w-0 items-center justify-center gap-1">
                              <Link
                                href={`/dashboard/RH/user/presences/${u.UserId}`}
                                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#359ADE] transition-all hover:bg-[#359ADE]/10 dark:text-[#8ccfff]"
                                title="Voir l'historique"
                                aria-label="Voir l'historique"
                              >
                                <FontAwesomeIcon icon={faEye} />
                              </Link>

                              <button
                                onClick={() =>
                                  handleDelete(
                                    u.UserId,
                                    String(u.createdAt),
                                    u.id
                                  )
                                }
                                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-rose-500 transition-all hover:bg-rose-500/10"
                                title="Supprimer"
                                aria-label="Supprimer"
                              >
                                <FontAwesomeIcon icon={faTrashAlt} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <RHEmptyState
                      icon={faSearch}
                      title="Aucune présence trouvée"
                      description="Ajustez votre recherche ou enregistrez une nouvelle présence."
                      colSpan={8}
                    />
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex min-w-0 flex-col items-center justify-between gap-4 border-t border-slate-200/80 bg-[#f8fafc]/60 p-3 dark:border-white/[0.07] dark:bg-white/[0.02] sm:flex-row sm:p-4">
              <p className="max-w-full break-words text-center text-xs font-semibold text-slate-500 dark:text-slate-400 sm:text-left">
                Page{" "}
                <span className="font-semibold text-slate-900 dark:text-white">
                  {currentPage === 1
                    ? totalPages
                    : totalPages - currentPage + 1}
                </span>{" "}
                sur{" "}
                <span className="font-semibold text-slate-900 dark:text-white">
                  {totalPages}
                </span>
              </p>

              <div className="flex w-full min-w-0 flex-wrap items-center justify-center gap-2 sm:w-auto">
                <button
                  disabled={currentPage === totalPages || isLoading}
                  onClick={() =>
                    setCurrentPage((prev) => Math.max(prev + 1, 1))
                  }
                  className={`${RH_BTN_SECONDARY} flex-1 sm:flex-none`}
                >
                  <FontAwesomeIcon icon={faChevronLeft} className="shrink-0 text-xs" />
                  <span>Précédent</span>
                </button>

                <button
                  disabled={currentPage === 1 || isLoading}
                  onClick={() =>
                    setCurrentPage((prev) =>
                      Math.min(prev - 1, totalPages)
                    )
                  }
                  className={`${RH_BTN_SECONDARY} flex-1 sm:flex-none`}
                >
                  <span>Suivant</span>
                  <FontAwesomeIcon icon={faChevronRight} className="shrink-0 text-xs" />
                </button>
              </div>
            </div>
          </div>
        </section>

        <footer className="flex flex-col items-center justify-between gap-3 border-t border-slate-200/80 py-5 text-[10px] text-slate-400 sm:flex-row dark:border-white/[0.07]">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#359ADE]" />
            <span className="font-semibold tracking-wide">LRCSheet Management System</span>
          </div>
          <span>Gestion des présences</span>
        </footer>
      </div>
    </main>
  );
}
