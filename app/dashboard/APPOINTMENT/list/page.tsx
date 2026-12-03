"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faSearch,
  faTrashAlt,
  faEye,
  faPlus,
  faCalendarCheck,
  faClock,
  faCalendarAlt,
  faFileDownload,
  faUser,
  faCheck,
  faTimes,
  faCalendarXmark,
  faUserGroup,
} from "@fortawesome/free-solid-svg-icons";
import type { IconDefinition } from "@fortawesome/free-solid-svg-icons";
import Swal from "sweetalert2";

import { providers } from "@/index";
import { useToast } from "@/components/toast";
import { AppointmentListDto, AppointmentsResponseDto } from "@/types/global";
import { cn } from "@/lib/utils";
import {
  RHHero,
  RHAsideStat,
  RHSectionTitle,
  RHStatCard,
  RHPill,
  RHEmptyState,
  RHPagination,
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
  RH_BTN_GHOST,
} from "@/app/dashboard/APPOINTMENT/_ui";

export type AppointmentData = {
  id?: number;
  fullName: string;
  email?: string | null;
  phone: string;
  UserId: number;
  date: string;
  time?: string | null;
  status: string;
  reason: string;
  User: {
    id: number;
    lastname: string;
    firstname: string;
  };
};

const REQUIRED_ADMIN_ROLES = ["Super_Admin_Platform", "Super_Admin_Enterprise", "Admin_Enterprise"];
const PAGE_SIZE = 8;

/* ------------------------------------------------------------------ */
/* Statuts                                                             */
/* ------------------------------------------------------------------ */

type StatusKind = "accepted" | "pending" | "rejected" | "unknown";
type StatusFilter = "ALL" | "PENDING" | "ACCEPTED" | "REJECTED";

function statusKind(status?: string | null): StatusKind {
  const s = (status ?? "").toUpperCase();
  if (["ACCEPTED", "CONFIRMED", "CONFIRME"].includes(s)) return "accepted";
  if (["PENDING", "EN ATTENTE"].includes(s)) return "pending";
  if (["REJECTED", "CANCELLED", "ANNULE"].includes(s)) return "rejected";
  return "unknown";
}

const STATUS_STYLES: Record<StatusKind, { label: string; badge: string; dot: string }> = {
  accepted: {
    label: "Accepté",
    badge:
      "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-400/10 dark:text-emerald-400 dark:ring-emerald-400/20",
    dot: "bg-emerald-500",
  },
  pending: {
    label: "En attente",
    badge:
      "bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-400/10 dark:text-amber-400 dark:ring-amber-400/20",
    dot: "bg-amber-500",
  },
  rejected: {
    label: "Refusé",
    badge:
      "bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-400/10 dark:text-rose-400 dark:ring-rose-400/20",
    dot: "bg-rose-500",
  },
  unknown: {
    label: "—",
    badge:
      "bg-slate-100 text-slate-600 ring-slate-500/20 dark:bg-slate-700/40 dark:text-slate-300 dark:ring-slate-500/30",
    dot: "bg-slate-400",
  },
};

const STATUS_TONES: Record<StatusKind, "emerald" | "amber" | "rose" | "slate"> = {
  accepted: "emerald",
  pending: "amber",
  rejected: "rose",
  unknown: "slate",
};

function StatusBadge({ status }: { status: string }) {
  const kind = statusKind(status);
  const style = STATUS_STYLES[kind];
  return (
    <RHPill tone={STATUS_TONES[kind]} dot>
      {kind === "unknown" ? status || style.label : style.label}
    </RHPill>
  );
}

/* ------------------------------------------------------------------ */
/* Helpers d'affichage                                                 */
/* ------------------------------------------------------------------ */

function formatDate(value?: string | null) {
  if (!value) return "—";
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
  const date = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
}

function formatTime(value?: string | null) {
  if (!value) return null;
  const part = value.includes("T") ? value.split("T")[1] : value;
  const m = part.match(/^(\d{2}):(\d{2})/);
  return m ? `${m[1]}:${m[2]}` : null;
}

