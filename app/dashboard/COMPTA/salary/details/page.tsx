"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowLeft,
  faBuilding,
  faCalendarAlt,
  faCheckCircle,
  faChevronDown,
  faChevronUp,
  faClock,
  faFileDownload,
  faIdBadge,
  faInfoCircle,
  faMoneyBillWave,
  faPrint,
  faReceipt,
  faSearch,
  faTimesCircle,
  faUsers,
} from "@fortawesome/free-solid-svg-icons";

import { providers, REQUIRED_ADMIN_ROLES } from "@/index";
import {
  RH_PAGE,
  RH_CONTAINER,
  RH_CARD,
  RH_SEARCH_BASE,
  RH_SELECT_BASE,
  RH_TABLE,
  RH_TABLE_HEAD,
  RH_TH,
  RH_TABLE_ROW,
  RH_TD,
  RH_SKELETON,
  RH_BTN_PRIMARY,
  RH_BTN_SECONDARY,
  RHHero,
  RHAsideStat,
  RHSectionTitle,
  RHStatCard,
  RHField,
  RHEmptyState,
  RHPill,
} from "@/app/dashboard/ADMIN/_ui";
import {
  PAYSLIP_CURRENCY,
  PAYSLIP_MONTHS,
  getLeaveOverlapDays,
  usePaySlip,
} from "./hook";
import type { PayslipLine } from "./hook";

const formatNumber = (value: number) =>
  new Intl.NumberFormat("fr-FR").format(Number.isFinite(value) ? value : 0);

const formatAmount = (value: number) => `${formatNumber(value)} ${PAYSLIP_CURRENCY}`;

const formatDate = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("fr-FR");
};

const escapeCSV = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;

const statusTone = (status: string) => {
  if (status === "Absent") return "rose" as const;
  if (status === "En retard") return "orange" as const;
  return "emerald" as const;
};

