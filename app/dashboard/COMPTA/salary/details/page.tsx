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
  faFileDownload,
  faInfoCircle,
  faLock,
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
  RH_SKELETON,
  RH_BTN_PRIMARY,
  RH_BTN_SECONDARY,
  RHHero,
  RHAsideStat,
  RHSectionTitle,
  RHStatCard,
  RHField,
} from "@/app/dashboard/ADMIN/_ui";
import {
  PAYSLIP_CURRENCY,
  PAYSLIP_MONTHS,
  getLeaveOverlapDays,
  usePaySlip,
} from "./hook";
import type { PayslipLine } from "./hook";
import PayrollBreakdownPanel from "@/components/payroll/PayrollBreakdownPanel";
import PayrollRegulatoryPanel from "@/components/payroll/PayrollRegulatoryPanel";
import { getPayrollAccess } from "@/lib/payroll-access";
import { computePayrollBreakdown } from "@/lib/payroll-calculation";
import { computePayrollCharges, computeVariableImpact } from "@/lib/payroll";
import type { PayrollDossier, PayrollMonthVariable, PayrollVariablesResponse } from "@/types/payroll";

const formatNumber = (value: number) =>
  new Intl.NumberFormat("fr-FR").format(Number.isFinite(value) ? value : 0);

const formatAmount = (value: number) => `${formatNumber(value)} ${PAYSLIP_CURRENCY}`;

const formatDate = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("fr-FR");
};

const escapeCSV = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;

const statusBadgeClass = (status: string) => {
  if (status === "Absent") return "border-rose-200 bg-rose-50 text-rose-700";
  if (status === "En retard") return "border-amber-200 bg-amber-50 text-amber-700";
  return "border-emerald-200 bg-emerald-50 text-emerald-700";
};

