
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
import UpdatePresenceModal from "./edit/page";
import { useToast } from "@/components/toast";

const REQUIRED_ADMIN_ROLES = [
  "SUPER_ADMIN_PLATFORM",
  "SUPER_ADMIN_ENTERPRISE",
];

const GOLD = "#FFAB02";
const BLUE = "#359ADE";

const CARD =
  "box-border w-full min-w-0 max-w-full rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900";

const GHOST_BTN =
  "inline-flex h-10 min-w-0 max-w-full items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-3 text-xs font-bold text-gray-600 transition hover:border-[#359ADE]/40 hover:text-[#359ADE] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#359ADE] disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 sm:px-4";

const STATUS_STYLES = {
  onTime: {
    pill: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    dot: "bg-emerald-500",
  },
  late: {
    pill: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
    dot: "bg-amber-500",
  },
  other: {
    pill: "bg-rose-500/10 text-rose-700 dark:text-rose-400",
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

  const kpis = [
    {
      label: "Total enregistrés",
      value: stats.total,
      icon: faUsers,
      tone: "text-[#E99A00] bg-[#FFAB02]/10 ring-[#FFAB02]/30",
      valueTone: "text-gray-900 dark:text-white",
    },
    {
      label: "À temps",
      value: stats.onTime,
      icon: faUserCheck,
      tone: "text-emerald-600 bg-emerald-500/10 ring-emerald-500/25 dark:text-emerald-400",
      valueTone: "text-emerald-700 dark:text-emerald-400",
    },
    {
      label: "En retard",
      value: stats.late,
      icon: faClock,
      tone: "text-amber-600 bg-amber-500/10 ring-amber-500/25 dark:text-amber-400",
      valueTone: "text-amber-700 dark:text-amber-400",
    },
    {
      label: "Absences / autre",
      value: stats.absent,
      icon: faUserXmark,
      tone: "text-rose-600 bg-rose-500/10 ring-rose-500/25 dark:text-rose-400",
      valueTone: "text-rose-700 dark:text-rose-400",
    },
  ];

  const hasAdminAccess = useCallback(() => {
    if (!REQUIRED_ADMIN_ROLES.includes(adminRole ?? "")) {
      Swal.fire({
        icon: "warning",
        title: "Accès restreint",
        text: "Vous n'avez pas les droits nécessaires pour effectuer cette action.",
        customClass: {
          confirmButton:
            "bg-[#359ADE] hover:bg-[#2588C8] text-white font-medium rounded-full px-6 py-2.5 shadow-sm transition-colors",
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
          "dark:bg-[#111827] dark:text-white rounded-3xl border dark:border-white/10",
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
        } catch (err) {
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
    <div className="box-border min-h-screen w-full min-w-0 max-w-full overflow-x-hidden bg-[#F5F7FA] px-3 py-5 text-[#374151] transition-colors dark:bg-gray-950 sm:px-6 sm:py-7 lg:px-8">
      <main className="mx-auto box-border w-full min-w-0 max-w-[1600px] space-y-6 overflow-x-hidden">

        {/* MODALES */}
        {(showAddPresenceModal || showUpdatePresenceModal) && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overflow-x-hidden bg-gray-950/60 p-3 backdrop-blur-sm sm:p-5">
            <div className="relative box-border max-h-[calc(100dvh-1.5rem)] w-full min-w-0 max-w-2xl overflow-x-hidden overflow-y-auto rounded-3xl border border-white/10 bg-white p-4 shadow-2xl dark:bg-[#111827] sm:max-h-[calc(100dvh-2.5rem)] sm:p-6">
              <button
                onClick={closeModals}
                aria-label="Fermer"
                className="absolute right-3 top-3 z-50 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFAB02] dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"
              >
                <FontAwesomeIcon icon={faTimes} className="h-4 w-4" />
              </button>

              <div className="min-w-0 max-w-full">
                {showAddPresenceModal && <AddPresenceModal />}
                {showUpdatePresenceModal && <UpdatePresenceModal />}
              </div>
            </div>
          </div>
        )}

        {/* HERO */}
        <section className="relative box-border w-full min-w-0 max-w-full overflow-hidden rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-7">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-[#FFAB02]/10 blur-3xl"
          />

          <div className="relative flex w-full min-w-0 flex-col items-start gap-4 sm:flex-row sm:items-center">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#FFAB02]/15 text-[#E99A00]">
              <FontAwesomeIcon icon={faUsers} className="text-xl" />
            </div>

            <div className="w-full min-w-0">
              <h1 className="break-words text-xl font-extrabold tracking-tight text-gray-900 dark:text-white sm:text-3xl">
                {tablesModal[0]?.presencesList?.pageTitle ||
                  "Présences au poste"}
              </h1>

              <p className="mt-2 max-w-full break-words text-sm leading-relaxed text-gray-500 dark:text-gray-400">
                Suivi en temps réel des pointages et de la ponctualité des équipes.
              </p>
            </div>
          </div>
        </section>

        {/* KPI */}
        <div className="grid w-full min-w-0 max-w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {isLoading
            ? Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className={`${CARD} flex min-w-0 animate-pulse items-center justify-between gap-3 p-4 sm:p-5`}
                >
                  <div className="min-w-0 flex-1 space-y-3">
                    <div className="h-3 w-24 max-w-full rounded bg-slate-200 dark:bg-white/10" />
                    <div className="h-8 w-14 rounded bg-slate-200 dark:bg-white/10" />
                  </div>
                  <div className="h-12 w-12 shrink-0 rounded-full bg-slate-100 dark:bg-white/10" />
                </div>
              ))
            : kpis.map((kpi) => (
                <div
                  key={kpi.label}
                  className={`${CARD} flex items-center justify-between gap-3 p-4 sm:p-5`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-xs font-semibold text-gray-500 dark:text-gray-400">
                      {kpi.label}
                    </p>

                    <p
                      className={`mt-1.5 text-3xl font-extrabold tracking-tight ${kpi.valueTone}`}
                    >
                      {kpi.value}
                    </p>
                  </div>

                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ${kpi.tone}`}
                  >
                    <FontAwesomeIcon icon={kpi.icon} />
                  </div>
                </div>
              ))}
        </div>

        {/* TOOLBAR */}
        <div className={`${CARD} flex flex-col gap-4 overflow-hidden p-3 sm:p-4 lg:flex-row lg:items-center lg:justify-between`}>
          <div className="relative w-full min-w-0 lg:max-w-md">
            <input
              type="text"
              placeholder="Rechercher un collaborateur…"
              onChange={(e) => onSearch(e.target.value)}
              className="box-border h-11 w-full min-w-0 max-w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 pl-11 pr-4 text-xs text-gray-700 outline-none transition-all placeholder:text-gray-400 focus:border-[#359ADE] focus:bg-white focus:ring-4 focus:ring-[#359ADE]/10 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:placeholder:text-gray-500 dark:focus:bg-gray-800"
            />

            <FontAwesomeIcon
              icon={faSearch}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-gray-400"
            />
          </div>

          <div className="flex w-full min-w-0 max-w-full flex-col gap-2 sm:flex-row sm:flex-wrap lg:w-auto lg:justify-end">
            <button
              onClick={exportToCSV}
              disabled={isLoading || presencesListCloned.length === 0}
              className={`${GHOST_BTN} w-full sm:w-auto`}
              title="Exporter au format CSV"
            >
              <FontAwesomeIcon icon={faFileDownload} className="text-[#E99A00]" />
              Exporter
            </button>

            {tablesModal.flatMap((e) =>
              e.presencesList.links.map((item) => (
                <button
                  key={item.title}
                  onClick={() => {
                    if (!hasAdminAccess()) return;

                    if (!item.href) {
                      item.modal === "addPresenceModal"
                        ? setShowAddPresenceModal(true)
                        : setShowUpdatePresenceModal(true);
                    }
                  }}
                  className="inline-flex h-10 w-full min-w-0 max-w-full items-center justify-center gap-2 rounded-xl bg-[#359ADE] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#2588C8] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFAB02] focus-visible:ring-offset-2 dark:bg-[#359ADE] dark:text-white dark:hover:bg-[#2588C8] sm:w-auto"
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

        {/* TABLEAU */}
        <section className={`${CARD} overflow-hidden`}>
          <div className="box-border w-full min-w-0 border-b border-gray-100 px-4 py-4 dark:border-gray-800 sm:px-5">
            <h2 className="break-words text-sm font-extrabold text-gray-900 dark:text-white">
              Liste des pointages
            </h2>

            <p className="mt-1 break-words text-xs text-gray-400">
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
                    "Ponctualité",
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
                      {Array.from({ length: 8 }).map((__, col) => (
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
                              "border-emerald-200 bg-emerald-50 text-emerald-700",
                            icon: faCheckCircle,
                          }
                        : reasonStatus === "DENIED"
                          ? {
                              label: "Rejeté",
                              className:
                                "border-red-200 bg-red-50 text-red-700",
                              icon: faTimesCircle,
                            }
                          : reasonStatus === "PENDING"
                            ? {
                                label: "En attente",
                                className:
                                  "border-amber-200 bg-amber-50 text-amber-700",
                                icon: faHourglassHalf,
                              }
                            : {
                                label: "Non renseigné",
                                className:
                                  "border-gray-200 bg-gray-100 text-gray-500",
                                icon: faExclamationCircle,
                              };

                    const reasonText =
                      extra.departureReason || extra.reason || extra.motif;

                    const punctualityPercent = Math.round(
                      [
                        u.arrivalTime,
                        u.breakStartTime,
                        u.resumeTime,
                        u.departureTime,
                      ].filter(
                        (value) =>
                          value &&
                          !["00:00", "00:00:00"].includes(String(value))
                      ).length / 4 * 100
                    );

                    return (
                      <tr
                        key={`${u.UserId}-${u.createdAt}`}
                        className="group transition-colors hover:bg-gray-50/80 dark:hover:bg-gray-800/40"
                      >
                        {/* COLLABORATEUR */}
                        <td className="overflow-hidden px-4 py-4">
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-gray-100 bg-gray-100 dark:border-gray-700 dark:bg-gray-800">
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
                              <p className="max-w-full break-words text-xs font-bold text-gray-800 dark:text-white">
                                {[u.User?.firstname, u.User?.lastname]
                                  .filter(Boolean)
                                  .join(" ") || "Collaborateur"}
                              </p>

                              <p className="mt-1 text-[10px] text-gray-400">
                                Collaborateur
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* HORAIRES */}
                        <td className="overflow-hidden px-4 py-4">
                          <div className="min-w-0 space-y-2">
                            <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                              <span className="shrink-0 text-[#359ADE]">
                                <FontAwesomeIcon
                                  icon={faSignInAlt}
                                  className="w-3"
                                />
                              </span>
                              <span className="text-[10px] text-gray-400">
                                Arrivée
                              </span>
                              <span className="text-xs font-bold text-gray-700 dark:text-gray-200">
                                {time(u.arrivalTime)}
                              </span>
                            </div>

                            <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                              <span className="shrink-0 text-amber-500">
                                <FontAwesomeIcon
                                  icon={faCoffee}
                                  className="w-3"
                                />
                              </span>
                              <span className="text-[10px] text-gray-400">
                                Pause
                              </span>
                              <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                                {time(u.breakStartTime)}
                              </span>
                            </div>

                            <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                              <span className="shrink-0 text-emerald-500">
                                <FontAwesomeIcon
                                  icon={faRedoAlt}
                                  className="w-3"
                                />
                              </span>
                              <span className="text-[10px] text-gray-400">
                                Reprise
                              </span>
                              <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                                {time(u.resumeTime)}
                              </span>
                            </div>

                            <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                              <span className="shrink-0 text-rose-500">
                                <FontAwesomeIcon
                                  icon={faSignOutAlt}
                                  className="w-3"
                                />
                              </span>
                              <span className="text-[10px] text-gray-400">
                                Départ
                              </span>
                              <span className="text-xs font-bold text-gray-700 dark:text-gray-200">
                                {time(u.departureTime)}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* DATE */}
                        <td className="overflow-hidden px-4 py-4">
                          <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs font-medium text-gray-600 dark:text-gray-300">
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

                        {/* ENTREPRISE */}
                        <td className="overflow-hidden px-4 py-4">
                          <div className="flex min-w-0 items-center gap-2">
                            {u.Enterprise?.logo && (
                              <img
                                src={`${providers.ImageUrl}/${u.Enterprise.logo}`}
                                alt={u.Enterprise.name || "Entreprise"}
                                className="h-8 w-8 shrink-0 rounded-lg border border-gray-100 object-cover dark:border-gray-700"
                              />
                            )}

                            <span className="min-w-0 break-words text-xs font-semibold text-gray-600 dark:text-gray-300">
                              {u.Enterprise?.name || "—"}
                            </span>
                          </div>
                        </td>

                        {/* STATUT */}
                        <td className="overflow-hidden px-4 py-4">
                          <span
                            className={`inline-flex max-w-full items-center gap-1.5 whitespace-nowrap rounded-full border border-transparent px-2.5 py-1.5 text-[10px] font-bold ${st.pill}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 shrink-0 rounded-full ${st.dot}`}
                            />
                            {u.status || "Non défini"}
                          </span>
                        </td>

                        {/* MOTIF DU DÉPART */}
                        <td className="overflow-hidden px-4 py-4">
                          <div className="w-full min-w-0 space-y-2">
                            <span
                              className={`inline-flex max-w-full flex-wrap items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[10px] font-bold ${reasonConfig.className}`}
                            >
                              <FontAwesomeIcon
                                icon={reasonConfig.icon}
                                className="shrink-0"
                              />
                              <span className="break-words">
                                {reasonConfig.label}
                              </span>
                            </span>

                            <p className="break-words text-[11px] leading-relaxed text-gray-500 dark:text-gray-400">
                              {reasonText ||
                                (reasonStatus
                                  ? "Validation du départ anticipé"
                                  : "Aucun motif de départ communiqué")}
                            </p>
                          </div>
                        </td>

                        {/* PONCTUALITÉ */}
                        <td className="overflow-hidden px-4 py-4">
                          <div className="w-full min-w-0">
                            <div className="mb-1.5 flex min-w-0 items-center justify-between gap-2">
                              <span className="text-[10px] text-gray-400">
                                Pointages
                              </span>

                              <span
                                className={`shrink-0 text-xs font-extrabold ${
                                  punctualityPercent === 100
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
                                className={`h-full rounded-full ${
                                  punctualityPercent === 100
                                    ? "bg-emerald-500"
                                    : punctualityPercent >= 50
                                      ? "bg-amber-500"
                                      : "bg-rose-500"
                                }`}
                                style={{ width: `${punctualityPercent}%` }}
                              />
                            </div>
                          </div>
                        </td>

                        {/* ACTIONS */}
                        <td className="overflow-hidden px-4 py-4">
                          <div className="flex min-w-0 items-center justify-end gap-1">
                            <Link
                              href={`/dashboard/RH/user/presences/${u.UserId}`}
                              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gray-200 text-gray-400 transition hover:border-[#359ADE]/30 hover:bg-[#359ADE]/10 hover:text-[#359ADE] dark:border-gray-700"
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
                              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gray-200 text-gray-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-gray-700"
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
                  <tr>
                    <td colSpan={8} className="py-16 text-center">
                      <div className="mx-auto flex max-w-xs flex-col items-center px-4">
                        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#359ADE]/10 text-[#359ADE]">
                          <FontAwesomeIcon
                            icon={faSearch}
                            className="text-lg"
                          />
                        </div>

                        <h3 className="break-words text-lg font-semibold text-gray-900 dark:text-white">
                          Aucune présence trouvée
                        </h3>

                        <p className="mt-1 break-words text-sm text-gray-400">
                          Ajustez votre recherche ou enregistrez une nouvelle présence.
                        </p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* PAGINATION */}
          <div className="flex min-w-0 flex-col items-center justify-between gap-4 border-t border-gray-100 bg-gray-50/60 p-3 dark:border-gray-800 dark:bg-gray-800/30 sm:flex-row sm:p-4">
            <p className="max-w-full break-words text-center text-xs font-semibold text-gray-500 dark:text-gray-400 sm:text-left">
              Page{" "}
              <span className="font-semibold text-gray-900 dark:text-white">
                {currentPage === 1
                  ? totalPages
                  : totalPages - currentPage + 1}
              </span>{" "}
              sur{" "}
              <span className="font-semibold text-gray-900 dark:text-white">
                {totalPages}
              </span>
            </p>

            <div className="flex w-full min-w-0 flex-wrap items-center justify-center gap-2 sm:w-auto">
              <button
                disabled={currentPage === totalPages || isLoading}
                onClick={() =>
                  setCurrentPage((prev) => Math.max(prev + 1, 1))
                }
                className={`${GHOST_BTN} flex-1 sm:flex-none`}
              >
                <FontAwesomeIcon
                  icon={faChevronLeft}
                  className="shrink-0 text-xs"
                />
                <span>Précédent</span>
              </button>

              <button
                disabled={currentPage === 1 || isLoading}
                onClick={() =>
                  setCurrentPage((prev) =>
                    Math.min(prev - 1, totalPages)
                  )
                }
                className={`${GHOST_BTN} flex-1 sm:flex-none`}
              >
                <span>Suivant</span>
                <FontAwesomeIcon
                  icon={faChevronRight}
                  className="shrink-0 text-xs"
                />
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
