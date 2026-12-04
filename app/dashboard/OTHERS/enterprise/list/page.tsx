"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import Swal from "sweetalert2";
import { useToast } from "@/components/toast";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBuilding,
  faPlus,
  faSearch,
  faEye,
  faPen,
  faTrash,
  faCheckCircle,
  faTimesCircle,
  faHourglassHalf,
  faFilter,
  faRotate,
  faXmark,
  faLandmark,
  faShieldHalved,
  faCalendarDays,
} from "@fortawesome/free-solid-svg-icons";
import { providers } from "@/index";
import { EnterprisesResponseDto, Enterprise } from "@/types/global";
import {
  RH_PAGE,
  RH_CONTAINER,
  RH_CARD,
  RH_SEARCH_BASE,
  RH_SELECT_BASE,
  RH_BTN_PRIMARY,
  RH_BTN_SECONDARY,
  RHHero,
  RHAsideStat,
  RHSectionTitle,
  RHStatCard,
  RHPill,
  RHActionButton,
  RHEmptyState,
  RHPagination,
  RH_SKELETON,
  RH_TH,
  RH_TD,
  type RHTone,
} from "@/app/dashboard/RH/_ui";

// --- CONSTANTES D'AFFICHAGE ---
const STATUS_CONFIG: Record<
  string,
  { label: string; tone: RHTone; icon: typeof faCheckCircle }
> = {
  ACTIVE: { label: "Actif", tone: "emerald", icon: faCheckCircle },
  WAITING: { label: "En attente", tone: "amber", icon: faHourglassHalf },
  INACTIVE: { label: "Inactif", tone: "rose", icon: faTimesCircle },
};

const FREQUENCY_LABELS: Record<string, string> = {
  MONTHLY: "Mensuel",
  QUARTERLY: "Trimestriel",
  SEMI_ANNUAL: "Semestriel",
  ANNUAL: "Annuel",
};

const PLAN_TONES: Record<string, RHTone> = {
  STARTER: "slate",
  PREMIUM: "blue",
  PRO: "orange",
};