const formatPeriodDate = (date: Date) =>
  date.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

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
  const [payrollDossier, setPayrollDossier] = useState<PayrollDossier | null>(null);
  const [approvedVariable, setApprovedVariable] = useState<PayrollMonthVariable | null>(null);
  const [showBreakdown, setShowBreakdown] = useState(false);
  const payrollAccess = useMemo(() => getPayrollAccess(adminRole), [adminRole]);

  useEffect(() => {
    if (!selectedUser?.id || !payrollAccess.canViewSensitive) {
      setPayrollDossier(null);
      setApprovedVariable(null);
      return;
    }
    let cancelled = false;
    Promise.all([
      fetch(`/api/payroll/${selectedUser.id}`).then((response) => (response.ok ? response.json() : null)),
      fetch(
        `/api/payroll/variables?UserId=${selectedUser.id}&month=${selectedMonth}&year=${selectedYear}`
      ).then((response) => (response.ok ? response.json() : null)),
    ])
      .then(([dossierPayload, variablePayload]) => {
        if (cancelled) return;
        setPayrollDossier(dossierPayload?.data ? (dossierPayload.data as PayrollDossier) : null);
        const variables = (variablePayload as PayrollVariablesResponse | null)?.data ?? [];
        setApprovedVariable(
          variables.find((variable) => variable.status === "APPROVED") ?? null
        );
      })
      .catch(() => {
        if (!cancelled) {
          setPayrollDossier(null);
          setApprovedVariable(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [selectedUser?.id, selectedMonth, selectedYear, payrollAccess.canViewSensitive]);

  const socialCharges = useMemo(
    () => (payrollDossier ? computePayrollCharges(payrollDossier.remuneration, approvedVariable) : null),
    [payrollDossier, approvedVariable]
  );
  const payrollBreakdown = useMemo(
    () => (payrollDossier ? computePayrollBreakdown(payrollDossier.remuneration, approvedVariable) : null),
    [payrollDossier, approvedVariable]
  );
  const variableImpact = useMemo(
    () => (approvedVariable ? computeVariableImpact(approvedVariable) : null),
    [approvedVariable]
  );
  const totalSalary = useMemo(() => {
    if (!variableImpact) return getTotalSalary;
    return Math.max(0, getTotalSalary + variableImpact.additionalNet);
  }, [getTotalSalary, variableImpact]);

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
  const periodRangeLabel = `Du ${formatPeriodDate(
    new Date(selectedYear, selectedMonth - 1, 1)
  )} au ${formatPeriodDate(new Date(selectedYear, selectedMonth, 0))}`;
  const contractStartLabel = selectedUser?.Contract?.startDate
    ? formatDate(selectedUser.Contract.startDate)
    : "-";
  const contractTypeLabel =
    selectedUser?.ContractType?.title ??
    selectedUser?.Contract?.ContractType?.title ??
    "-";

  if (status === "authenticated" && !payrollAccess.canViewSensitive) {
    return (
      <main className={RH_PAGE}>
        <div className={RH_CONTAINER}>
          <div className={`${RH_CARD} mx-auto max-w-lg p-8 text-center`}>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFAB02]/10 text-[#d18c00]">
              <FontAwesomeIcon icon={faLock} className="text-xl" />
            </div>
            <h1 className="mt-5 text-lg font-extrabold text-slate-900 dark:text-white">
              Bulletin de paie restreint
            </h1>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Les rémunérations et charges sociales sont des données sensibles réservées aux super-administrateurs.
            </p>
          </div>
        </div>
      </main>
    );
  }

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
            width: 100% !important;
            background: #ffffff !important;
            color: #0f172a !important;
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
            color: #0f172a !important;
          }
          .print-inner {
            padding: 7px 0 !important;
          }
          .print-header {
            padding: 0 0 10px 0 !important;
          }
          .print-annex {
            padding: 0 !important;
            border-top: none !important;
            background: #ffffff !important;
          }
          .print-break-before {
            break-before: page;
            page-break-before: always;
          }
          .print-avoid-break {
            break-inside: avoid;
            page-break-inside: avoid;
          }
          .print-page table {
            min-width: 0 !important;
            width: 100% !important;
            border-collapse: collapse !important;
            font-size: 10px !important;
          }
          .print-page thead {
            display: table-header-group;
          }
          .print-page tr {
            break-inside: avoid;
            page-break-inside: avoid;
          }
          .print-page th,
          .print-page td {
            padding: 5px 7px !important;
          }
          .print-page img {
            max-width: 100%;
          }
          .print-page .overflow-x-auto {
            overflow: visible !important;
          }
          @page {
            size: A4 portrait;
            margin: 11mm 12mm;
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
                value={totalSalary}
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
          <div className="no-print rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300">
            <FontAwesomeIcon icon={faInfoCircle} className="mr-2" />
            {error}
          </div>
        )}

        {!selectedUser ? (
          <div className={`${RH_CARD} no-print p-10 text-center`}>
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
                value={totalSalary}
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

            <article className="print-page overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-[0_10px_35px_rgba(16,36,62,0.08)]">
              <div className="flex h-1.5 w-full">
                <div className="w-1/3 bg-[#359ADE]" />
                <div className="w-1/3 bg-[#FFAB02]" />
                <div className="w-1/3 bg-[#359ADE]/40" />
              </div>

              <div className="print-header flex flex-col justify-between gap-6 border-b-2 border-[#10243E] p-6 sm:flex-row sm:items-start sm:p-7">
                <div className="flex min-w-0 items-start gap-4">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 text-[#359ADE]">
                    {enterprise?.logo ? (
                      <img
                        src={`${providers.ImageUrl}/${enterprise.logo}`}
                        alt={enterprise.name ?? "Entreprise"}
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <FontAwesomeIcon icon={faBuilding} className="text-2xl" />
                    )}
                  </div>
                  <div className="min-w-0 text-xs text-slate-600">
                    <h2 className="text-xl font-extrabold leading-tight text-[#10243E]">
                      {enterprise?.name ?? "Entreprise"}
                    </h2>
                    {(enterprise?.legalForm || enterprise?.activityDomain) && (
                      <p className="mt-1 font-medium text-slate-700">
                        {[enterprise?.legalForm, enterprise?.activityDomain]
                          .filter(Boolean)
                          .join(" - ")}
                      </p>
                    )}
                    <div className="mt-2 space-y-0.5">
                      {enterprise?.address && <p>{enterprise.address}</p>}
                      {(enterprise?.phone || enterprise?.email) && (
                        <p>
                          {enterprise?.phone}
                          {enterprise?.phone && enterprise?.email ? " - " : ""}
                          {enterprise?.email}
                        </p>
                      )}
                      {(enterprise?.rccm || enterprise?.nui) && (
                        <p className="font-semibold text-slate-700">
                          {enterprise?.rccm ? `RCCM : ${enterprise.rccm}` : ""}
                          {enterprise?.rccm && enterprise?.nui ? "  |  " : ""}
                          {enterprise?.nui ? `NUI : ${enterprise.nui}` : ""}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="shrink-0 text-left sm:min-w-[230px] sm:text-right">
                  <div className="inline-block rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-left">
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#359ADE]">
                      Paie mensuelle
                    </p>
                    <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-[#10243E]">
                      BULLETIN DE PAIE
                    </h1>
                    <p className="mt-2 text-base font-extrabold text-[#10243E]">{periodLabel}</p>
                    <p className="mt-0.5 text-xs font-medium text-slate-600">{periodRangeLabel}</p>
                    <div className="mt-2 border-t border-slate-200 pt-2 text-[11px] text-slate-500">
                      <p>
                        N° bulletin :{" "}
                        <span className="font-semibold text-slate-800">
                          BP-{String(selectedUser.id).padStart(4, "0")}-{selectedYear}
                          {String(selectedMonth).padStart(2, "0")}
                        </span>
                      </p>
                      <p>
                        Devise : <span className="font-semibold text-slate-800">{PAYSLIP_CURRENCY}</span>
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="print-inner grid gap-4 p-6 sm:grid-cols-2 sm:p-7">
                <div className="print-avoid-break overflow-hidden rounded-xl border border-slate-200">
                  <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-[11px] font-extrabold uppercase tracking-wider text-[#10243E]">
                    Employeur
                  </div>
                  <dl className="divide-y divide-slate-100 px-4 py-1 text-xs">
                    <div className="flex justify-between gap-4 py-2">
                      <dt className="text-slate-500">Raison sociale</dt>
                      <dd className="text-right font-semibold text-slate-900">
                        {enterprise?.name || "-"}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4 py-2">
                      <dt className="text-slate-500">Adresse</dt>
                      <dd className="text-right font-semibold text-slate-900">
                        {enterprise?.address || "-"}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4 py-2">
                      <dt className="text-slate-500">RCCM</dt>
                      <dd className="text-right font-semibold text-slate-900">
                        {enterprise?.rccm || "-"}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4 py-2">
                      <dt className="text-slate-500">NUI / NIF</dt>
                      <dd className="text-right font-semibold text-slate-900">
                        {enterprise?.nui || "-"}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4 py-2">
                      <dt className="text-slate-500">Forme juridique</dt>
                      <dd className="text-right font-semibold text-slate-900">
                        {enterprise?.legalForm || "-"}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="print-avoid-break overflow-hidden rounded-xl border border-slate-200">
                  <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-[11px] font-extrabold uppercase tracking-wider text-[#10243E]">
                    Salarié
                  </div>
                  <dl className="divide-y divide-slate-100 px-4 py-1 text-xs">
                    <div className="flex justify-between gap-4 py-2">
                      <dt className="text-slate-500">Nom et prénoms</dt>
                      <dd className="text-right font-semibold text-slate-900">{employeeName}</dd>
                    </div>
                    <div className="flex justify-between gap-4 py-2">
                      <dt className="text-slate-500">Matricule</dt>
                      <dd className="text-right font-semibold text-slate-900">
                        EMP-{String(selectedUser.id).padStart(4, "0")}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4 py-2">
                      <dt className="text-slate-500">Poste</dt>
                      <dd className="text-right font-semibold text-slate-900">{postTitle}</dd>
                    </div>
                    <div className="flex justify-between gap-4 py-2">
                      <dt className="shrink-0 text-slate-500">Département</dt>
                      <dd className="text-right font-semibold text-slate-900">
                        {selectedUser.DepartmentPost?.name ?? "-"}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4 py-2">
                      <dt className="shrink-0 text-slate-500">Type de contrat</dt>
                      <dd className="text-right font-semibold text-slate-900">
                        {contractTypeLabel}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4 py-2">
                      <dt className="text-slate-500">Début de contrat</dt>
                      <dd className="text-right font-semibold text-slate-900">{contractStartLabel}</dd>
                    </div>
                  </dl>
                </div>
              </div>

              <div className="print-inner px-6 sm:px-7">
                <div className="print-avoid-break grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 text-center sm:grid-cols-6">
                  <div className="bg-white px-2 py-2.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                      Jours ouvrés
                    </p>
                    <p className="mt-1 text-sm font-extrabold text-[#10243E]">{payslip.workingDays}</p>
                  </div>
                  <div className="bg-white px-2 py-2.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                      Jours présents
                    </p>
                    <p className="mt-1 text-sm font-extrabold text-[#10243E]">{payslip.presentDays}</p>
                  </div>
                  <div className="bg-white px-2 py-2.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                      Retards
                    </p>
                    <p className="mt-1 text-sm font-extrabold text-[#10243E]">{payslip.lateDays}</p>
                  </div>
                  <div className="bg-white px-2 py-2.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                      Absences
                    </p>
                    <p className="mt-1 text-sm font-extrabold text-[#10243E]">{payslip.absentDays}</p>
                  </div>
                  <div className="bg-white px-2 py-2.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                      Départs anticipés
                    </p>
                    <p className="mt-1 text-sm font-extrabold text-[#10243E]">
                      {payslip.earlyDepartureDays}
                    </p>
                  </div>
                  <div className="bg-white px-2 py-2.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                      Congés validés
                    </p>
                    <p className="mt-1 text-sm font-extrabold text-[#10243E]">
                      {payslip.approvedLeaveDays} j
                    </p>
                  </div>
                </div>
              </div>

              <div className="print-inner px-6 sm:px-7">
                <div className="print-avoid-break overflow-hidden rounded-xl border border-slate-300">
                  <div className="flex items-center justify-between bg-slate-50 px-4 py-2 text-[11px]">
                    <span className="font-extrabold uppercase tracking-wider text-[#10243E]">
                      Rubriques de paie
                    </span>
                    <span className="text-slate-500">Montants en {PAYSLIP_CURRENCY}</span>
                  </div>
                  <table className="w-full border-collapse text-left text-xs">
                    <thead className="bg-[#10243E] text-white">
                      <tr>
                        <th className="px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider">
                          Rubrique
                        </th>
                        <th className="px-3 py-2.5 text-right text-[10px] font-bold uppercase tracking-wider">
                          Base
                        </th>
                        <th className="px-3 py-2.5 text-right text-[10px] font-bold uppercase tracking-wider">
                          Taux
                        </th>
                        <th className="px-3 py-2.5 text-right text-[10px] font-bold uppercase tracking-wider">
                          Gains
                        </th>
                        <th className="px-3 py-2.5 text-right text-[10px] font-bold uppercase tracking-wider">
                          Retenues
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-slate-800">
                      <tr className="bg-[#359ADE]/10">
                        <td
                          colSpan={5}
                          className="px-3 py-2 text-[10px] font-extrabold uppercase tracking-wider text-[#10243E]"
                        >
                          Gains
                        </td>
                      </tr>
                      <tr>
                        <td className="px-3 py-2.5 font-semibold text-slate-900">
                          Salaire brut mensuel
                        </td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{payslip.workingDays} j</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">
                          {formatNumber(payslip.dailySalary)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-slate-900">
                          {formatNumber(payslip.grossSalary)}
                        </td>
                        <td className="px-3 py-2.5 text-right text-slate-400">-</td>
                      </tr>

                      <tr className="bg-rose-50/70">
                        <td
                          colSpan={5}
                          className="px-3 py-2 text-[10px] font-extrabold uppercase tracking-wider text-rose-800"
                        >
                          Retenues
                        </td>
                      </tr>
                      <tr>
                        <td className="px-3 py-2.5 font-medium text-slate-900">Retards</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{payslip.lateDays} j</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">10 à 50 %</td>
                        <td className="px-3 py-2.5 text-right text-slate-400">-</td>
                        <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-rose-700">
                          {payslip.lateDeduction > 0 ? formatNumber(payslip.lateDeduction) : "-"}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-3 py-2.5 font-medium text-slate-900">Absences</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{payslip.absentDays} j</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">100 %</td>
                        <td className="px-3 py-2.5 text-right text-slate-400">-</td>
                        <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-rose-700">
                          {payslip.absenceDeduction > 0
                            ? formatNumber(payslip.absenceDeduction)
                            : "-"}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-3 py-2.5 font-medium text-slate-900">
                          Départs anticipés
                        </td>
                        <td className="px-3 py-2.5 text-right tabular-nums">
                          {payslip.earlyDepartureDays} j
                        </td>
                        <td className="px-3 py-2.5 text-right tabular-nums">10 %</td>
                        <td className="px-3 py-2.5 text-right text-slate-400">-</td>
                        <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-rose-700">
                          {payslip.earlyDeduction > 0 ? formatNumber(payslip.earlyDeduction) : "-"}
                        </td>
                      </tr>

                      <tr className="border-t-2 border-slate-300 bg-slate-100 font-extrabold text-[#10243E]">
                        <td className="px-3 py-2.5 uppercase" colSpan={3}>
                          Totaux
                        </td>
                        <td className="px-3 py-2.5 text-right tabular-nums">
                          {formatNumber(payslip.grossSalary)}
                        </td>
                        <td className="px-3 py-2.5 text-right tabular-nums text-rose-700">
                          {formatNumber(payslip.totalDeduction)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="print-inner print-avoid-break grid items-stretch gap-4 px-6 sm:grid-cols-2 sm:px-7">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs text-slate-600">
                  <p className="font-bold uppercase tracking-wider text-[#10243E]">
                    Récapitulatif de la période
                  </p>
                  <dl className="mt-3 space-y-1.5">
                    <div className="flex justify-between gap-3">
                      <dt>Salaire journalier de référence</dt>
                      <dd className="font-semibold text-slate-900">
                        {formatAmount(payslip.dailySalary)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt>Total des gains (brut)</dt>
                      <dd className="font-semibold text-slate-900">
                        {formatAmount(payslip.grossSalary)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt>Total des retenues d’assiduité</dt>
                      <dd className="font-semibold text-rose-700">
                        -{formatAmount(payslip.totalDeduction)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt>Congés approuvés</dt>
                      <dd className="font-semibold text-slate-900">
                        {payslip.approvedLeaveDays} jour(s)
                      </dd>
                    </div>
                    {socialCharges && (
                      <>
                        <div className="mt-2 border-t border-slate-200 pt-2 text-[10px] font-bold uppercase tracking-wider text-[#359ADE]">
                          Charges sociales (dossier paie)
                        </div>
                        <div className="flex justify-between gap-3">
                          <dt>CNSS part salariale</dt>
                          <dd className="font-semibold text-rose-700">-{formatAmount(socialCharges.employeeCnss)}</dd>
                        </div>
                        <div className="flex justify-between gap-3">
                          <dt>CFP salariale / patronale</dt>
                          <dd className="font-semibold text-rose-700">
                            -{formatAmount(socialCharges.cfpEmployee)} / +{formatAmount(socialCharges.cfp)}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-3">
                          <dt>ITS / IRPP & RPP / retenue légale</dt>
                          <dd className="font-semibold text-rose-700">
                            -{formatAmount(socialCharges.its + socialCharges.rpp + socialCharges.legalDeduction)}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-3">
                          <dt>CNSS part patronale & contribution employeur</dt>
                          <dd className="font-semibold text-slate-900">
                            {formatAmount(socialCharges.employerCnss + socialCharges.employerContribution)}
                          </dd>
                        </div>
                        {(socialCharges.adjustmentsTotal !== 0 || socialCharges.roundingDelta !== 0) && (
                          <div className="flex justify-between gap-3">
                            <dt>Régularisations & arrondi</dt>
                            <dd className="font-semibold text-slate-900">
                              {formatAmount(socialCharges.adjustmentsTotal + socialCharges.roundingDelta)}
                            </dd>
                          </div>
                        )}
                        {payrollBreakdown && (
                          <>
                            <div className="flex justify-between gap-3">
                              <dt>Base imposable / assiettes CNSS · CFP</dt>
                              <dd className="font-semibold text-slate-900">
                                {formatAmount(payrollBreakdown.taxableBase)} / {formatAmount(payrollBreakdown.socialBases.cnss)} ·{" "}
                                {formatAmount(payrollBreakdown.socialBases.cfp)}
                              </dd>
                            </div>
                            <div className="flex justify-between gap-3">
                              <dt>Éléments exonérés du brut</dt>
                              <dd className="font-semibold text-slate-900">
                                {formatAmount(payrollBreakdown.exemptEarnings)}
                              </dd>
                            </div>
                          </>
                        )}
                      </>
                    )}
                    {approvedVariable && variableImpact && (
                      <>
                        <div className="mt-2 border-t border-slate-200 pt-2 text-[10px] font-bold uppercase tracking-wider text-[#359ADE]">
                          Variables du mois approuvées
                        </div>
                        <div className="flex justify-between gap-3">
                          <dt>Heures supplémentaires ({approvedVariable.overtimeHours} h)</dt>
                          <dd className="font-semibold text-slate-900">{formatAmount(variableImpact.overtimePay)}</dd>
                        </div>
                        <div className="flex justify-between gap-3">
                          <dt>Prime / commission & avantage en nature</dt>
                          <dd className="font-semibold text-slate-900">
                            {formatAmount(approvedVariable.primeCommission + approvedVariable.avantageEnNature)}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-3">
                          <dt>Remboursement</dt>
                          <dd className="font-semibold text-slate-900">
                            {formatAmount(approvedVariable.remboursement)}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-3">
                          <dt>Éléments exonérés / Avances</dt>
                          <dd className="font-semibold text-slate-900">
                            +{formatAmount(approvedVariable.exemptElements)} / -
                            {formatAmount(approvedVariable.advances)}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-3">
                          <dt>Présences / absences</dt>
                          <dd className="font-semibold text-slate-900">
                            {approvedVariable.presentDays} j / {approvedVariable.absentDays} j
                          </dd>
                        </div>
                      </>
                    )}
                  </dl>
                </div>

                <div className="flex flex-col justify-between overflow-hidden rounded-xl bg-[#10243E] p-5 text-white">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-extrabold uppercase tracking-[0.18em] text-white/85">
                      Net à payer
                    </span>
                    <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-bold text-[#FFAB02]">
                      {PAYSLIP_CURRENCY}
                    </span>
                  </div>
                  <p className="mt-3 text-3xl font-extrabold tracking-tight tabular-nums text-[#FFAB02]">
                    {formatAmount(totalSalary)}
                  </p>
                  <p className="mt-3 text-[11px] leading-relaxed text-slate-300">
                    Montant net calculé sur les soldes journaliers des présences enregistrées sur la
                    période, arrondi à l’unité {PAYSLIP_CURRENCY}.
                  </p>
                </div>
              </div>

              {payrollBreakdown && (
                <div className="px-6 pt-4 sm:px-7">
                  <button
                    type="button"
                    onClick={() => setShowBreakdown((previous) => !previous)}
                    className="text-[11px] font-bold text-[#359ADE] hover:underline dark:text-[#8ccfff]"
                  >
                    {showBreakdown ? "Masquer le calcul de base détaillé" : "Afficher le calcul de base détaillé"}
                  </button>
                  {showBreakdown && (
                    <div className="mt-3">
                      <PayrollBreakdownPanel breakdown={payrollBreakdown} access={payrollAccess} compact />
                      <div className="mt-4">
                        <PayrollRegulatoryPanel breakdown={payrollBreakdown} access={payrollAccess} compact />
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="print-inner print-avoid-break px-6 pt-4 sm:px-7">
                <p className="text-center text-[11px] font-medium italic text-slate-600">
                  Pour rappel, ce bulletin de paie doit être conservé.
                </p>
                <div className="mt-4 grid grid-cols-2 gap-6">
                  <div className="rounded-xl border border-slate-200 p-3.5">
                    <p className="text-xs font-extrabold text-[#10243E]">L’employeur</p>
                    <p className="mt-0.5 text-[10px] text-slate-500">
                      Date, cachet et signature de l’entreprise
                    </p>
                    <div className="mt-2 h-16 rounded-lg border border-dashed border-slate-200 bg-slate-50/40" />
                  </div>
                  <div className="rounded-xl border border-slate-200 p-3.5">
                    <p className="text-xs font-extrabold text-[#10243E]">Le salarié</p>
                    <p className="mt-0.5 text-[10px] text-slate-500">
                      Signature précédée de « Lu et approuvé »
                    </p>
                    <div className="mt-2 h-16 rounded-lg border border-dashed border-slate-200 bg-slate-50/40" />
                  </div>
                </div>
                <p className="mt-4 border-t border-slate-200 pt-3 text-center text-[11px] text-slate-400">
                  Bulletin généré par LRCSheet - {formatDate(new Date().toISOString())}
                </p>
              </div>

              <div className="print-annex print-break-before border-t border-slate-200 bg-slate-50/40 px-6 py-6 sm:px-7">
                <div className="print-avoid-break flex flex-wrap items-end justify-between gap-3 border-b-2 border-[#10243E] pb-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#359ADE]">
                      Annexe au bulletin
                    </p>
                    <h3 className="mt-1 text-base font-extrabold text-[#10243E]">
                      Relevé détaillé de présence — {periodLabel}
                    </h3>
                  </div>
                  <p className="text-xs font-semibold text-slate-600">
                    {employeeName} ({postTitle})
                  </p>
                </div>

                <div className="mt-4 w-full min-w-0 max-w-full overflow-x-auto rounded-xl border border-slate-200 bg-white">
                  <table className="w-full border-collapse text-left text-xs text-slate-700">
                    <thead className="bg-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-600">
                      <tr>
                        <th className="px-3 py-2.5">Date</th>
                        <th className="px-3 py-2.5">Statut</th>
                        <th className="px-3 py-2.5 text-center">Arrivée</th>
                        <th className="px-3 py-2.5 text-center">Départ</th>
                        <th className="px-3 py-2.5 text-right">Salaire journalier</th>
                        <th className="px-3 py-2.5 text-right">Retenue</th>
                        <th className="px-3 py-2.5 text-right">Solde</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {payslipLines.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-4 py-8 text-center text-xs text-slate-500">
                            Aucune présence enregistrée sur la période.
                          </td>
                        </tr>
                      ) : (
                        payslipLines.map((line) => (
                          <tr key={line.id}>
                            <td className="whitespace-nowrap px-3 py-2 font-semibold text-slate-900">
                              {formatDate(line.date)}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2">
                              <span
                                className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusBadgeClass(
                                  line.status
                                )}`}
                              >
                                {line.status}
                              </span>
                            </td>
                            <td className="whitespace-nowrap px-3 py-2 text-center tabular-nums">
                              {line.arrivalTime}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2 text-center tabular-nums">
                              {line.departureTime}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">
                              {formatAmount(line.dailySalary)}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums text-rose-700">
                              {line.deductionAmount > 0
                                ? `-${formatAmount(line.deductionAmount)}`
                                : "-"}
                              <span className="ml-1 text-[10px] text-slate-500">
                                ({line.deductionPercent} %)
                              </span>
                            </td>
                            <td className="whitespace-nowrap px-3 py-2 text-right font-semibold tabular-nums text-emerald-700">
                              {formatAmount(line.netDailySalary)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                    {payslipLines.length > 0 && (
                      <tfoot className="bg-slate-50 font-bold text-[#10243E]">
                        <tr className="border-t-2 border-slate-200">
                          <td colSpan={5} className="px-3 py-2.5 text-right uppercase">
                            Cumul des journées enregistrées
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-rose-700">
                            -{formatAmount(payslip.totalDeduction)}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-emerald-700">
                            {formatAmount(totalSalary)}
                          </td>
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div>

                <div className="print-avoid-break mt-6">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#10243E]">
                    Congés approuvés sur la période ({periodLeaves.length})
                  </h4>
                  {periodLeaves.length === 0 ? (
                    <p className="mt-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-500">
                      Aucun congé approuvé ne chevauche la période du bulletin.
                    </p>
                  ) : (
                    <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-white">
                      <table className="w-full border-collapse text-left text-xs text-slate-700">
                        <thead className="bg-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-600">
                          <tr>
                            <th className="px-3 py-2">Type de congé</th>
                            <th className="px-3 py-2">Du</th>
                            <th className="px-3 py-2">Au</th>
                            <th className="px-3 py-2 text-right">Jours sur la période</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {periodLeaves.map((leave) => (
                            <tr key={leave.id}>
                              <td className="px-3 py-2 font-semibold text-slate-900">
                                {leave.LeaveType?.title ?? "Congé"}
                              </td>
                              <td className="px-3 py-2">{formatDate(leave.startDate)}</td>
                              <td className="px-3 py-2">{formatDate(leave.endDate)}</td>
                              <td className="px-3 py-2 text-right font-semibold tabular-nums">
                                {getLeaveOverlapDays(leave, selectedMonth - 1, selectedYear)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <p className="mt-6 border-t border-slate-200 pt-3 text-center text-[11px] text-slate-400">
                  Bulletin généré par LRCSheet - {formatDate(new Date().toISOString())}
                </p>
              </div>
            </article>
          </>
        )}
      </div>
    </main>
  );
}

