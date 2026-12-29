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
  faMoneyBillWave,
  faFileDownload,
  faPlus,
  faReceipt,
  faLock,
} from "@fortawesome/free-solid-svg-icons";
import Swal from "sweetalert2";

import { providers, REQUIRED_ADMIN_ROLES } from "@/index";
import { useToast } from "@/components/toast";
import { SalariesResponseDto, Salary } from "@/types/global";
import { getPayrollAccess } from "@/lib/payroll-access";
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

const CURRENCY = "FCFA";

const formatAmount = (value: string | number | null | undefined) => {
  if (value === null || value === undefined || value === "") return "-";
  const num = Number(value);
  if (Number.isNaN(num)) return String(value);
  return `${new Intl.NumberFormat("fr-FR").format(num)} ${CURRENCY}`;
};

const escapeCSV = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;

export default function SalariesList() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const toast = useToast();

  const limit = 8;

  const user = session?.user as any;
  const adminRole = user?.adminRole ?? "";
  const enterpriseId = Number(user?.EnterpriseId || 0);
  const hasAdminAccess = REQUIRED_ADMIN_ROLES.includes(adminRole);
  const payrollAccess = getPayrollAccess(adminRole);

  const [salariesList, setSalariesList] = useState<Salary[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchSalaries() {
      if (status === "loading") return;

      if (status !== "authenticated" || !session?.user) {
        setLoading(false);
        return;
      }

      if (!REQUIRED_ADMIN_ROLES.includes(adminRole)) {
        router.replace("/home");
        return;
      }

      try {
        setLoading(true);
        const response = await providers.API.getAll<SalariesResponseDto>(
          providers.APIUrl,
          "salaries",
          null
        );
        const rawSalaries: Salary[] = response.data || [];

        let filtered: Salary[] = [];

        if (adminRole === REQUIRED_ADMIN_ROLES[0]) {
          filtered = rawSalaries;
        } else if (adminRole === REQUIRED_ADMIN_ROLES[1]) {
          filtered = rawSalaries.filter((salary) => salary.EnterpriseId === enterpriseId);
        } else {
          filtered = rawSalaries.filter((salary) => salary.EnterpriseId === enterpriseId);
        }

        setSalariesList(filtered);
      } catch (error) {
        toast.error("Erreur", "Erreur lors de la récupération des salaires");
        console.error("Erreur fetchSalaries:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchSalaries();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, session, adminRole, enterpriseId]);

  const filteredSalaries = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return salariesList;

    return salariesList.filter((salary) => {
      return (
        salary.Post?.title?.toLowerCase().includes(query) ||
        salary.Enterprise?.name?.toLowerCase().includes(query) ||
        String(salary.grossSalary ?? "").includes(query) ||
        String(salary.netSalary ?? "").includes(query)
      );
    });
  }, [salariesList, search]);

  const maxPage = Math.max(1, Math.ceil(filteredSalaries.length / limit));

  const currentData = useMemo(() => {
    const startIdx = (page - 1) * limit;
    return filteredSalaries.slice(startIdx, startIdx + limit);
  }, [filteredSalaries, page, limit]);

  useEffect(() => {
    if (page > maxPage) setPage(maxPage);
  }, [page, maxPage]);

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
    const headers = [
      "ID",
      "Poste",
      "Entreprise",
      `Salaire brut (${CURRENCY})`,
      `Salaire journalier (${CURRENCY})`,
      `Salaire net (${CURRENCY})`,
      "Créé le",
    ];

    const rows = filteredSalaries.map((salary) => [
      salary.id,
      escapeCSV(salary.Post?.title),
      escapeCSV(salary.Enterprise?.name),
      salary.grossSalary ?? "",
      salary.dailySalary ?? "",
      salary.netSalary ?? "",
      escapeCSV(salary.createdAt),
    ]);

    const csvContent = [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");
    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `salaires_export_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [filteredSalaries]);

  const handleDeleteSalary = (id: number) => {
    checkAccessAndExecute(() => {
      Swal.fire({
        icon: "warning",
        title: "Confirmer la suppression",
        text: "Êtes-vous sûr de vouloir supprimer ce salaire ?",
        showCancelButton: true,
        cancelButtonText: "Annuler",
        confirmButtonText: "Oui, supprimer",
        confirmButtonColor: "#ef4444",
        cancelButtonColor: "#64748b",
        customClass: {
          popup: "dark:bg-slate-800 dark:text-white rounded-xl border dark:border-slate-700",
        },
      }).then(async (confirmed) => {
        if (confirmed.isConfirmed) {
          try {
            await providers.API.delete(providers.APIUrl, "salaries", id, {});
            toast.success("Bravo", "Salaire supprimé avec succès");
            setSalariesList((prev) => prev.filter((salary) => salary.id !== id));
          } catch (err) {
            toast.error("Erreur", err instanceof Error ? err.message : "Erreur réseau");
          }
        }
      });
    });
  };

  if (status === "authenticated" && !payrollAccess.canViewSensitive) {
    return (
      <main className={RH_PAGE}>
        <div className={`${RH_CARD} mx-auto max-w-lg p-8 text-center`}>
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFAB02]/10 text-[#d18c00]">
            <FontAwesomeIcon icon={faLock} className="text-xl" />
          </div>
          <h1 className="mt-5 text-lg font-extrabold text-slate-900 dark:text-white">
            Grille salariale restreinte
          </h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Les montants salariaux sont réservés aux super-administrateurs.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className={RH_PAGE}>
      <div
        aria-hidden
        className="pointer-events-none absolute -right-32 -top-40 h-[420px] w-[420px] rounded-full bg-[#359ADE]/[0.06] blur-[110px]"
      />
      <div className={RH_CONTAINER}>
        <RHHero
          label="Gestion comptable"
          title="Salaires"
          description="Grille des salaires par poste et par entreprise."
          icon={faMoneyBillWave}
          chips={[
            { label: "Comptabilité", icon: faMoneyBillWave },
          ]}
          aside={
            <RHAsideStat
              label="Salaires"
              value={salariesList.length}
              caption="Enregistrés"
              icon={faMoneyBillWave}
              loading={loading}
            />
          }
        />

        <section className="space-y-4">
          <RHSectionTitle
            eyebrow="Vue d'ensemble"
            title="Statistiques des salaires"
            subtitle="Suivi des enregistrements de paie."
          />
          <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <RHStatCard
              label="Total salaires"
              value={salariesList.length}
              icon={faMoneyBillWave}
              tone="blue"
              loading={loading}
              caption="Tous enregistrements"
            />
          </div>
        </section>

        <section className="min-w-0 space-y-4">
          <RHSectionTitle
            eyebrow="Répertoire"
            title="Liste des salaires"
            subtitle="Consultez et gérez les salaires enregistrés."
            aside={
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                {filteredSalaries.length} résultat(s)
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
                  placeholder="Rechercher par poste, entreprise..."
                  value={search}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  className={RH_SEARCH_BASE}
                />
              </div>

              <div className="flex min-w-0 flex-col gap-2 sm:flex-row lg:shrink-0">
                <Link href="/dashboard/COMPTA/salary/details" className={RH_BTN_SECONDARY}>
                  <FontAwesomeIcon icon={faReceipt} />
                  <span>Bulletin de paie</span>
                </Link>

                <button
                  type="button"
                  onClick={exportToCSV}
                  disabled={filteredSalaries.length === 0}
                  className={RH_BTN_SECONDARY}
                  title="Exporter au format CSV"
                >
                  <FontAwesomeIcon icon={faFileDownload} />
                  <span>Exporter CSV</span>
                </button>

                <Link href="/dashboard/COMPTA/salary/new" className={RH_BTN_PRIMARY}>
                  <FontAwesomeIcon icon={faPlus} />
                  <span>Ajouter un salaire</span>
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
                  <th className={`${RH_TH} px-5`}>Poste</th>
                  <th className={`${RH_TH} px-5`}>Entreprise</th>
                  <th className={`${RH_TH} px-5 text-right`}>Salaire brut</th>
                  <th className={`${RH_TH} px-5 text-right`}>Salaire journalier</th>
                  <th className={`${RH_TH} px-5 text-right`}>Salaire net</th>
                  <th className={`${RH_TH} px-5 text-right`}>Actions</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  Array.from({ length: limit }).map((_, index) => (
                    <tr key={index} className="animate-pulse">
                      <td className={RH_TD}><div className={`h-4 w-28 ${RH_SKELETON}`} /></td>
                      <td className={RH_TD}><div className={`h-4 w-28 ${RH_SKELETON}`} /></td>
                      <td className={RH_TD}><div className={`ml-auto h-4 w-24 ${RH_SKELETON}`} /></td>
                      <td className={RH_TD}><div className={`ml-auto h-4 w-24 ${RH_SKELETON}`} /></td>
                      <td className={RH_TD}><div className={`ml-auto h-4 w-24 ${RH_SKELETON}`} /></td>
                      <td className={RH_TD}>
                        <div className="flex items-center justify-end gap-2">
                          <div className={`h-8 w-8 rounded-lg ${RH_SKELETON}`} />
                          <div className={`h-8 w-8 rounded-lg ${RH_SKELETON}`} />
                        </div>
                      </td>
                    </tr>
                  ))
                ) : currentData.length > 0 ? (
                  currentData.map((salary) => (
                    <tr key={salary.id} className={RH_TABLE_ROW}>
                      <td className={`${RH_TD} whitespace-nowrap font-semibold text-slate-900 dark:text-slate-100`}>
                        {salary.Post?.title ?? "-"}
                      </td>
                      <td className={`${RH_TD} whitespace-nowrap text-slate-600 dark:text-slate-400`}>
                        {salary.Enterprise?.name ?? "-"}
                      </td>
                      <td className={`${RH_TD} whitespace-nowrap text-right tabular-nums`}>
                        {formatAmount(salary.grossSalary)}
                      </td>
                      <td className={`${RH_TD} whitespace-nowrap text-right tabular-nums`}>
                        {formatAmount(salary.dailySalary)}
                      </td>
                      <td className={`${RH_TD} whitespace-nowrap text-right tabular-nums font-semibold text-emerald-600 dark:text-emerald-400`}>
                        {formatAmount(salary.netSalary)}
                      </td>
                      <td className={RH_TD}>
                        <div className="flex items-center justify-end gap-1">
                          <RHActionButton
                            icon={faPen}
                            title="Modifier"
                            tone="orange"
                            onClick={() =>
                              checkAccessAndExecute(() => {
                                router.push(`/dashboard/COMPTA/salary/edit/${salary.id}`);
                              })
                            }
                          />
                          <RHActionButton
                            icon={faTrashAlt}
                            title="Supprimer"
                            tone="rose"
                            onClick={() => handleDeleteSalary(salary.id)}
                          />
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <RHEmptyState
                    icon={faMoneyBillWave}
                    title="Aucun salaire trouvé."
                    description="Aucun résultat ne correspond à votre recherche."
                    colSpan={6}
                  />
                )}
              </tbody>
            </table>
          </div>

          <RHPagination
            page={page}
            maxPage={maxPage}
            total={filteredSalaries.length}
            from={filteredSalaries.length === 0 ? 0 : (page - 1) * limit + 1}
            to={Math.min(page * limit, filteredSalaries.length)}
            onPageChange={setPage}
          />
        </div>
      </div>
    </main>
  );
}