const formatDate = (value?: string | null): string => {
  if (!value || value === "null" || value === "undefined") return "-";
  const date = new Date(value);
  if (isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

// Retourne le nombre de jours restants (négatif si expiré, null si pas de date)
const getDaysLeft = (value?: string | null): number | null => {
  if (!value || value === "null" || value === "undefined") return null;
  const date = new Date(value);
  if (isNaN(date.getTime())) return null;
  return Math.ceil((date.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
};

const LIMIT = 8;

export default function ListEnterprise() {
  const { data: session, status } = useSession();
  const toast = useToast();

  // Déstructuration sécurisée des données de session
  const user = session?.user as any;
  const adminRole = user?.adminRole ?? "";
  const mainEnterpriseId = Number(user?.MainEnterpriseId || 0);
  const enterpriseId = Number(user?.EnterpriseId || 0);

  // États locaux
  const [enterprises, setEnterprises] = useState<Enterprise[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  // Pagination
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Récupération et filtrage des entreprises selon le rôle
  const fetchEnterprises = async () => {
    if (status === "loading") return;

    if (status !== "authenticated" || !session?.user) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const res = await providers.API.getAll<EnterprisesResponseDto>(
        providers.APIUrl,
        "enterprises",
        null
      );
      const rawEnterprises = Array.isArray(res)
        ? res
        : Array.isArray(res?.data)
          ? res.data
          : [];

      let filtered = [];

      if (adminRole === "SUPER_ADMIN_PLATFORM") {
        filtered = rawEnterprises;
      } else if (adminRole === "SUPER_ADMIN_ENTERPRISE") {
        filtered = rawEnterprises.filter(
          (emp) =>
            emp.MainEnterpriseId === mainEnterpriseId ||
            emp.id === mainEnterpriseId
        );
      } else if (adminRole === "ENTERPRISE_ADMIN") {
        filtered = rawEnterprises.filter((emp) => emp.id === enterpriseId);
      }

      setEnterprises(filtered);
    } catch (error) {
      console.error("Erreur lors du chargement des entreprises:", error);
      toast.error("Erreur", "Impossible de charger les entreprises");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchEnterprises();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, session, adminRole, mainEnterpriseId, enterpriseId]);

  // Suppression
  const handleDelete = async (id?: number) => {
    if (!id) return;

    const result = await Swal.fire({
      title: "Êtes-vous sûr ?",
      text: "Cette action est irréversible et supprimera l'entreprise.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#3d9ade",
      cancelButtonColor: "#64748b",
      confirmButtonText: "Oui, supprimer !",
      cancelButtonText: "Annuler",
      reverseButtons: true,
      customClass: {
        popup:
          "dark:bg-[#101d32] dark:text-white rounded-2xl border dark:border-slate-700",
      },
    });

    if (result.isConfirmed) {
      try {
        await providers.API.delete(providers.APIUrl, "enterprises", id);
        setEnterprises((prev) => prev.filter((item) => item.id !== id));
        toast.success("Bravo", "Entreprise supprimée avec succès.");
      } catch (error) {
        console.error("Erreur lors de la suppression:", error);
        toast.error(
          "Erreur",
          error instanceof Error ? error.message : "Erreur inconnue."
        );
      }
    }
  };

  // Filtrage
  const filteredEnterprises = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return enterprises.filter((ent) => {
      const matchesSearch =
        ent.name?.toLowerCase().includes(q) ||
        ent.activityDomain?.toLowerCase().includes(q) ||
        ent.City?.name?.toLowerCase().includes(q) ||
        ent.email?.toLowerCase().includes(q);

      const matchesStatus =
        statusFilter === "ALL" ||
        ent.subscriptionStatus?.toUpperCase() === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [enterprises, searchQuery, statusFilter]);

  // Statistiques
  const stats = useMemo(() => {
    const active = enterprises.filter(
      (ent) => ent.subscriptionStatus?.toUpperCase() === "ACTIVE"
    ).length;
    const waiting = enterprises.filter(
      (ent) => ent.subscriptionStatus?.toUpperCase() === "WAITING"
    ).length;
    return { total: enterprises.length, active, waiting };
  }, [enterprises]);

  // Pagination
  const totalPages = Math.max(
    1,
    Math.ceil(filteredEnterprises.length / LIMIT)
  );
  const paginatedEnterprises = useMemo(() => {
    const start = (currentPage - 1) * LIMIT;
    return filteredEnterprises.slice(start, start + LIMIT);
  }, [filteredEnterprises, currentPage]);

  const firstItem =
    filteredEnterprises.length === 0 ? 0 : (currentPage - 1) * LIMIT + 1;
  const lastItem = Math.min(
    currentPage * LIMIT,
    filteredEnterprises.length
  );

  // Si le filtre réduit le nombre de pages, on revient sur une page valide
  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const resetFilters = () => {
    setSearchQuery("");
    setStatusFilter("ALL");
    setCurrentPage(1);
  };

  return (
    <main className={RH_PAGE}>
      <div
        aria-hidden
        className="pointer-events-none absolute -right-32 -top-40 h-[420px] w-[420px] rounded-full bg-[#359ADE]/[0.06] blur-[110px]"
      />
      <div className={RH_CONTAINER}>
        {/* EN-TÊTE */}
        <RHHero
          label="Administration de la plateforme"
          title="Gestion des entreprises"
          description="Gérez vos entreprises clientes, leurs abonnements et leurs paramètres depuis un espace centralisé."
          icon={faLandmark}
          chips={[
            { label: "Section OTHERS", icon: faBuilding, tone: "blue" },
            { label: "Espace administrateur", icon: faShieldHalved, tone: "orange" },
          ]}
          aside={
            <RHAsideStat
              label="Entreprises"
              value={stats.total}
              caption="Entités enregistrées"
              icon={faCalendarDays}
              loading={isLoading}
            />
          }
        />

        {/* STATISTIQUES */}
        <section className="space-y-4">
          <RHSectionTitle
            eyebrow="Vue d'ensemble"
            title="Statistiques des entreprises"
            subtitle="Suivi global des entités et de leurs abonnements."
            tone="orange"
          />
          <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <RHStatCard
              label="Total entreprises"
              value={stats.total}
              icon={faBuilding}
              tone="blue"
              loading={isLoading}
              caption="Entités enregistrées"
            />
            <RHStatCard
              label="Abonnements actifs"
              value={stats.active}
              icon={faCheckCircle}
              tone="emerald"
              loading={isLoading}
              caption="Entreprises opérationnelles"
            />
            <RHStatCard
              label="En attente"
              value={stats.waiting}
              icon={faHourglassHalf}
              tone="amber"
              loading={isLoading}
              caption="Abonnements à valider"
            />
          </div>
        </section>

        {/* LISTE */}
        <section className="min-w-0 space-y-4">
          <RHSectionTitle
            eyebrow="Répertoire des entreprises"
            title="Liste des entreprises"
            subtitle="Consultez et gérez les entreprises clientes de la plateforme."
            aside={
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                {filteredEnterprises.length} résultat(s)
              </div>
            }
          />

          {/* Barre d'outils */}
          <div className={`${RH_CARD} min-w-0 p-3 sm:p-4`}>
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
                    placeholder="Rechercher par nom, secteur, ville..."
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setCurrentPage(1);
                    }}
                    className={RH_SEARCH_BASE}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("");
                        setCurrentPage(1);
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-rose-500"
                      title="Effacer la recherche"
                    >
                      <FontAwesomeIcon icon={faXmark} />
                    </button>
                  )}
                </div>

                {/* Filtre statut */}
                <div className="relative w-full sm:w-[210px] sm:shrink-0">
                  <FontAwesomeIcon
                    icon={faFilter}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-[#359ADE]"
                  />
                  <select
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                    className={RH_SELECT_BASE}
                  >
                    <option value="ALL">Tous les statuts</option>
                    <option value="ACTIVE">Actifs uniquement</option>
                    <option value="WAITING">En attente</option>
                    <option value="INACTIVE">Inactifs uniquement</option>
                  </select>
                </div>

                {(searchQuery || statusFilter !== "ALL") && (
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

              <div className="flex min-w-0 flex-col gap-2 sm:flex-row xl:shrink-0">
                <Link
                  href="/dashboard/OTHERS/enterprise/new"
                  className={RH_BTN_PRIMARY}
                >
                  <FontAwesomeIcon icon={faPlus} />
                  Nouvelle Entreprise
                </Link>
              </div>
            </div>
          </div>

          {/* VERSION MOBILE : CARTES */}
          <div className="grid min-w-0 grid-cols-1 gap-3 md:hidden">
            {isLoading ? (
              Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className={`${RH_CARD} animate-pulse p-4`}>
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-xl bg-slate-200 dark:bg-white/[0.07]" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3 w-2/3 rounded bg-slate-200 dark:bg-white/[0.07]" />
                      <div className="h-3 w-1/2 rounded bg-slate-200 dark:bg-white/[0.07]" />
                    </div>
                  </div>
                  <div className="mt-4 h-10 rounded-lg bg-slate-200 dark:bg-white/[0.07]" />
                </div>
              ))
            ) : paginatedEnterprises.length > 0 ? (
              paginatedEnterprises.map((enterprise) => {
                const statusKey = enterprise.subscriptionStatus?.toUpperCase() ?? "";
                const statusCfg = STATUS_CONFIG[statusKey] ?? STATUS_CONFIG.INACTIVE;
                const planKey = enterprise.subscriptionType?.toUpperCase() ?? "";
                const planTone = PLAN_TONES[planKey] ?? PLAN_TONES.STARTER;
                const frequencyLabel =
                  FREQUENCY_LABELS[enterprise.paymentFrequency?.toUpperCase() ?? ""] ??
                  enterprise.paymentFrequency ??
                  "-";
                const daysLeft = getDaysLeft(String(enterprise.subscriptionExpiresAt));

                return (
                  <article key={enterprise.id} className={`${RH_CARD} min-w-0 overflow-hidden p-4`}>
                    <div className="flex min-w-0 items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-white/10 dark:bg-white/5">
                          <img
                            src={
                              enterprise.logo
                                ? `${providers.ImageUrl}/${enterprise.logo}`
                                : "/images/company-placeholder.png"
                            }
                            alt={enterprise.name || "Logo"}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-bold text-slate-900 dark:text-white">
                            {enterprise.name}
                          </h3>
                          <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                            {enterprise.email || "Adresse email non renseignée"}
                          </p>
                          <p className="mt-1 truncate text-[11px] text-slate-400">
                            {enterprise.activityDomain || "Secteur non renseigné"}
                          </p>
                        </div>
                      </div>
                      <RHPill tone={statusCfg.tone} dot>
                        {statusCfg.label}
                      </RHPill>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 dark:bg-white/[0.035]">
                      <div className="min-w-0">
                        <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                          Abonnement
                        </p>
                        <p className="mt-1 truncate text-xs font-semibold text-slate-700 dark:text-slate-200">
                          {enterprise?.SubscribeType?.title || "-"}
                        </p>
                      </div>
                      <div className="min-w-0">
                        <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                          Fréquence
                        </p>
                        <p className="mt-1 truncate text-xs font-semibold text-slate-700 dark:text-slate-200">
                          {frequencyLabel}
                        </p>
                      </div>
                      <div className="col-span-2 min-w-0 border-t border-slate-200 pt-3 dark:border-white/10">
                        <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                          Expiration
                        </p>
                        <p className="mt-1 truncate text-xs font-semibold text-slate-700 dark:text-slate-200">
                          {formatDate(String(enterprise.subscriptionExpiresAt))}
                          {daysLeft !== null && (
                            <span className="ml-2 font-medium text-slate-400">
                              {daysLeft < 0
                                ? `(expiré depuis ${Math.abs(daysLeft)} j)`
                                : daysLeft === 0
                                  ? "(aujourd'hui)"
                                  : `(dans ${daysLeft} j)`}
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-white/[0.07]">
                      <RHPill tone={planTone}>{enterprise?.SubscribeType?.title || "Formule"}</RHPill>
                      <div className="flex items-center gap-1">
                        <Link
                          href={`/dashboard/OTHERS/enterprise/view/${enterprise.id}`}
                          title="Voir"
                          className="flex h-9 w-9 items-center justify-center rounded-xl text-[#359ADE] transition-all duration-200 hover:bg-[#359ADE]/10"
                        >
                          <FontAwesomeIcon icon={faEye} className="text-sm" />
                        </Link>
                        <Link
                          href={`/dashboard/OTHERS/enterprise/edit/${enterprise.id}`}
                          title="Modifier"
                          className="flex h-9 w-9 items-center justify-center rounded-xl text-amber-500 transition-all duration-200 hover:bg-amber-50 dark:hover:bg-amber-500/10"
                        >
                          <FontAwesomeIcon icon={faPen} className="text-sm" />
                        </Link>
                        {adminRole === "SUPER_ADMIN_PLATFORM" && (
                          <RHActionButton
                            icon={faTrash}
                            title="Supprimer"
                            tone="rose"
                            onClick={() => handleDelete(enterprise.id)}
                          />
                        )}
                      </div>
                    </div>
                  </article>
                );
              })
            ) : (
              <div className={`${RH_CARD} px-5 py-12 text-center`}>
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#359ADE]/10 text-[#359ADE]">
                  <FontAwesomeIcon icon={faBuilding} className="text-xl" />
                </div>
                <p className="mt-4 text-sm font-bold text-slate-800 dark:text-white">
                  Aucune entreprise trouvée
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Modifiez vos critères de recherche ou vos filtres.
                </p>
              </div>
            )}
          </div>

          {/* VERSION ORDINATEUR : TABLEAU */}
          <div className={`${RH_CARD} hidden min-w-0 overflow-hidden md:block`}>
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-white px-5 py-4 dark:border-white/[0.07] dark:bg-[#101d32]">
              <div>
                <h3 className="text-sm font-bold text-slate-800 dark:text-white">
                  Répertoire des entreprises
                </h3>
                <p className="mt-1 text-[11px] text-slate-400">
                  Informations, abonnements et statut des entités
                </p>
              </div>
              <span className="rounded-lg bg-[#359ADE]/10 px-3 py-1.5 text-[10px] font-bold text-[#359ADE]">
                {filteredEnterprises.length} résultat(s)
              </span>
            </div>

            <div className="w-full min-w-0 max-w-full overflow-x-auto overscroll-x-contain">
              <table className="w-full min-w-[1050px] table-fixed text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50/80 dark:border-white/[0.07] dark:bg-white/[0.025]">
                  <tr>
                    <th className={`${RH_TH} w-[24%] pl-5`}>Entreprise</th>
                    <th className={`${RH_TH} w-[14%]`}>Secteur</th>
                    <th className={`${RH_TH} w-[18%]`}>Contact</th>
                    <th className={`${RH_TH} w-[14%]`}>Abonnement</th>
                    <th className={`${RH_TH} w-[10%]`}>Prix</th>
                    <th className={`${RH_TH} w-[12%]`}>Expiration</th>
                    <th className={`${RH_TH} w-[9%]`}>Statut</th>
                    <th className={`${RH_TH} w-[125px] pr-5 text-right`}>Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                  {isLoading ? (
                    Array.from({ length: LIMIT }).map((_, index) => (
                      <tr key={index} className="animate-pulse">
                        <td className="px-4 py-4 pl-5">
                          <div className="flex items-center gap-3">
                            <div className={RH_SKELETON + " h-10 w-10 shrink-0"} />
                            <div className="min-w-0 flex-1 space-y-2">
                              <div className="h-3 w-2/3 rounded bg-slate-200 dark:bg-white/[0.07]" />
                              <div className="h-3 w-1/2 rounded bg-slate-200 dark:bg-white/[0.07]" />
                            </div>
                          </div>
                        </td>
                        {Array.from({ length: 7 }).map((_, i) => (
                          <td key={i} className="px-4 py-4">
                            <div className="h-4 w-16 rounded bg-slate-200 dark:bg-white/[0.07]" />
                          </td>
                        ))}
                      </tr>
                    ))
                  ) : paginatedEnterprises.length > 0 ? (
                    paginatedEnterprises.map((enterprise) => {
                      const statusKey = enterprise.subscriptionStatus?.toUpperCase() ?? "";
                      const statusCfg = STATUS_CONFIG[statusKey] ?? STATUS_CONFIG.INACTIVE;

                      const planKey = enterprise.subscriptionType?.toUpperCase() ?? "";
                      const planTone = PLAN_TONES[planKey] ?? PLAN_TONES.STARTER;

                      const frequencyLabel =
                        FREQUENCY_LABELS[enterprise.paymentFrequency?.toUpperCase() ?? ""] ??
                        enterprise.paymentFrequency ??
                        "-";

                      const rawPrice = Number(
                        (enterprise as any)?.SubscriptionType?.price
                      );
                      const priceLabel =
                        Number.isFinite(rawPrice) && rawPrice > 0
                          ? `${rawPrice.toLocaleString("fr-FR")} XAF`
                          : "-";

                      const daysLeft = getDaysLeft(
                        String(enterprise.subscriptionExpiresAt)
                      );
                      const isExpired = daysLeft !== null && daysLeft < 0;
                      const isExpiringSoon =
                        daysLeft !== null && daysLeft >= 0 && daysLeft <= 7;

                      return (
                        <tr
                          key={enterprise.id}
                          className="group transition-colors hover:bg-[#359ADE]/[0.035] dark:hover:bg-[#359ADE]/[0.05]"
                        >
                          {/* Entreprise */}
                          <td className="min-w-0 px-4 py-4 pl-5">
                            <div className="flex min-w-0 items-center gap-3">
                              <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100 dark:border-white/10 dark:bg-white/5">
                                <img
                                  src={
                                    enterprise.logo
                                      ? `${providers.ImageUrl}/${enterprise.logo}`
                                      : "/images/company-placeholder.png"
                                  }
                                  alt={enterprise.name || "Logo"}
                                  className="h-full w-full object-cover"
                                />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p
                                  title={enterprise.name}
                                  className="truncate text-xs font-bold text-slate-800 dark:text-slate-100"
                                >
                                  {enterprise.name}
                                </p>
                                <p
                                  title={enterprise.legalForm || ""}
                                  className="mt-1 truncate text-[11px] text-slate-400"
                                >
                                  {enterprise.legalForm || "N/A"}
                                  {enterprise.City?.name
                                    ? ` • ${enterprise.City.name}`
                                    : ""}
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* Secteur */}
                          <td
                            className={`${RH_TD} truncate text-xs font-medium text-slate-600 dark:text-slate-300`}
                            title={enterprise.activityDomain}
                          >
                            {enterprise.activityDomain || "-"}
                          </td>

                          {/* Contact */}
                          <td className={`${RH_TD} min-w-0`}>
                            <div className="flex min-w-0 flex-col gap-1">
                              <span
                                className="truncate text-xs font-medium text-slate-600 dark:text-slate-300"
                                title={enterprise.email}
                              >
                                {enterprise.email || "-"}
                              </span>
                              <span className="truncate text-[11px] text-slate-400">
                                {enterprise.phone || "-"}
                              </span>
                            </div>
                          </td>

                          {/* Abonnement */}
                          <td className={`${RH_TD} min-w-0`}>
                            <div className="flex min-w-0 flex-col items-start gap-1.5">
                              <RHPill tone={planTone}>
                                {enterprise?.SubscribeType?.title || "-"}
                              </RHPill>
                              <span className="truncate text-[11px] font-medium text-slate-400">
                                {frequencyLabel}
                              </span>
                            </div>
                          </td>

                          {/* Prix */}
                          <td className="truncate px-4 py-3.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                            {priceLabel}
                          </td>

                          {/* Expiration */}
                          <td className={RH_TD}>
                            <div className="flex min-w-0 flex-col gap-1">
                              <span
                                className={`truncate text-xs font-medium ${
                                  isExpired
                                    ? "text-rose-600 dark:text-rose-400"
                                    : isExpiringSoon
                                      ? "text-amber-600 dark:text-amber-400"
                                      : "text-slate-700 dark:text-slate-300"
                                }`}
                              >
                                {formatDate(String(enterprise.subscriptionExpiresAt))}
                              </span>
                              {daysLeft !== null && (
                                <span className="truncate text-[11px] text-slate-400">
                                  {isExpired
                                    ? `Expiré depuis ${Math.abs(daysLeft)} j`
                                    : daysLeft === 0
                                      ? "Expire aujourd'hui"
                                      : `Dans ${daysLeft} j`}
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Statut */}
                          <td className="px-4 py-3.5">
                            <RHPill tone={statusCfg.tone} dot>
                              {statusCfg.label}
                            </RHPill>
                          </td>

                          {/* Actions */}
                          <td className="px-4 py-3.5 pr-5">
                            <div className="flex items-center justify-end gap-1">
                              <Link
                                href={`/dashboard/OTHERS/enterprise/view/${enterprise.id}`}
                                title="Voir"
                                className="flex h-9 w-9 items-center justify-center rounded-xl text-[#359ADE] transition-all duration-200 hover:bg-[#359ADE]/10"
                              >
                                <FontAwesomeIcon icon={faEye} className="text-sm" />
                              </Link>
                              <Link
                                href={`/dashboard/OTHERS/enterprise/edit/${enterprise.id}`}
                                title="Modifier"
                                className="flex h-9 w-9 items-center justify-center rounded-xl text-amber-500 transition-all duration-200 hover:bg-amber-50 dark:hover:bg-amber-500/10"
                              >
                                <FontAwesomeIcon icon={faPen} className="text-sm" />
                              </Link>
                              {adminRole === "SUPER_ADMIN_PLATFORM" && (
                                <RHActionButton
                                  icon={faTrash}
                                  title="Supprimer"
                                  tone="rose"
                                  onClick={() => handleDelete(enterprise.id)}
                                />
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <RHEmptyState
                      icon={faBuilding}
                      title="Aucune entreprise trouvée"
                      description="Aucun résultat ne correspond à vos critères de recherche."
                      colSpan={8}
                    />
                  )}
                </tbody>
              </table>
            </div>

            {!isLoading && filteredEnterprises.length > 0 && (
              <RHPagination
                page={currentPage}
                maxPage={totalPages}
                total={filteredEnterprises.length}
                from={firstItem}
                to={lastItem}
                onPageChange={setCurrentPage}
              />
            )}
          </div>

          {/* Pagination mobile */}
          {!isLoading && filteredEnterprises.length > 0 && (
            <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-white/[0.07] dark:bg-[#101d32] md:hidden">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {firstItem}–{lastItem} sur {filteredEnterprises.length} entreprise(s)
              </p>
              <div className="flex w-full items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className={`${RH_BTN_SECONDARY} flex-1`}
                >
                  Précédent
                </button>
                <span className="whitespace-nowrap text-xs font-bold text-slate-700 dark:text-slate-200">
                  {currentPage} / {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                  disabled={currentPage === totalPages}
                  className={`${RH_BTN_SECONDARY} flex-1`}
                >
                  Suivant
                </button>
              </div>
            </div>
          )}
        </section>

        {/* PIED DE PAGE */}
        <footer className="flex flex-col items-center justify-between gap-3 border-t border-slate-200/80 py-5 text-[10px] text-slate-400 sm:flex-row dark:border-white/[0.07]">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#359ADE]" />
            <span className="font-semibold tracking-wide">
              LRCSheet Management System
            </span>
          </div>
          <span>Gestion des entreprises</span>
        </footer>
      </div>
    </main>
  );
}