function initials(name?: string | null) {
  return (name ?? "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

const csvCell = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;

const swalPopup = "dark:bg-slate-800 dark:text-white rounded-2xl border dark:border-slate-700";

/* ------------------------------------------------------------------ */
/* Composants                                                          */
/* ------------------------------------------------------------------ */

const ACTION_TONES: Record<string, string> = {
  blue: "text-[#359ADE] dark:text-[#8ccfff]",
  emerald: "text-emerald-600 dark:text-emerald-400",
  amber: "text-amber-600 dark:text-amber-400",
  rose: "text-rose-600 dark:text-rose-400",
  slate: "text-slate-500 dark:text-slate-400",
};

function ActionButton({
  label,
  onClick,
  disabled,
  icon,
  tone = "slate",
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  icon: IconDefinition;
  tone?: keyof typeof ACTION_TONES;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        RH_BTN_GHOST,
        ACTION_TONES[tone],
        "hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30 dark:hover:bg-white/10"
      )}
    >
      <FontAwesomeIcon icon={icon} className="text-sm" />
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function AppointmentsList() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const toast = useToast();

  const [search, setSearch] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<StatusFilter>("ALL");
  const [appointmentsList, setAppointmentsList] = useState<AppointmentListDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  const userRole = (session?.user as any)?.adminRole ?? "";
  const hasAdminAccess = REQUIRED_ADMIN_ROLES.includes(userRole);

  /* ---------- Chargement ---------- */
  useEffect(() => {
    async function fetchAppointments() {
      if (status !== "authenticated" || !session?.user) return;

      try {
        setLoading(true);
        const res = await providers.API.getAll<AppointmentsResponseDto>(providers.APIUrl, "appointments", null);
        setAppointmentsList(res.data);
      } catch (error) {
        toast.error("Erreur", "Erreur lors de la récupération des rendez-vous");
        console.error("Erreur fetchAppointments:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchAppointments();
  }, [session, status]);

  /* ---------- Indicateurs ---------- */
  const stats = useMemo(() => {
    const counts = { total: appointmentsList.length, accepted: 0, pending: 0, rejected: 0 };
    appointmentsList.forEach((a) => {
      const k = statusKind(a.status);
      if (k !== "unknown") counts[k] += 1;
    });
    return counts;
  }, [appointmentsList]);

  /* ---------- Filtrage ---------- */
  const filteredAppointments = useMemo(() => {
    const query = search.trim().toLowerCase();
    return appointmentsList.filter((item) => {
      const matchesSearch =
        !query ||
        item.fullName?.toLowerCase().includes(query) ||
        item.email?.toLowerCase().includes(query) ||
        item.phone?.toLowerCase().includes(query) ||
        item.reason?.toLowerCase().includes(query) ||
        `${item.User?.firstname} ${item.User?.lastname}`.toLowerCase().includes(query);

      const kind = statusKind(item.status);
      const matchesStatus =
        selectedStatus === "ALL" ||
        (selectedStatus === "PENDING" && kind === "pending") ||
        (selectedStatus === "ACCEPTED" && kind === "accepted") ||
        (selectedStatus === "REJECTED" && kind === "rejected");

      return matchesSearch && matchesStatus;
    });
  }, [appointmentsList, search, selectedStatus]);

  /* ---------- Pagination ---------- */
  const maxPage = Math.max(1, Math.ceil(filteredAppointments.length / PAGE_SIZE));
  const currentData = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredAppointments.slice(start, start + PAGE_SIZE);
  }, [filteredAppointments, page]);

  // Si la dernière page se vide (suppression), on revient en arrière
  useEffect(() => {
    if (page > maxPage) setPage(maxPage);
  }, [page, maxPage]);

  const rangeStart = filteredAppointments.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(page * PAGE_SIZE, filteredAppointments.length);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleStatusFilterChange = (value: StatusFilter) => {
    setSelectedStatus(value);
    setPage(1);
  };

  const resetFilters = () => {
    setSearch("");
    setSelectedStatus("ALL");
    setPage(1);
  };

  const filtersActive = search.trim() !== "" || selectedStatus !== "ALL";

  /* ---------- Droits ---------- */
  const checkAccessAndExecute = (action: () => void) => {
    if (!hasAdminAccess) {
      Swal.fire({
        icon: "warning",
        title: "Accès restreint",
        text: "Vous n'avez pas les droits nécessaires pour effectuer cette action.",
        customClass: {
          popup: swalPopup,
          confirmButton:
            "bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg px-5 py-2.5 shadow-sm transition-colors",
        },
      });
      return;
    }
    action();
  };

  /* ---------- Export CSV ---------- */
  const exportToCSV = useCallback(() => {
    const headers = ["Nom complet", "Email", "Téléphone", "Date", "Heure", "Motif", "Statut", "Collaborateur assigné"];
    const rows = filteredAppointments.map((apt) => [
      apt.fullName,
      apt.email,
      apt.phone,
      apt.date,
      formatTime(apt.time) ?? "",
      apt.reason,
      STATUS_STYLES[statusKind(apt.status)].label === "—" ? apt.status : STATUS_STYLES[statusKind(apt.status)].label,
      apt.User ? `${apt.User.firstname} ${apt.User.lastname}` : "N/A",
    ]);

    const csv =
      "\uFEFF" + [headers, ...rows].map((r) => r.map(csvCell).join(";")).join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `rendez_vous_export_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [filteredAppointments]);

  /* ---------- Changement de statut ---------- */
  const handleUpdateStatus = (id?: number, newStatus?: "ACCEPTED" | "REJECTED") => {
    if (!id || !newStatus) return;

    const actionText = newStatus === "ACCEPTED" ? "accepter" : "rejeter";

    checkAccessAndExecute(() => {
      Swal.fire({
        icon: "question",
        title: "Changement de statut",
        text: `Voulez-vous vraiment ${actionText} ce rendez-vous ?`,
        showCancelButton: true,
        cancelButtonText: "Annuler",
        confirmButtonText: "Oui, confirmer",
        confirmButtonColor: newStatus === "ACCEPTED" ? "#10b981" : "#ef4444",
        cancelButtonColor: "#64748b",
        customClass: { popup: swalPopup },
      }).then(async (confirmed) => {
        if (!confirmed.isConfirmed) return;
        try {
          const response = await providers.API.update(
            providers.APIUrl,
            "appointments",
            null,
            { status: newStatus },
            id
          );

          if (response) {
            toast.success("Bravo", "Opération réussie");
            setAppointmentsList((prev) =>
              prev.map((item) => (item.id === id ? { ...item, status: newStatus } : item))
            );
          }
        } catch (err) {
          toast.error(
            "Erreur",
            err instanceof Error ? err.message : "Erreur lors de la mise à jour du statut"
          );
        }
      });
    });
  };

  /* ---------- Suppression ---------- */
  const handleDeleteAppointment = (id?: number) => {
    if (!id) return;
    checkAccessAndExecute(() => {
      Swal.fire({
        icon: "warning",
        title: "Confirmer la suppression",
        text: "Êtes-vous sûr de vouloir supprimer ce rendez-vous ?",
        showCancelButton: true,
        cancelButtonText: "Annuler",
        confirmButtonText: "Oui, supprimer",
        confirmButtonColor: "#ef4444",
        cancelButtonColor: "#64748b",
        customClass: { popup: swalPopup },
      }).then(async (confirmed) => {
        if (!confirmed.isConfirmed) return;
        try {
          await providers.API.delete(providers.APIUrl, "appointments", id, {});
          toast.success("Succès", "Rendez-vous supprimé avec succès");
          setAppointmentsList((prev) => prev.filter((a) => a.id !== id));
        } catch (err) {
          toast.error("Erreur", err instanceof Error ? err.message : "Erreur réseau");
        }
      });
    });
  };

  /* ---------- Onglets de filtre ---------- */
  const tabs: { value: StatusFilter; label: string; count: number }[] = [
    { value: "ALL", label: "Tous", count: stats.total },
    { value: "PENDING", label: "En attente", count: stats.pending },
    { value: "ACCEPTED", label: "Acceptés", count: stats.accepted },
    { value: "REJECTED", label: "Refusés", count: stats.rejected },
  ];

  return (
    <main className={RH_PAGE}>
      <div
        aria-hidden
        className="pointer-events-none absolute -right-32 -top-40 h-[420px] w-[420px] rounded-full bg-[#359ADE]/[0.06] blur-[110px]"
      />
      <div className={RH_CONTAINER}>
        <RHHero
          label="Gestion des rendez-vous"
          title="Rendez-vous"
          description="Planification, suivi et consultation des demandes de rendez-vous."
          icon={faCalendarAlt}
          chips={[
            { label: "Accueil", icon: faCalendarAlt },
            { label: "Demandes", icon: faUserGroup, tone: "orange" },
          ]}
          aside={
            <RHAsideStat
              label="Rendez-vous"
              value={stats.total}
              caption="Demandes"
              icon={faCalendarAlt}
              loading={loading}
            />
          }
        />

        <section className="space-y-4">
          <RHSectionTitle
            eyebrow="Vue d'ensemble"
            title="Statistiques des rendez-vous"
            subtitle="Suivi des demandes et de leur état de traitement."
          />
          <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-3">
            <RHStatCard
              label="Total rendez-vous"
              value={stats.total}
              icon={faCalendarAlt}
              tone="blue"
              loading={loading}
              caption="Toutes demandes"
            />
            <RHStatCard
              label="Acceptés / confirmés"
              value={stats.accepted}
              icon={faCalendarCheck}
              tone="emerald"
              loading={loading}
            />
            <RHStatCard
              label="En attente"
              value={stats.pending}
              icon={faClock}
              tone="amber"
              loading={loading}
            />
          </div>
        </section>

        <section className="min-w-0 space-y-4">
          <RHSectionTitle
            eyebrow="Répertoire"
            title="Liste des rendez-vous"
            subtitle="Consultez, acceptez ou rejetez les demandes de rendez-vous."
            aside={
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                {filteredAppointments.length} résultat(s)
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
                  type="search"
                  placeholder="Rechercher par nom, motif, collaborateur..."
                  value={search}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  className={RH_SEARCH_BASE}
                />
              </div>

              <div className="flex min-w-0 flex-col gap-2 sm:flex-row lg:shrink-0">
                <button
                  type="button"
                  onClick={exportToCSV}
                  disabled={filteredAppointments.length === 0}
                  className={RH_BTN_SECONDARY}
                  title="Exporter au format CSV"
                >
                  <FontAwesomeIcon icon={faFileDownload} />
                  <span>Exporter CSV</span>
                </button>

                <Link href="/dashboard/APPOINTMENT/new" className={RH_BTN_PRIMARY}>
                  <FontAwesomeIcon icon={faPlus} />
                  <span>Nouveau RDV</span>
                </Link>
              </div>
            </div>
          </div>
        </section>

        <div className={`${RH_CARD} min-w-0 overflow-hidden`}>
          <div
            role="tablist"
            aria-label="Filtrer par statut"
            className="flex flex-wrap gap-2 border-b border-slate-200/80 p-3 sm:p-4 dark:border-white/[0.07]"
          >
            {tabs.map((tab) => {
              const active = selectedStatus === tab.value;

              return (
                <button
                  key={tab.value}
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleStatusFilterChange(tab.value)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all",
                    active
                      ? "border-[#359ADE] bg-[#359ADE] text-white shadow-md shadow-[#359ADE]/20"
                      : "border-slate-200 bg-white text-slate-600 hover:border-[#359ADE]/40 hover:bg-[#359ADE]/5 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-300"
                  )}
                >
                  {tab.label}
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px] tabular-nums",
                      active
                        ? "bg-white/20 text-white"
                        : "bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-400"
                    )}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="w-full min-w-0 max-w-full overflow-x-auto">
            <table className={RH_TABLE}>
              <thead className={RH_TABLE_HEAD}>
                <tr>
                  <th className={`${RH_TH} px-5`}>Client</th>
                  <th className={`${RH_TH} px-5`}>Contact</th>
                  <th className={`${RH_TH} px-5`}>Collaborateur</th>
                  <th className={`${RH_TH} px-5`}>Date &amp; heure</th>
                  <th className={`${RH_TH} px-5`}>Motif</th>
                  <th className={`${RH_TH} px-5`}>Statut</th>
                  <th className={`${RH_TH} px-5 text-right`}>Actions</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  Array.from({ length: PAGE_SIZE }).map((_, index) => (
                    <tr key={index} className="animate-pulse">
                      <td className={RH_TD}>
                        <div className="flex items-center gap-2">
                          <div className={`h-9 w-9 rounded-full ${RH_SKELETON}`} />
                          <div className={`h-4 w-28 ${RH_SKELETON}`} />
                        </div>
                      </td>
                      <td className={RH_TD}>
                        <div className={`h-4 w-32 ${RH_SKELETON}`} />
                      </td>
                      <td className={RH_TD}>
                        <div className={`h-4 w-28 ${RH_SKELETON}`} />
                      </td>
                      <td className={RH_TD}>
                        <div className={`h-4 w-24 ${RH_SKELETON}`} />
                      </td>
                      <td className={RH_TD}>
                        <div className={`h-4 w-40 ${RH_SKELETON}`} />
                      </td>
                      <td className={RH_TD}>
                        <div className={`h-6 w-24 rounded-full ${RH_SKELETON}`} />
                      </td>
                      <td className={RH_TD}>
                        <div className="flex items-center justify-end gap-2">
                          {Array.from({ length: 4 }).map((__, i) => (
                            <div key={i} className={`h-8 w-8 rounded-lg ${RH_SKELETON}`} />
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : currentData.length > 0 ? (
                  currentData.map((item, idx) => {
                    const kind = statusKind(item.status);
                    const time = formatTime(item.time);

                    return (
                      <tr key={item.id ?? idx} className={RH_TABLE_ROW}>
                        <td className={`${RH_TD} whitespace-nowrap`}>
                          <div className="flex min-w-0 items-center gap-2">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#359ADE]/10 text-xs font-bold text-[#359ADE] dark:text-[#8ccfff]">
                              {initials(item.fullName) || (
                                <FontAwesomeIcon icon={faUser} className="h-3 w-3" />
                              )}
                            </span>
                            <span className="min-w-0 truncate font-semibold text-slate-900 dark:text-slate-100">
                              {item.fullName}
                            </span>
                          </div>
                        </td>

                        <td className={RH_TD}>
                          <div className="flex min-w-0 flex-col gap-0.5">
                            <span className="font-medium text-slate-800 dark:text-slate-200">
                              {item.phone}
                            </span>
                            <span className="truncate text-xs text-slate-400">
                              {item.email || "—"}
                            </span>
                          </div>
                        </td>

                        <td className={`${RH_TD} whitespace-nowrap text-slate-600 dark:text-slate-400`}>
                          {item.User ? (
                            `${item.User.firstname} ${item.User.lastname}`
                          ) : (
                            <span className="text-slate-400">Non assigné</span>
                          )}
                        </td>

                        <td className={`${RH_TD} whitespace-nowrap`}>
                          <div className="flex min-w-0 flex-col">
                            <span className="font-medium text-slate-800 dark:text-slate-200">
                              {formatDate(item.date)}
                            </span>
                            <span className="text-xs tabular-nums text-slate-400">
                              {time ?? "Heure non définie"}
                            </span>
                          </div>
                        </td>

                        <td className={`${RH_TD} text-slate-600 dark:text-slate-400`}>
                          <div
                            className="max-w-[240px] truncate"
                            title={item.reason || undefined}
                          >
                            {item.reason || "—"}
                          </div>
                        </td>

                        <td className={`${RH_TD} whitespace-nowrap`}>
                          <StatusBadge status={item.status} />
                        </td>

                        <td className={RH_TD}>
                          <div className="flex items-center justify-end gap-1">
                            <ActionButton
                              label="Consulter"
                              icon={faEye}
                              tone="blue"
                              onClick={() =>
                                checkAccessAndExecute(() => {
                                  router.push(`/dashboard/APPOINTMENT/view/${item.id}`);
                                })
                              }
                            />

                            <ActionButton
                              label="Accepter"
                              icon={faCheck}
                              tone="emerald"
                              disabled={kind === "accepted"}
                              onClick={() => handleUpdateStatus(item.id, "ACCEPTED")}
                            />

                            <ActionButton
                              label="Rejeter"
                              icon={faTimes}
                              tone="amber"
                              disabled={kind === "rejected"}
                              onClick={() => handleUpdateStatus(item.id, "REJECTED")}
                            />

                            <ActionButton
                              label="Supprimer"
                              icon={faTrashAlt}
                              tone="rose"
                              onClick={() => handleDeleteAppointment(item.id)}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <RHEmptyState
                    icon={faCalendarXmark}
                    title="Aucun rendez-vous trouvé"
                    description={
                      filtersActive
                        ? "Aucun résultat ne correspond à vos critères de recherche."
                        : "Les nouvelles demandes apparaîtront ici."
                    }
                    colSpan={7}
                    action={
                      filtersActive ? (
                        <button
                          type="button"
                          onClick={resetFilters}
                          className={RH_BTN_SECONDARY}
                        >
                          Réinitialiser les filtres
                        </button>
                      ) : undefined
                    }
                  />
                )}
              </tbody>
            </table>
          </div>

          <RHPagination
            page={page}
            maxPage={maxPage}
            total={filteredAppointments.length}
            from={rangeStart}
            to={rangeEnd}
            onPageChange={setPage}
          />
        </div>
      </div>
    </main>
  );
}
