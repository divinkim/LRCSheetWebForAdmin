
"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faSearch,
  faChevronLeft,
  faChevronRight,
  faTrashAlt,
  faEye,
  faPen,
  faUserPlus,
  faUserGroup,
  faUserCheck,
  faBuilding,
  faFileDownload,
  faFilter,
  faUsers,
  faCalendarDays,
  faEnvelope,
  faPhone,
  faBriefcase,
  faRotate,
  faXmark,
  faShieldHalved,
} from "@fortawesome/free-solid-svg-icons";
import type { IconDefinition } from "@fortawesome/free-solid-svg-icons";
import Swal from "sweetalert2";

import { dateFormat, providers } from "@/index";
import { tablesModal } from "@/components/Tables/tablesModal";
import { useToast } from "@/components/toast";
import { User, UsersResponseDto } from "@/types/global";

const REQUIRED_ADMIN_ROLES = [
  "SUPER_ADMIN_PLATFORM",
  "SUPER_ADMIN_ENTERPRISE",
  "ENTERPRISE_ADMIN",
];

const CREATE_ROLES = [
  "SUPER_ADMIN_PLATFORM",
  "SUPER_ADMIN_ENTERPRISE",
];

const LIMIT = 8;

const BLUE = "#359ADE";
const ORANGE = "#FFAB02";

const CARD =
  "rounded-2xl border border-slate-200/80 bg-white shadow-[0_4px_20px_rgba(15,35,60,0.045)] dark:border-white/[0.07] dark:bg-[#101d32]";

const safeDate = (value?: string | null) =>
  value ? dateFormat(String(value)) ?? "-" : "-";

/* -------------------------------------------------------------------------- */
/*  KPI                                                                        */
/* -------------------------------------------------------------------------- */

type KpiProps = {
  label: string;
  value: number;
  loading: boolean;
  icon: IconDefinition;
  tone: "blue" | "orange" | "emerald";
};

const KPI_TONES = {
  blue: {
    icon: "bg-[#359ADE]/10 text-[#359ADE] ring-[#359ADE]/15",
    accent: "bg-[#359ADE]",
  },
  orange: {
    icon: "bg-[#FFAB02]/10 text-[#d18c00] ring-[#FFAB02]/20 dark:text-[#FFAB02]",
    accent: "bg-[#FFAB02]",
  },
  emerald: {
    icon: "bg-emerald-50 text-emerald-600 ring-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/20",
    accent: "bg-emerald-500",
  },
};