export default function SalaryDetailsPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const sessionUser = session?.user as any;
  const adminRole = String(sessionUser?.adminRole ?? "");

  const {
    users,
    selectedUser,
    selectedSalary,
    selectedUserId,
    setSelectedUserId,
    selectedMonth,
    setSelectedMonth,
    selectedYear,
    getTotalSalary,
    setSelectedYear,
    periodLeaves,
    payslipLines,
    payslip,
    years,
    loading,
    error,
  } = usePaySlip();

  const [employeeSearch, setEmployeeSearch] = useState("");
  const [employeeSelectOpen, setEmployeeSelectOpen] = useState(false);
  const employeeSelectRef = useRef<HTMLDivElement>(null);

  const employeeOptions = useMemo(() => {
    const query = employeeSearch.trim().toLowerCase();
    if (!query) return users;

    return users.filter((user) => {
      const fullName = `${user.lastname ?? ""} ${user.firstname ?? ""}`.toLowerCase();
      return (
        fullName.includes(query) ||
        user.email?.toLowerCase().includes(query) ||
        user.Post?.title?.toLowerCase().includes(query)
      );
    });
  }, [employeeSearch, users]);

  const selectedEmployeeLabel = selectedUser
    ? `${`${selectedUser.lastname ?? ""} ${selectedUser.firstname ?? ""}`.trim()} - ${
        selectedUser.Post?.title ?? "Sans poste"
      }`
    : "";

  useEffect(() => {
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!employeeSelectRef.current?.contains(event.target as Node)) {
        setEmployeeSelectOpen(false);
        setEmployeeSearch("");
      }
    };

    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, []);

  useEffect(() => {
    if (status === "authenticated" && !REQUIRED_ADMIN_ROLES.includes(adminRole)) {
      router.replace("/home");
    }
  }, [status, adminRole, router]);

  const exportToCSV = useCallback(() => {
    const headers = [
      "Date",
      "Statut",
      "Arrivée",
      "Départ",
      `Salaire journalier (${PAYSLIP_CURRENCY})`,
      "Retenue (%)",
      `Retenue (${PAYSLIP_CURRENCY})`,
      `Solde journalier (${PAYSLIP_CURRENCY})`,
    ];

    const rows = payslipLines.map((line: PayslipLine) => [
      escapeCSV(formatDate(line.date)),
      escapeCSV(line.status),
      escapeCSV(line.arrivalTime),
      escapeCSV(line.departureTime),
      line.dailySalary,
      line.deductionPercent,
      line.deductionAmount,
      line.netDailySalary,
    ]);

    const csvContent = [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");
    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `bulletin_paie_${selectedUser?.id ?? "employe"}_${selectedYear}_${String(
      selectedMonth
    ).padStart(2, "0")}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [payslipLines, selectedMonth, selectedUser?.id, selectedYear]);

  const enterprise = selectedSalary?.Enterprise ?? selectedUser?.Enterprise;
  const postTitle = selectedUser?.Post?.title ?? selectedSalary?.Post?.title ?? "-";
  const employeeName = selectedUser
    ? `${selectedUser.lastname ?? ""} ${selectedUser.firstname ?? ""}`.trim() || "Employé"
    : "Employé";
  const periodLabel = `${PAYSLIP_MONTHS[selectedMonth - 1]} ${selectedYear}`;

  if (status === "loading" || loading) {
    return (
      <main className={RH_PAGE}>
        <div className={RH_CONTAINER}>
          <div className={`${RH_CARD} p-8`}>
            <div className={`h-10 w-64 ${RH_SKELETON}`} />
            <div className={`mt-4 h-4 w-96 max-w-full ${RH_SKELETON}`} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className={`${RH_CARD} p-5`}>
                <div className={`h-4 w-24 ${RH_SKELETON}`} />
                <div className={`mt-4 h-8 w-32 ${RH_SKELETON}`} />
              </div>
            ))}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className={`${RH_PAGE} print:min-h-0 print:overflow-visible print:bg-white print:p-0`}>
      <style jsx global>{`
        @media print {
          html,
          body {
            background: #ffffff !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .no-print {
            display: none !important;
          }
          .print-page {
            display: block !important;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            border: none !important;
            box-shadow: none !important;
            border-radius: 0 !important;
            overflow: visible !important;
            background: #ffffff !important;
          }
          .print-page table {
            min-width: 0 !important;
            width: 100% !important;
            font-size: 10px !important;
          }
          .print-page th,
          .print-page td {
            padding: 4px 6px !important;
          }
          .print-page img {
            max-width: 100%;
          }
          .print-page .overflow-x-auto {
            overflow: visible !important;
          }
          @page {
            size: A4;
            margin: 12mm;
          }
        }
      `}</style>

      <div className={`${RH_CONTAINER} print:max-w-none print:space-y-0 print:px-0`}>
        <div className="no-print">
          <RHHero
            label="Gestion comptable"
            title="Bulletin de paie"
            description="Générez et imprimez le bulletin de paie d'un collaborateur à partir des présences, retards, absences et congés de la période."
            icon={faReceipt}
            chips={[
              { label: "Comptabilité", icon: faMoneyBillWave },
              { label: periodLabel, icon: faCalendarAlt, tone: "orange" },
            ]}
            aside={
              <RHAsideStat
                label="Net à payer"
                value={getTotalSalary}
                caption={PAYSLIP_CURRENCY}
                icon={faMoneyBillWave}
              />
            }
          />
        </div>

        <section className={`${RH_CARD} no-print p-5 sm:p-6`}>
          <RHSectionTitle
            eyebrow="Paramètres du bulletin"
            title="Sélection de la période"
            subtitle="Choisissez un collaborateur et une période pour calculer le bulletin."
            aside={
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => router.push("/dashboard/COMPTA/salary/list")}
                  className={RH_BTN_SECONDARY}
                >
                  <FontAwesomeIcon icon={faArrowLeft} />
                  <span>Liste des salaires</span>
                </button>
                <button
                  type="button"
                  onClick={exportToCSV}
                  disabled={payslipLines.length === 0}
                  className={RH_BTN_SECONDARY}
                >
                  <FontAwesomeIcon icon={faFileDownload} />
                  <span>Exporter CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  disabled={!selectedUser}
                  className={RH_BTN_PRIMARY}
                >
                  <FontAwesomeIcon icon={faPrint} />
                  <span>Imprimer</span>
                </button>
              </div>
            }
          />

          <div className="mt-6 grid min-w-0 gap-4 md:grid-cols-3">
            <RHField label="Collaborateur" required>
              <div ref={employeeSelectRef} className="relative">
                <FontAwesomeIcon
                  icon={faSearch}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400"
                />
                <input
                  type="text"
                  role="combobox"
                  aria-expanded={employeeSelectOpen}
                  aria-controls="employee-select-options"
                  value={employeeSelectOpen ? employeeSearch : selectedEmployeeLabel}
                  onFocus={() => {
                    if (!employeeSelectOpen) {
                      setEmployeeSearch("");
                      setEmployeeSelectOpen(true);
                    }
                  }}
                  onChange={(event) => {
                    setEmployeeSearch(event.target.value);
                    setEmployeeSelectOpen(true);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") {
                      setEmployeeSelectOpen(false);
                      setEmployeeSearch("");
                    }
                  }}
                  placeholder="Rechercher un collaborateur..."
                  aria-label="Rechercher et sélectionner un collaborateur"
                  className={`${RH_SEARCH_BASE} pr-12`}
                />
                <button
                  type="button"
                  onClick={() => {
                    setEmployeeSearch("");
                    setEmployeeSelectOpen((current) => !current);
                  }}
                  aria-label={employeeSelectOpen ? "Fermer la liste" : "Ouvrir la liste"}
                  className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-[#359ADE]/10 hover:text-[#359ADE] dark:text-slate-400"
                >
                  <FontAwesomeIcon
                    icon={employeeSelectOpen ? faChevronUp : faChevronDown}
                    className="text-xs"
                  />
                </button>

                {employeeSelectOpen && (
                  <div
                    id="employee-select-options"
                    className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-white/10 dark:bg-[#101d32]"
                  >
                    {employeeOptions.length === 0 ? (
                      <p className="px-3 py-3 text-sm text-slate-500 dark:text-slate-400">
                        Aucun collaborateur trouvé.
                      </p>
                    ) : (
                      employeeOptions.map((user) => {
                        const isSelected = selectedUserId === user.id;
                        return (
                          <button
                            key={user.id}
                            type="button"
                            onClick={() => {
                              setSelectedUserId(user.id);
                              setEmployeeSearch("");
                              setEmployeeSelectOpen(false);
                            }}
                            className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${
                              isSelected
                                ? "bg-[#359ADE]/10 text-[#359ADE] dark:text-[#8ccfff]"
                                : "text-slate-700 hover:bg-[#359ADE]/10 dark:text-slate-200"
                            }`}
                          >
                            <span className="min-w-0">
                              <span className="block truncate font-semibold">
                                {`${user.lastname ?? ""} ${user.firstname ?? ""}`.trim() ||
                                  "Collaborateur"}
                              </span>
                              <span className="block truncate text-xs text-slate-400">
                                {user.Post?.title ?? "Sans poste"}
                              </span>
                            </span>
                            {isSelected && (
                              <FontAwesomeIcon
                                icon={faCheckCircle}
                                className="shrink-0 text-sm text-[#359ADE]"
                              />
                            )}
                          </button>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            </RHField>

            <RHField label="Mois" required>
              <div className="relative">
                <select
                  value={selectedMonth}
                  onChange={(event) => setSelectedMonth(Number(event.target.value))}
                  className={RH_SELECT_BASE}
                >
                  {PAYSLIP_MONTHS.map((month, index) => (
                    <option key={month} value={index + 1}>
                      {month}
                    </option>
                  ))}
                </select>
                <FontAwesomeIcon
                  icon={faChevronDown}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400"
                />
              </div>
            </RHField>

            <RHField label="Année" required>
              <div className="relative">
                <select
                  value={selectedYear}
                  onChange={(event) => setSelectedYear(Number(event.target.value))}
                  className={RH_SELECT_BASE}
                >
                  {years.map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </select>
                <FontAwesomeIcon
                  icon={faChevronDown}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400"
                />
              </div>
            </RHField>
          </div>
        </section>

        {error && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300">
            <FontAwesomeIcon icon={faInfoCircle} className="mr-2" />
            {error}
          </div>
        )}

        {!selectedUser ? (
          <div className={`${RH_CARD} p-10 text-center`}>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#359ADE]/10 text-[#359ADE]">
              <FontAwesomeIcon icon={faUsers} className="text-xl" />
            </div>
            <p className="mt-4 text-sm font-bold text-slate-900 dark:text-white">
              Aucun collaborateur disponible
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Ajoutez un salaire et affectez-le à un collaborateur pour générer un bulletin de paie.
            </p>
          </div>
        ) : (
          <>
            <section className="no-print grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <RHStatCard
                label="Salaire brut"
                value={payslip.grossSalary}
                icon={faMoneyBillWave}
                tone="blue"
                caption={PAYSLIP_CURRENCY}
              />
              <RHStatCard
                label="Total retenues"
                value={payslip.totalDeduction}
                icon={faTimesCircle}
                tone="rose"
                caption={PAYSLIP_CURRENCY}
              />
              <RHStatCard
                label="Net à payer"
                value={getTotalSalary}
                icon={faCheckCircle}
                tone="emerald"
                caption={PAYSLIP_CURRENCY}
              />
              <RHStatCard
                label="Congés approuvés"
                value={payslip.approvedLeaveDays}
                icon={faCalendarAlt}
                tone="orange"
                caption="jours sur la période"
              />
            </section>

            <article className={`${RH_CARD} print-page overflow-hidden`}>
              <div className="flex flex-col justify-between gap-6 border-b border-slate-200 p-6 sm:p-8 lg:flex-row lg:items-start dark:border-white/[0.07]">
                <div className="flex min-w-0 items-start gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#10243E] text-[#FFAB02]">
                    {enterprise?.logo ? (
                      <img
                        src={`${providers.ImageUrl}/${enterprise.logo}`}
                        alt={enterprise.name ?? "Entreprise"}
                        className="h-full w-full rounded-2xl object-cover"
                      />
                    ) : (
                      <FontAwesomeIcon icon={faBuilding} className="text-xl" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#359ADE] dark:text-[#8ccfff]">
                      Entreprise
                    </p>
                    <h2 className="mt-1 break-words text-xl font-bold text-slate-900 dark:text-white">
                      {enterprise?.name ?? "Entreprise"}
                    </h2>
                    <div className="mt-2 space-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {enterprise?.address && <p>{enterprise.address}</p>}
                      {enterprise?.phone && <p>{enterprise.phone}</p>}
                      {enterprise?.email && <p>{enterprise.email}</p>}
                    </div>
                  </div>
                </div>

                <div className="shrink-0 text-left lg:text-right">
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
                    Bulletin de paie
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">
                    {periodLabel}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Réf. BP-{String(selectedUser.id).padStart(4, "0")}-{selectedYear}
                    {String(selectedMonth).padStart(2, "0")}
                  </p>
                </div>
              </div>

              <div className="grid gap-6 border-b border-slate-200 p-6 sm:p-8 lg:grid-cols-2 dark:border-white/[0.07]">
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                    <FontAwesomeIcon icon={faIdBadge} className="text-[#359ADE]" />
                    Collaborateur
                  </h3>
                  <dl className="mt-4 space-y-2 text-sm">
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-500 dark:text-slate-400">Nom complet</dt>
                      <dd className="text-right font-semibold text-slate-900 dark:text-white">
                        {employeeName}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-500 dark:text-slate-400">Matricule</dt>
                      <dd className="text-right font-medium text-slate-700 dark:text-slate-200">
                        EMP-{String(selectedUser.id).padStart(4, "0")}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-500 dark:text-slate-400">Poste</dt>
                      <dd className="text-right font-medium text-slate-700 dark:text-slate-200">
                        {postTitle}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-500 dark:text-slate-400">Département</dt>
                      <dd className="text-right font-medium text-slate-700 dark:text-slate-200">
                        {selectedUser.DepartmentPost?.name ?? "-"}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-500 dark:text-slate-400">Contrat</dt>
                      <dd className="text-right font-medium text-slate-700 dark:text-slate-200">
                        {selectedUser.ContractType?.title ?? "-"}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div>
                  <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                    <FontAwesomeIcon icon={faCalendarAlt} className="text-[#359ADE]" />
                    Période et assiduité
                  </h3>
                  <dl className="mt-4 space-y-2 text-sm">
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-500 dark:text-slate-400">Période</dt>
                      <dd className="text-right font-semibold text-slate-900 dark:text-white">
                        {periodLabel}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-500 dark:text-slate-400">Jours ouvrés</dt>
                      <dd className="text-right font-medium text-slate-700 dark:text-slate-200">
                        {payslip.workingDays}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-500 dark:text-slate-400">Jours présents</dt>
                      <dd className="text-right font-medium text-slate-700 dark:text-slate-200">
                        {payslip.presentDays}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-500 dark:text-slate-400">Retards</dt>
                      <dd className="text-right font-medium text-slate-700 dark:text-slate-200">
                        {payslip.lateDays}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-500 dark:text-slate-400">Absences</dt>
                      <dd className="text-right font-medium text-slate-700 dark:text-slate-200">
                        {payslip.absentDays}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>

              <div className="grid gap-6 border-b border-slate-200 p-6 sm:p-8 lg:grid-cols-2 dark:border-white/[0.07]">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Éléments de rémunération
                  </h3>
                  <dl className="mt-4 space-y-3 text-sm">
                    <div className="flex items-center justify-between gap-4 rounded-xl bg-slate-50 px-4 py-3 dark:bg-white/[0.03]">
                      <dt className="text-slate-500 dark:text-slate-400">Salaire brut mensuel</dt>
                      <dd className="font-semibold text-slate-900 dark:text-white">
                        {formatAmount(payslip.grossSalary)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-4 rounded-xl bg-slate-50 px-4 py-3 dark:bg-white/[0.03]">
                      <dt className="text-slate-500 dark:text-slate-400">Salaire journalier</dt>
                      <dd className="font-semibold text-slate-900 dark:text-white">
                        {formatAmount(payslip.dailySalary)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-4 rounded-xl bg-slate-50 px-4 py-3 dark:bg-white/[0.03]">
                      <dt className="text-slate-500 dark:text-slate-400">Congés approuvés</dt>
                      <dd className="font-semibold text-slate-900 dark:text-white">
                        {payslip.approvedLeaveDays} jour(s)
                      </dd>
                    </div>
                  </dl>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Retenues et net à payer
                  </h3>
                  <dl className="mt-4 space-y-3 text-sm">
                    <div className="flex items-center justify-between gap-4 rounded-xl bg-slate-50 px-4 py-3 dark:bg-white/[0.03]">
                      <dt className="text-slate-500 dark:text-slate-400">Retenues retards</dt>
                      <dd className="font-semibold text-rose-600 dark:text-rose-400">
                        -{formatAmount(payslip.lateDeduction)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-4 rounded-xl bg-slate-50 px-4 py-3 dark:bg-white/[0.03]">
                      <dt className="text-slate-500 dark:text-slate-400">Retenues absences</dt>
                      <dd className="font-semibold text-rose-600 dark:text-rose-400">
                        -{formatAmount(payslip.absenceDeduction)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-4 rounded-xl bg-slate-50 px-4 py-3 dark:bg-white/[0.03]">
                      <dt className="text-slate-500 dark:text-slate-400">Départs anticipés</dt>
                      <dd className="font-semibold text-rose-600 dark:text-rose-400">
                        -{formatAmount(payslip.earlyDeduction)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-4 rounded-xl bg-[#10243E] px-4 py-3 text-white">
                      <dt className="text-xs font-bold uppercase tracking-wider text-white/70">
                        Net à payer
                      </dt>
                      <dd className="text-lg font-extrabold text-[#FFAB02]">
                        {formatAmount(getTotalSalary)}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>

              <div className="p-6 sm:p-8">
                <RHSectionTitle
                  eyebrow="Détail des présences"
                  title="Relevé de la période"
                  subtitle="Retenues calculées à partir des présences enregistrées."
                />

                <div className="mt-5 w-full min-w-0 max-w-full overflow-x-auto">
                  <table className={RH_TABLE}>
                    <thead className={RH_TABLE_HEAD}>
                      <tr>
                        <th className={RH_TH}>Date</th>
                        <th className={RH_TH}>Statut</th>
                        <th className={RH_TH}>Arrivée</th>
                        <th className={RH_TH}>Départ</th>
                        <th className={`${RH_TH} text-right`}>Salaire journalier</th>
                        <th className={`${RH_TH} text-right`}>Retenue</th>
                        <th className={`${RH_TH} text-right`}>Solde</th>
                      </tr>
                    </thead>
                    <tbody>
                      {payslipLines.length === 0 ? (
                        <RHEmptyState
                          icon={faClock}
                          title="Aucune présence sur la période"
                          description="Les retards et absences enregistrés apparaîtront ici."
                          colSpan={7}
                        />
                      ) : (
                        payslipLines.map((line) => (
                          <tr key={line.id} className={RH_TABLE_ROW}>
                            <td className={`${RH_TD} whitespace-nowrap font-semibold text-slate-900 dark:text-slate-100`}>
                              {formatDate(line.date)}
                            </td>
                            <td className={RH_TD}>
                              <RHPill tone={statusTone(line.status)} dot>
                                {line.status}
                              </RHPill>
                            </td>
                            <td className={`${RH_TD} whitespace-nowrap`}>{line.arrivalTime}</td>
                            <td className={`${RH_TD} whitespace-nowrap`}>{line.departureTime}</td>
                            <td className={`${RH_TD} whitespace-nowrap text-right tabular-nums`}>
                              {formatAmount(line.dailySalary)}
                            </td>
                            <td className={`${RH_TD} whitespace-nowrap text-right tabular-nums text-rose-600 dark:text-rose-400`}>
                              -{formatAmount(line.deductionAmount)}
                              <span className="ml-1 text-[10px] text-slate-400">
                                ({line.deductionPercent}%)
                              </span>
                            </td>
                            <td className={`${RH_TD} whitespace-nowrap text-right font-semibold tabular-nums text-emerald-600 dark:text-emerald-400`}>
                              {formatAmount(line.netDailySalary)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {periodLeaves.length > 0 && (
                <div className="border-t border-slate-200 p-6 sm:p-8 dark:border-white/[0.07]">
                  <RHSectionTitle
                    eyebrow="Congés"
                    title="Congés approuvés"
                    subtitle="Congés validés qui chevauchent la période du bulletin."
                  />
                  <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {periodLeaves.map((leave) => (
                      <div
                        key={leave.id}
                        className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 dark:border-white/10 dark:bg-white/[0.03]"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {leave.LeaveType?.title ?? "Congé"}
                          </span>
                          <RHPill tone="emerald" dot>
                            Approuvé
                          </RHPill>
                        </div>
                        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                          Du {formatDate(leave.startDate)} au {formatDate(leave.endDate)}
                        </p>
                        <p className="mt-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                          {getLeaveOverlapDays(leave, selectedMonth - 1, selectedYear)} jour(s) sur la
                          période
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="border-t border-slate-200 px-6 py-5 text-center text-[11px] text-slate-400 sm:px-8 dark:border-white/[0.07]">
                Bulletin généré par LRCSheet - {formatDate(new Date().toISOString())}
              </div>
            </article>
          </>
        )}
      </div>
    </main>
  );
}