function KpiCard({
  label,
  value,
  loading,
  icon,
  tone,
}: KpiProps) {
  const colors = KPI_TONES[tone];

  return (
    <div className={`${CARD} group relative min-w-0 overflow-hidden p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg`}>
      <div
        className={`absolute left-0 top-0 h-full w-[3px] ${colors.accent}`}
      />

      <div className="flex min-w-0 items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">
            {label}
          </p>

          {loading ? (
            <div className="mt-3 h-8 w-16 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
          ) : (
            <p className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {value.toLocaleString("fr-FR")}
            </p>
          )}

          <p className="mt-2 text-[11px] text-slate-400">
            {tone === "emerald"
              ? "Comptes opérationnels"
              : tone === "orange"
                ? "Entreprises représentées"
                : "Effectif enregistré"}
          </p>
        </div>

        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ring-1 transition-transform duration-300 group-hover:scale-110 ${colors.icon}`}
        >
          <FontAwesomeIcon icon={icon} className="text-lg" />
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  STATUT                                                                     */
/* -------------------------------------------------------------------------- */

function StatusBadge({ active }: { active: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-[10px] font-bold ${
        active
          ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
          : "border-rose-500/20 bg-rose-500/10 text-rose-700 dark:text-rose-400"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          active ? "bg-emerald-500" : "bg-rose-500"
        }`}
      />
      {active ? "Actif" : "Inactif"}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*  AVATAR                                                                     */
/* -------------------------------------------------------------------------- */

function UserAvatar({
  user,
  size = "normal",
}: {
  user: User;
  size?: "normal" | "large";
}) {
  const fullName =
    `${user.firstname ?? ""} ${user.lastname ?? ""}`.trim();

  return (
    <div
      className={`shrink-0 overflow-hidden rounded-full border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800 ${
        size === "large" ? "h-14 w-14" : "h-11 w-11"
      }`}
    >
      <img
        src={
          user.photo
            ? `${providers.ImageUrl}/${user.photo}`
            : "/images/clientProfile.png"
        }
        alt={fullName || "Profil collaborateur"}
        className="h-full w-full object-cover"
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  ACTIONS                                                                    */
/* -------------------------------------------------------------------------- */

function ActionButton({
  icon,
  title,
  onClick,
  tone,
}: {
  icon: IconDefinition;
  title: string;
  onClick: () => void;
  tone: "blue" | "orange" | "red";
}) {
  const styles = {
    blue: "text-[#359ADE] hover:bg-[#359ADE]/10",
    orange: "text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-500/10",
    red: "text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10",
  };

  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      className={`flex h-9 w-9 items-center justify-center rounded-xl transition-all duration-200 ${styles[tone]}`}
    >
      <FontAwesomeIcon icon={icon} className="text-sm" />
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/*  PAGE                                                                       */
/* -------------------------------------------------------------------------- */

export default function UsersList() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const toast = useToast();

  const sessionUser = session?.user as
    | {
        adminRole?: string;
        MainEnterpriseId?: number;
        EnterpriseId?: number;
      }
    | undefined;

  const adminRole = sessionUser?.adminRole ?? "";
  const mainEnterpriseId = Number(sessionUser?.MainEnterpriseId || 0);
  const enterpriseId = Number(sessionUser?.EnterpriseId || 0);

  const hasAdminAccess = REQUIRED_ADMIN_ROLES.includes(adminRole);
  const canCreate = CREATE_ROLES.includes(adminRole);

  const [usersList, setUsersList] = useState<User[]>([]);
  const [search, setSearch] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const pageTitle =
    tablesModal?.[0]?.usersList?.pageTitle ?? "Collaborateurs";

  /* ---------------------------------------------------------------------- */
  /*  RÉCUPÉRATION DES UTILISATEURS                                         */
  /* ---------------------------------------------------------------------- */

  const fetchUsers = async () => {
    if (status === "loading") return;

    if (status !== "authenticated" || !session?.user) {
      setLoading(false);
      return;
    }

    if (!REQUIRED_ADMIN_ROLES.includes(adminRole)) {
      router.replace("/home");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      const users = await providers.API.getAll<UsersResponseDto>(
        providers.APIUrl,
        "users",
        null
      );

      const rawUsers: User[] = users.data;

      let filtered: User[] = [];

      if (adminRole === "SUPER_ADMIN_PLATFORM") {
        filtered = rawUsers;
      } else if (adminRole === "SUPER_ADMIN_ENTERPRISE") {
        filtered = rawUsers.filter(
          (u) => u.Enterprise?.MainEnterpriseId === mainEnterpriseId
        );
      } else if (adminRole === "ENTERPRISE_ADMIN") {
        filtered = rawUsers.filter(
          (u) => u.EnterpriseId === enterpriseId
        );
      }

      setUsersList(filtered);
    } catch (error) {
      toast.error(
        "Erreur",
        "Erreur lors de la récupération des collaborateurs"
      );
      console.error("Erreur fetchUsers:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [session]);
console.log(usersList)
  /* ---------------------------------------------------------------------- */
  /*  STATISTIQUES                                                           */
  /* ---------------------------------------------------------------------- */

  const stats = useMemo(() => {
    const totalUsers = usersList.length;

    const activeUsers = usersList.filter(
      (u) => u.status === true
    ).length;

    const totalEnterprises = new Set(
      usersList.map((u) => u.Enterprise?.name).filter(Boolean)
    ).size;

    return {
      totalUsers,
      activeUsers,
      totalEnterprises,
    };
  }, [usersList]);

  /* ---------------------------------------------------------------------- */
  /*  RECHERCHE ET FILTRES                                                   */
  /* ---------------------------------------------------------------------- */

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return usersList.filter((u) => {
      const matchesSearch =
        !query ||
        u.firstname?.toLowerCase().includes(query) ||
        u.lastname?.toLowerCase().includes(query) ||
        u.email?.toLowerCase().includes(query) ||
        u.phone?.toLowerCase().includes(query);

      const matchesStatus =
        selectedStatus === "ALL" ||
        (selectedStatus === "ACTIVE" && u.status === true) ||
        (selectedStatus === "INACTIVE" && u.status === false);

      return matchesSearch && matchesStatus;
    });
  }, [usersList, search, selectedStatus]);

  /* ---------------------------------------------------------------------- */
  /*  PAGINATION                                                             */
  /* ---------------------------------------------------------------------- */

  const maxPage = Math.max(
    1,
    Math.ceil(filteredUsers.length / LIMIT)
  );

  const currentData = useMemo(() => {
    const startIdx = (page - 1) * LIMIT;
    return filteredUsers.slice(startIdx, startIdx + LIMIT);
  }, [filteredUsers, page]);

  useEffect(() => {
    if (page > maxPage) setPage(maxPage);
  }, [page, maxPage]);

  const firstItem =
    filteredUsers.length === 0 ? 0 : (page - 1) * LIMIT + 1;

  const lastItem = Math.min(
    page * LIMIT,
    filteredUsers.length
  );

  /* ---------------------------------------------------------------------- */
  /*  HANDLERS                                                               */
  /* ---------------------------------------------------------------------- */

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleStatusFilterChange = (value: string) => {
    setSelectedStatus(value);
    setPage(1);
  };

  const resetFilters = () => {
    setSearch("");
    setSelectedStatus("ALL");
    setPage(1);
  };

  const checkAccessAndExecute = (action: () => void) => {
    if (!hasAdminAccess) {
      Swal.fire({
        icon: "warning",
        title: "Accès restreint",
        text: "Vous n'avez pas les droits nécessaires pour effectuer cette action.",
        confirmButtonText: "Compris",
        confirmButtonColor: BLUE,
        customClass: {
          popup:
            "dark:bg-[#101d32] dark:text-white rounded-2xl border dark:border-slate-700",
        },
      });
      return;
    }

    action();
  };

  /* ---------------------------------------------------------------------- */
  /*  EXPORT CSV                                                             */
  /* ---------------------------------------------------------------------- */

  const exportToCSV = useCallback(() => {
    const esc = (v: unknown) =>
      `"${String(v ?? "").replace(/"/g, '""')}"`;

    const headers = [
      "Nom",
      "Prénom",
      "Email",
      "Téléphone",
      "Genre",
      "Entreprise",
      "Statut",
    ];

    const rows = filteredUsers.map((u) =>
      [
        esc(u.lastname),
        esc(u.firstname),
        esc(u.email),
        esc(u.phone),
        esc(u.gender),
        esc(u.Enterprise?.name || "N/A"),
        esc(u.status ? "Actif" : "Inactif"),
      ].join(",")
    );

    const csv =
      "\uFEFF" + [headers.join(","), ...rows].join("\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `collaborateurs_export_${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  }, [filteredUsers]);

  /* ---------------------------------------------------------------------- */
  /*  SUPPRESSION                                                            */
  /* ---------------------------------------------------------------------- */

  const handleDeleteUser = (id: number) => {
    checkAccessAndExecute(() => {
      Swal.fire({
        icon: "warning",
        title: "Confirmer la suppression",
        text: "Êtes-vous sûr de vouloir supprimer ce collaborateur ?",
        showCancelButton: true,
        cancelButtonText: "Annuler",
        confirmButtonText: "Oui, supprimer",
        confirmButtonColor: "#e11d48",
        cancelButtonColor: "#64748b",
        customClass: {
          popup:
            "dark:bg-[#101d32] dark:text-white rounded-2xl border dark:border-slate-700",
        },
      }).then(async (confirmed) => {
        if (!confirmed.isConfirmed) return;

        try {
          await providers.API.delete(
            providers.APIUrl,
            "deleteUser",
            id,
            {}
          );

          toast.success(
            "Bravo",
            "Collaborateur supprimé avec succès"
          );

          setUsersList((prev) =>
            prev.filter((u) => u.id !== id)
          );
        } catch (err) {
          toast.error(
            "Erreur",
            err instanceof Error ? err.message : "Erreur réseau"
          );
        }
      });
    });
  };

  const goToUser = (
    id: number,
    action: "view" | "edit"
  ) => {
    checkAccessAndExecute(() => {
      router.push(
        action === "view"
          ? `/dashboard/RH/user/view/${id}`
          : `/dashboard/RH/user/edit/${id}`
      );
    });
  };

  /* ---------------------------------------------------------------------- */
  /*  TABLEAU                                                                */
  /* ---------------------------------------------------------------------- */

  const th =
    "px-4 py-4 text-[10px] font-bold uppercase tracking-[0.13em] text-slate-500 dark:text-slate-400";

  return (
    <main className="relative min-h-screen w-full overflow-x-clip bg-[#f3f6fa] px-3 py-5 text-slate-800 transition-colors duration-300 sm:px-5 sm:py-7 lg:px-8 dark:bg-[#091525] dark:text-slate-100">

      <div
        aria-hidden
        className="pointer-events-none absolute -right-32 -top-40 h-[420px] w-[420px] rounded-full bg-[#359ADE]/[0.06] blur-[110px]"
      />

      <div className="relative mx-auto w-full max-w-[1500px] min-w-0 space-y-7">

        {/* =============================================================== */}
        {/* EN-TÊTE                                                         */}
        {/* =============================================================== */}

        <section className="relative isolate overflow-hidden rounded-[24px] bg-[#10243E] shadow-[0_20px_55px_-25px_rgba(16,36,62,0.45)]">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-20 -top-32 h-[350px] w-[350px] rounded-full border border-white/[0.07]"
          />

          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-36 right-24 h-72 w-72 rounded-full bg-[#359ADE]/20 blur-[90px]"
          />

          <div className="relative flex min-w-0 flex-col justify-between gap-6 p-5 sm:p-7 lg:flex-row lg:items-center lg:p-9">
            <div className="min-w-0">
              <div className="mb-5 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-full border border-[#359ADE]/30 bg-[#359ADE]/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#8ccfff]">
                  <FontAwesomeIcon icon={faUsers} />
                  Gestion RH
                </span>

                <span className="inline-flex items-center gap-2 rounded-full border border-[#FFAB02]/25 bg-[#FFAB02]/10 px-3 py-1.5 text-[10px] font-bold text-[#FFD27A]">
                  <FontAwesomeIcon icon={faShieldHalved} />
                  Espace administrateur
                </span>
              </div>

              <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.22em] text-[#FFAB02]">
                Administration des ressources humaines
              </p>

              <h1 className="break-words text-2xl font-bold tracking-tight text-white sm:text-3xl lg:text-4xl">
                {pageTitle}
                <span className="text-[#FFAB02]">.</span>
              </h1>

              <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-300/75">
                Gérez les profils, les informations et les accès de vos
                collaborateurs depuis un espace centralisé.
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                <span className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  Gestion des collaborateurs
                </span>
                <span className="h-1 w-1 rounded-full bg-white/30" />
                <span>LRCSheet Management</span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-md sm:min-w-[210px]">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FFAB02] text-[#10243E]">
                <FontAwesomeIcon
                  icon={faCalendarDays}
                  className="text-lg"
                />
              </div>

              <div>
                <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                  Effectif enregistré
                </p>
                <p className="mt-1 text-2xl font-extrabold text-white">
                  {loading ? "..." : stats.totalUsers}
                </p>
                <p className="text-[10px] text-slate-400">
                  Collaborateurs
                </p>
              </div>
            </div>
          </div>

          <div className="flex h-1 w-full">
            <div className="w-1/3 bg-[#359ADE]" />
            <div className="w-1/3 bg-[#FFAB02]" />
            <div className="w-1/3 bg-[#359ADE]/40" />
          </div>
        </section>

        {/* =============================================================== */}
        {/* STATISTIQUES                                                    */}
        {/* =============================================================== */}

        <section className="space-y-4">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <p className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#d18c00] dark:text-[#FFAB02]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#FFAB02]" />
                Vue d'ensemble
              </p>

              <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
                Statistiques des collaborateurs
              </h2>

              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Suivi global des effectifs et des comptes.
              </p>
            </div>
          </div>

          <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <KpiCard
              label="Total collaborateurs"
              value={stats.totalUsers}
              loading={loading}
              icon={faUserGroup}
              tone="blue"
            />

            <KpiCard
              label="Comptes actifs"
              value={stats.activeUsers}
              loading={loading}
              icon={faUserCheck}
              tone="emerald"
            />

            <KpiCard
              label="Entreprises"
              value={stats.totalEnterprises}
              loading={loading}
              icon={faBuilding}
              tone="orange"
            />
          </div>
        </section>

        {/* =============================================================== */}
        {/* LISTE DES COLLABORATEURS                                        */}
        {/* =============================================================== */}

        <section className="min-w-0 space-y-4">

          {/* Titre de section */}
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#359ADE]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#359ADE]" />
                Répertoire du personnel
              </p>

              <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
                Liste des collaborateurs
              </h2>

              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Consultez et gérez les profils enregistrés.
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              {filteredUsers.length} résultat(s)
            </div>
          </div>

          {/* Barre d'outils */}
          <div className={`${CARD} min-w-0 p-3 sm:p-4`}>
            <div className="flex min-w-0 flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">

              <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row">
                {/* Recherche */}
                <div className="relative min-w-0 flex-1">
                  <FontAwesomeIcon
                    icon={faSearch}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400"
                  />

                  <input
                    type="text"
                    placeholder="Rechercher un collaborateur..."
                    value={search}
                    onChange={(e) => handleSearchChange(e.target.value)}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-10 text-sm text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-[#359ADE] focus:bg-white focus:ring-4 focus:ring-[#359ADE]/10 dark:border-white/10 dark:bg-white/[0.03] dark:text-white dark:focus:bg-[#101d32]"
                  />

                  {search && (
                    <button
                      type="button"
                      onClick={() => handleSearchChange("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-rose-500"
                      title="Effacer la recherche"
                    >
                      <FontAwesomeIcon icon={faXmark} />
                    </button>
                  )}
                </div>

                {/* Filtre */}
                <div className="relative w-full sm:w-[210px] sm:shrink-0">
                  <FontAwesomeIcon
                    icon={faFilter}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-[#359ADE]"
                  />

                  <select
                    value={selectedStatus}
                    onChange={(e) =>
                      handleStatusFilterChange(e.target.value)
                    }
                    className="h-11 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-8 text-sm font-medium text-slate-700 outline-none transition-all focus:border-[#359ADE] focus:ring-4 focus:ring-[#359ADE]/10 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-200"
                  >
                    <option value="ALL">Tous les statuts</option>
                    <option value="ACTIVE">Actifs uniquement</option>
                    <option value="INACTIVE">Inactifs uniquement</option>
                  </select>
                </div>

                {/* Réinitialiser */}
                {(search || selectedStatus !== "ALL") && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-500 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-white/10 dark:hover:bg-rose-500/10"
                  >
                    <FontAwesomeIcon icon={faRotate} />
                    Réinitialiser
                  </button>
                )}
              </div>

              {/* Actions */}
              <div className="flex min-w-0 flex-col gap-2 sm:flex-row xl:shrink-0">
                <button
                  type="button"
                  onClick={exportToCSV}
                  disabled={filteredUsers.length === 0}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-600 shadow-sm transition-all hover:border-[#359ADE]/40 hover:bg-[#359ADE]/5 hover:text-[#359ADE] disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-300"
                >
                  <FontAwesomeIcon icon={faFileDownload} />
                  Exporter CSV
                </button>

                {canCreate && (
                  <Link
                    href="/dashboard/RH/user/new"
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#359ADE] px-4 text-xs font-bold text-white shadow-md shadow-[#359ADE]/20 transition-all hover:bg-[#2387c8] hover:shadow-lg active:scale-[0.98]"
                  >
                    <FontAwesomeIcon icon={faUserPlus} />
                    Ajouter un collaborateur
                  </Link>
                )}
              </div>
            </div>
          </div>

          {/* ============================================================ */}
          {/* VERSION MOBILE : CARTES                                     */}
          {/* ============================================================ */}

          <div className="grid min-w-0 grid-cols-1 gap-3 md:hidden">
            {loading ? (
              Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className={`${CARD} animate-pulse p-4`}
                >
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-full bg-slate-200 dark:bg-slate-800" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />
                      <div className="h-3 w-1/2 rounded bg-slate-200 dark:bg-slate-800" />
                    </div>
                  </div>
                  <div className="mt-5 h-10 rounded-lg bg-slate-200 dark:bg-slate-800" />
                </div>
              ))
            ) : currentData.length > 0 ? (
              currentData.map((u) => {
                const fullName =
                  `${u.firstname ?? ""} ${u.lastname ?? ""}`.trim() || "-";

                return (
                  <article
                    key={u.id}
                    className={`${CARD} min-w-0 overflow-hidden p-4`}
                  >
                    <div className="flex min-w-0 items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <UserAvatar user={u} size="large" />

                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-bold text-slate-900 dark:text-white">
                            {fullName}
                          </h3>

                          <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                            {u.email || "Adresse email non renseignée"}
                          </p>

                          <p className="mt-1 truncate text-[11px] text-slate-400">
                            {u.Enterprise?.name || "Aucune entreprise"}
                          </p>
                        </div>
                      </div>

                      <StatusBadge active={!!u.status} />
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 dark:bg-white/[0.035]">
                      <div className="min-w-0">
                        <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                          Genre
                        </p>
                        <p className="mt-1 truncate text-xs font-semibold text-slate-700 dark:text-slate-200">
                          {u.gender || "-"}
                        </p>
                      </div>

                      <div className="min-w-0">
                        <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                          Jours de travail
                        </p>
                        <p className="mt-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                          {u.working_days_count ?? 0} jour(s)
                        </p>
                      </div>

                      <div className="col-span-2 min-w-0 border-t border-slate-200 pt-3 dark:border-white/10">
                        <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                          Période du contrat
                        </p>
                        <p className="mt-1 truncate text-xs font-semibold text-slate-700 dark:text-slate-200">
                          {safeDate(u.Contract?.startDate)} →{" "}
                          {safeDate(u.Contract?.endDate)}
                        </p>
                      </div>

                      {u.phone && (
                        <div className="col-span-2 flex min-w-0 items-center gap-2 border-t border-slate-200 pt-3 dark:border-white/10">
                          <FontAwesomeIcon
                            icon={faPhone}
                            className="text-[10px] text-[#359ADE]"
                          />
                          <span className="truncate text-xs text-slate-600 dark:text-slate-300">
                            {u.phone}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-white/[0.07]">
                      <span className="text-[10px] font-semibold text-slate-400">
                        Actions
                      </span>

                      <div className="flex items-center gap-1">
                        <ActionButton
                          icon={faEye}
                          title="Consulter le profil"
                          tone="blue"
                          onClick={() => goToUser(u.id, "view")}
                        />

                        <ActionButton
                          icon={faPen}
                          title="Modifier"
                          tone="orange"
                          onClick={() => goToUser(u.id, "edit")}
                        />

                        <ActionButton
                          icon={faTrashAlt}
                          title="Supprimer"
                          tone="red"
                          onClick={() => handleDeleteUser(u.id)}
                        />
                      </div>
                    </div>
                  </article>
                );
              })
            ) : (
              <div className={`${CARD} px-5 py-12 text-center`}>
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#359ADE]/10 text-[#359ADE]">
                  <FontAwesomeIcon icon={faUsers} className="text-xl" />
                </div>
                <p className="mt-4 text-sm font-bold text-slate-800 dark:text-white">
                  Aucun collaborateur trouvé
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Modifiez vos critères de recherche ou vos filtres.
                </p>
              </div>
            )}
          </div>

          {/* ============================================================ */}
          {/* VERSION ORDINATEUR : TABLEAU                                */}
          {/* ============================================================ */}

          <div className={`${CARD} hidden min-w-0 overflow-hidden md:block`}>
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-white px-5 py-4 dark:border-white/[0.07] dark:bg-[#101d32]">
              <div>
                <h3 className="text-sm font-bold text-slate-800 dark:text-white">
                  Répertoire des utilisateurs
                </h3>
                <p className="mt-1 text-[11px] text-slate-400">
                  Informations et statut des collaborateurs
                </p>
              </div>

              <span className="rounded-lg bg-[#359ADE]/10 px-3 py-1.5 text-[10px] font-bold text-[#359ADE]">
                {filteredUsers.length} résultat(s)
              </span>
            </div>

            <div className="w-full min-w-0 max-w-full overflow-x-auto overscroll-x-contain">
              <table className="w-full min-w-[900px] table-fixed text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50/80 dark:border-white/[0.07] dark:bg-white/[0.025]">
                  <tr>
                    <th className={`${th} w-[27%] pl-5`}>
                      Collaborateur
                    </th>
                    <th className={`${th} w-[12%]`}>
                      Genre
                    </th>
                    <th className={`${th} w-[20%]`}>
                      Contrat
                    </th>
                    <th className={`${th} w-[11%]`}>
                      Jours
                    </th>
                    <th className={`${th} w-[16%]`}>
                      Entreprise
                    </th>
                    <th className={`${th} w-[9%]`}>
                      Statut
                    </th>
                    <th className={`${th} w-[125px] pr-5 text-right`}>
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                  {loading ? (
                    Array.from({ length: LIMIT }).map((_, index) => (
                      <tr key={index} className="animate-pulse">
                        <td className="px-4 py-4 pl-5">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 shrink-0 rounded-full bg-slate-200 dark:bg-slate-800" />
                            <div className="min-w-0 flex-1 space-y-2">
                              <div className="h-3 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />
                              <div className="h-3 w-1/2 rounded bg-slate-200 dark:bg-slate-800" />
                            </div>
                          </div>
                        </td>
                        {Array.from({ length: 6 }).map((_, i) => (
                          <td key={i} className="px-4 py-4">
                            <div className="h-4 w-16 rounded bg-slate-200 dark:bg-slate-800" />
                          </td>
                        ))}
                      </tr>
                    ))
                  ) : currentData.length > 0 ? (
                    currentData.map((u) => {
                      const fullName =
                        `${u.firstname ?? ""} ${u.lastname ?? ""}`.trim() || "-";

                      const contract = `${safeDate(
                        u.Contract?.startDate
                      )} → ${safeDate(u.Contract?.endDate)}`;

                      return (
                        <tr
                          key={u.id}
                          className="group transition-colors hover:bg-[#359ADE]/[0.035] dark:hover:bg-[#359ADE]/[0.05]"
                        >
                          <td className="min-w-0 px-4 py-4 pl-5">
                            <div className="flex min-w-0 items-center gap-3">
                              <UserAvatar user={u} />

                              <div className="min-w-0 flex-1">
                                <p
                                  title={fullName}
                                  className="truncate text-xs font-bold text-slate-800 dark:text-slate-100"
                                >
                                  {fullName}
                                </p>

                                <p
                                  title={u.email ?? ""}
                                  className="mt-1 truncate text-[11px] text-slate-400"
                                >
                                  {u.email || "-"}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="truncate px-4 py-4 text-xs text-slate-600 dark:text-slate-300">
                            {u.gender || "-"}
                          </td>

                          <td
                            title={contract}
                            className="truncate px-4 py-4 text-xs text-slate-500 dark:text-slate-400"
                          >
                            <div className="flex items-center gap-2">
                              <FontAwesomeIcon
                                icon={faBriefcase}
                                className="shrink-0 text-[10px] text-[#359ADE]"
                              />
                              <span className="truncate">{contract}</span>
                            </div>
                          </td>

                          <td className="px-4 py-4 text-xs font-semibold text-slate-600 dark:text-slate-300">
                            {u.working_days_count ?? 0} j
                          </td>

                          <td className="min-w-0 px-4 py-4">
                            <div className="flex min-w-0 items-center gap-2">
                              {u.Enterprise?.logo ? (
                                <div className="h-8 w-8 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-white/10 dark:bg-white/5">
                                  <img
                                    src={`${providers.ImageUrl}/${u.Enterprise.logo}`}
                                    alt={u.Enterprise.name || "Entreprise"}
                                    className="h-full w-full object-cover"
                                  />
                                </div>
                              ) : (
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#359ADE]/10 text-[#359ADE]">
                                  <FontAwesomeIcon
                                    icon={faBuilding}
                                    className="text-xs"
                                  />
                                </div>
                              )}

                              <span
                                title={u.Enterprise?.name || "N/A"}
                                className="truncate text-xs font-medium text-slate-600 dark:text-slate-300"
                              >
                                {u.Enterprise?.name || "N/A"}
                              </span>
                            </div>
                          </td>

                          <td className="px-4 py-4">
                            <StatusBadge active={!!u.status} />
                          </td>

                          <td className="px-4 py-4 pr-5">
                            <div className="flex items-center justify-end gap-1">
                              <ActionButton
                                icon={faEye}
                                title="Consulter le profil"
                                tone="blue"
                                onClick={() => goToUser(u.id, "view")}
                              />

                              <ActionButton
                                icon={faPen}
                                title="Modifier"
                                tone="orange"
                                onClick={() => goToUser(u.id, "edit")}
                              />

                              <ActionButton
                                icon={faTrashAlt}
                                title="Supprimer"
                                tone="red"
                                onClick={() => handleDeleteUser(u.id)}
                              />
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={7} className="px-5 py-16 text-center">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#359ADE]/10 text-[#359ADE]">
                          <FontAwesomeIcon
                            icon={faUsers}
                            className="text-xl"
                          />
                        </div>

                        <p className="mt-4 text-sm font-bold text-slate-800 dark:text-white">
                          Aucun collaborateur trouvé
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          Aucun résultat ne correspond à vos critères.
                        </p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/60 px-4 py-4 dark:border-white/[0.07] dark:bg-white/[0.02] sm:flex-row sm:px-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Affichage{" "}
                <span className="font-bold text-slate-800 dark:text-white">
                  {firstItem}–{lastItem}
                </span>{" "}
                sur{" "}
                <span className="font-bold text-slate-800 dark:text-white">
                  {filteredUsers.length}
                </span>{" "}
                collaborateurs
              </p>

              <div className="flex items-center gap-2">
                <span className="mr-2 text-[11px] font-medium text-slate-400">
                  Page {page} / {maxPage}
                </span>

                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition-all hover:border-[#359ADE] hover:bg-[#359ADE] hover:text-white disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/10 dark:bg-white/[0.03]"
                  title="Page précédente"
                >
                  <FontAwesomeIcon icon={faChevronLeft} className="text-xs" />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setPage((p) => Math.min(maxPage, p + 1))
                  }
                  disabled={page === maxPage}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition-all hover:border-[#359ADE] hover:bg-[#359ADE] hover:text-white disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/10 dark:bg-white/[0.03]"
                  title="Page suivante"
                >
                  <FontAwesomeIcon icon={faChevronRight} className="text-xs" />
                </button>
              </div>
            </div>
          </div>

          {/* Pagination mobile */}
          <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-white/[0.07] dark:bg-[#101d32] md:hidden">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {firstItem}–{lastItem} sur {filteredUsers.length} collaborateurs
            </p>

            <div className="flex w-full items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-600 transition-all hover:border-[#359ADE] hover:text-[#359ADE] disabled:opacity-40 dark:border-white/10 dark:text-slate-300"
              >
                <FontAwesomeIcon icon={faChevronLeft} />
                Précédent
              </button>

              <span className="whitespace-nowrap text-xs font-bold text-slate-700 dark:text-slate-200">
                {page} / {maxPage}
              </span>

              <button
                type="button"
                onClick={() =>
                  setPage((p) => Math.min(maxPage, p + 1))
                }
                disabled={page === maxPage}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-600 transition-all hover:border-[#359ADE] hover:text-[#359ADE] disabled:opacity-40 dark:border-white/10 dark:text-slate-300"
              >
                Suivant
                <FontAwesomeIcon icon={faChevronRight} />
              </button>
            </div>
          </div>
        </section>

        {/* =============================================================== */}
        {/* PIED DE PAGE                                                    */}
        {/* =============================================================== */}

        <footer className="flex flex-col items-center justify-between gap-3 border-t border-slate-200/80 py-5 text-[10px] text-slate-400 sm:flex-row dark:border-white/[0.07]">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#359ADE]" />
            <span className="font-semibold tracking-wide">
              LRCSheet Management System
            </span>
          </div>

          <span>Gestion des collaborateurs</span>
        </footer>
      </div>
    </main>
  );
}
