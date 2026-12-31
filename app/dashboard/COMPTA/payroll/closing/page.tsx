"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBuilding,
  faCalendarDays,
  faCheckCircle,
  faCircleExclamation,
  faFileDownload,
  faFileInvoice,
  faLandmark,
  faLock,
  faMoneyBillWave,
  faPrint,
  faReceipt,
  faScaleBalanced,
  faShieldAlt,
  faTriangleExclamation,
  faUpload,
  faUsers,
  faWallet,
} from "@fortawesome/free-solid-svg-icons";

import { providers, REQUIRED_ADMIN_ROLES } from "@/index";
import {
  RH_BTN_PRIMARY,
  RH_BTN_SECONDARY,
  RH_CARD,
  RH_CONTAINER,
  RH_FIELD_BASE,
  RH_PAGE,
  RH_SELECT_BASE,
  RHSectionTitle,
  RHStatCard,
  RHHero,
  RHAsideStat,
  RHPill,
} from "@/app/dashboard/ADMIN/_ui";
import { useToast } from "@/components/toast";
import {
  PAYSLIP_MONTHS,
  computeAttendanceDeductionForMonth,
} from "@/app/dashboard/COMPTA/salary/details/hook/index";
import { getPayrollAccess, maskPayrollValue } from "@/lib/payroll-access";
import { fetchPayrollDossiers, fetchPayrollVariables } from "@/lib/payroll-api";
import {
  buildAccountingVentilation,
  buildOfficialDeclarations,
  buildPayrollState,
  buildQuittances,
  getPayrollPeriodLabel,
  parseBankStatementCSV,
  reconcileBank,
  serializeBankReconciliationCSV,
  serializeClosingReportCSV,
  serializeDeclarationCSV,
  serializePayrollStateCSV,
  serializeQuittancesCSV,
  serializeVentilationCSV,
} from "@/lib/payroll-closing";
import { PAYROLL_CURRENCY, formatPayrollAmount } from "@/lib/payroll";
import type {
  AttendanceListDto,
  AttendancesResponseDto,
  SalariesResponseDto,
  Salary,
  User,
  UsersResponseDto,
} from "@/types/global";
import type {
  PayrollBankTransaction,
  PayrollClosingRecord,
  PayrollDossier,
  PayrollMonthVariable,
} from "@/types/payroll";

type ClosingTab =
  | "STATE"
  | "DECLARATIONS"
  | "QUITTANCES"
  | "VENTILATION"
  | "BANK"
  | "CLOSING";

type LoadedData = {
  users: User[];
  salaries: Salary[];
  attendances: AttendanceListDto[];
  dossiers: PayrollDossier[];
  variables: PayrollMonthVariable[];
};

const EMPTY_DATA: LoadedData = {
  users: [],
  salaries: [],
  attendances: [],
  dossiers: [],
  variables: [],
};

const formatNumber = (value: number) =>
  new Intl.NumberFormat("fr-FR").format(Number.isFinite(value) ? value : 0);

const formatSigned = (value: number) =>
  `${value < 0 ? "-" : ""}${formatNumber(Math.abs(value))} ${PAYROLL_CURRENCY}`;

const formatDate = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("fr-FR");
};

const pad = (value: number) => String(value).padStart(2, "0");

const downloadCSV = (content: string, filename: string) => {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const tabs: { id: ClosingTab; label: string; icon: typeof faReceipt }[] = [
  { id: "STATE", label: "État de paie", icon: faUsers },
  { id: "DECLARATIONS", label: "Déclarations", icon: faLandmark },
  { id: "QUITTANCES", label: "Quittances", icon: faReceipt },
  { id: "VENTILATION", label: "Ventilation", icon: faScaleBalanced },
  { id: "BANK", label: "Rapprochement", icon: faWallet },
  { id: "CLOSING", label: "Clôture", icon: faCheckCircle },
];

const statusTone = (status: string): "emerald" | "orange" | "rose" => {
  if (status === "CONFORME") return "emerald";
  if (status === "ECART") return "orange";
  return "rose";
};

export default function PayrollClosingPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const { success: toastSuccess, error: toastError } = useToast();

  const sessionUser = session?.user as
    | { adminRole?: string; EnterpriseId?: number; MainEnterpriseId?: number; email?: string; name?: string; username?: string }
    | undefined;
  const adminRole = String(sessionUser?.adminRole ?? "");
  const access = useMemo(() => getPayrollAccess(adminRole), [adminRole]);
  const enterpriseId = Number(sessionUser?.EnterpriseId ?? 0);
  const mainEnterpriseId = Number(sessionUser?.MainEnterpriseId ?? enterpriseId);

  const now = useMemo(() => new Date(), []);
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [activeTab, setActiveTab] = useState<ClosingTab>("STATE");
  const [data, setData] = useState<LoadedData>(EMPTY_DATA);
  const [loading, setLoading] = useState(true);
  const [bankText, setBankText] = useState("");
  const [bankTransactions, setBankTransactions] = useState<PayrollBankTransaction[]>([]);
  const [closingNote, setClosingNote] = useState("");
  const [closings, setClosings] = useState<Record<string, PayrollClosingRecord>>({});

  useEffect(() => {
    if (status === "authenticated" && !REQUIRED_ADMIN_ROLES.includes(adminRole)) {
      router.replace("/home");
    }
  }, [status, adminRole, router]);

  const loadData = useCallback(async () => {
    if (status !== "authenticated" || !access.canViewSensitive) return;
    setLoading(true);
    try {
      const [usersResponse, salariesResponse, attendancesResponse, dossiers, variables] =
        await Promise.all([
          providers.API.getAll<UsersResponseDto>(providers.APIUrl, "users", null),
          providers.API.getAll<SalariesResponseDto>(providers.APIUrl, "salaries", null),
          providers.API.getAll<AttendancesResponseDto>(providers.APIUrl, "attendances", null),
          fetchPayrollDossiers(),
          fetchPayrollVariables(),
        ]);

      const isPlatform =
        adminRole.toUpperCase().replace(/[\s-]+/g, "_") === "SUPER_ADMIN_PLATFORM";
      const rawUsers = usersResponse.data || [];
      const scopedUsers = isPlatform
        ? rawUsers
        : rawUsers.filter(
            (user) =>
              user.EnterpriseId === enterpriseId ||
              user.Enterprise?.MainEnterpriseId === mainEnterpriseId
          );
      const allowedUserIds = new Set(scopedUsers.map((user) => user.id));

      setData({
        users: scopedUsers,
        salaries: salariesResponse.data || [],
        attendances: (attendancesResponse.data || []).filter((attendance) =>
          allowedUserIds.has(attendance.UserId)
        ),
        dossiers: dossiers.filter((dossier) => allowedUserIds.has(dossier.UserId)),
        variables: variables.filter((variable) => allowedUserIds.has(variable.UserId)),
      });
    } catch (error) {
      toastError(
        "Erreur de chargement",
        error instanceof Error ? error.message : "Impossible de charger les données de paie"
      );
    } finally {
      setLoading(false);
    }
  }, [status, access.canViewSensitive, adminRole, enterpriseId, mainEnterpriseId, toastError]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    setBankText("");
    setBankTransactions([]);
  }, [month, year]);

  const period = useMemo(() => ({ month, year }), [month, year]);
  const periodLabel = getPayrollPeriodLabel(month, year);

  const employeeMap = useMemo(() => {
    const employees: Record<number, { name: string; post: string }> = {};
    for (const user of data.users) {
      employees[user.id] = {
        name: `${user.lastname ?? ""} ${user.firstname ?? ""}`.trim() || `Employé ${user.id}`,
        post: user.Post?.title ?? "-",
      };
    }
    return employees;
  }, [data.users]);

  const salaryByUserId = useMemo(() => {
    const salariesById = new Map(data.salaries.map((salary) => [salary.id, salary]));
    return new Map(
      data.users.map((user) => {
        const salaryId = Number(user.SalaryId ?? user.Salary?.id ?? 0);
        return [user.id, salariesById.get(salaryId) ?? null];
      })
    );
  }, [data.users, data.salaries]);

  const attendanceDeductions = useMemo(() => {
    const result: Record<number, number> = {};
    for (const dossier of data.dossiers) {
      const dailySalary = Number(salaryByUserId.get(dossier.UserId)?.dailySalary ?? 0);
      result[dossier.UserId] = computeAttendanceDeductionForMonth(
        data.attendances,
        dossier.UserId,
        month,
        year,
        dailySalary
      );
    }
    return result;
  }, [data.dossiers, data.attendances, salaryByUserId, month, year]);

  const state = useMemo(
    () =>
      buildPayrollState({
        period,
        dossiers: data.dossiers,
        variables: data.variables,
        attendanceDeductions,
        employees: employeeMap,
      }),
    [period, data.dossiers, data.variables, attendanceDeductions, employeeMap]
  );

  const declarations = useMemo(() => buildOfficialDeclarations(state), [state]);
  const quittances = useMemo(() => buildQuittances(state, declarations), [state, declarations]);
  const ventilation = useMemo(() => buildAccountingVentilation(state), [state]);
  const reconciliation = useMemo(
    () => reconcileBank(state, bankTransactions),
    [state, bankTransactions]
  );

  const closingKey = `${enterpriseId || "all"}-${year}-${pad(month)}`;
  const closing = closings[closingKey] ?? null;
  const enterprise = data.users.find((user) => user.Enterprise)?.Enterprise;

  const canExport = access.canExportSensitive;

  const analyzeBankStatement = useCallback(() => {
    const parsed = parseBankStatementCSV(bankText);
    setBankTransactions(parsed);
    if (parsed.length === 0) {
      toastError(
        "Relevé non reconnu",
        "Vérifier que le fichier contient une colonne Date et une colonne Montant."
      );
      return;
    }
    toastSuccess("Relevé analysé", `${parsed.length} transaction(s) détectée(s).`);
  }, [bankText, toastSuccess, toastError]);

  const handleBankFile = useCallback(async (file: File | null) => {
    if (!file) return;
    const content = await file.text();
    setBankText(content);
    const parsed = parseBankStatementCSV(content);
    setBankTransactions(parsed);
    if (parsed.length === 0) {
      toastError(
        "Relevé non reconnu",
        "Le fichier doit contenir une colonne Date et une colonne Montant."
      );
    } else {
      toastSuccess("Relevé importé", `${parsed.length} transaction(s) détectée(s).`);
    }
  }, [toastSuccess, toastError]);

  const closePeriod = useCallback(() => {
    if (!access.canEdit || !ventilation.balanced || closing) return;
    const actor =
      String(sessionUser?.email ?? sessionUser?.name ?? sessionUser?.username ?? "").trim() ||
      "Administrateur";
    setClosings((previous) => ({
      ...previous,
      [closingKey]: {
        reference: `CL-${year}${pad(month)}`,
        period: { month, year },
        actor,
        actorRole: adminRole || "ADMIN",
        at: new Date().toISOString(),
        note: closingNote.trim() || "Clôture documentaire de la période",
        totals: state.totals,
      },
    }));
    toastSuccess(
      "Clôture documentaire enregistrée",
      "Aucun paiement, aucune transmission ni écriture comptable n'a été exécuté."
    );
  }, [access.canEdit, ventilation.balanced, closing, sessionUser, closingKey, year, month, adminRole, closingNote, state.totals, toastSuccess]);

  if (status === "authenticated" && !access.canViewSensitive) {
    return (
      <main className={RH_PAGE}>
        <div className={RH_CONTAINER}>
          <div className={`${RH_CARD} mx-auto max-w-lg p-8 text-center`}>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFAB02]/10 text-[#d18c00]">
              <FontAwesomeIcon icon={faLock} className="text-xl" />
            </div>
            <h1 className="mt-5 text-lg font-extrabold text-slate-900 dark:text-white">
              Déclaration & clôture restreintes
            </h1>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Les états de paie, déclarations et rapprochements bancaires sont réservés aux super-administrateurs.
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
            <div className="h-10 w-72 animate-pulse rounded-lg bg-slate-200 dark:bg-white/[0.07]" />
            <div className="mt-4 h-4 w-96 max-w-full animate-pulse rounded-lg bg-slate-200 dark:bg-white/[0.07]" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className={`${RH_CARD} p-5`}>
                <div className="h-4 w-24 animate-pulse rounded-lg bg-slate-200 dark:bg-white/[0.07]" />
                <div className="mt-4 h-8 w-32 animate-pulse rounded-lg bg-slate-200 dark:bg-white/[0.07]" />
              </div>
            ))}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className={`${RH_PAGE} w-full max-w-full print:min-h-0 print:overflow-visible print:bg-white print:p-0`}>
      <div className={RH_CONTAINER}>
        <RHHero
          label="Comptabilité / Paie"
          title="Déclaration & clôture de paie"
          description="État nominatif, déclarations CNSS / CFP / DGI, quittances, ventilation SYSCOHADA et rapprochement bancaire."
          icon={faReceipt}
          chips={[
            { label: periodLabel, icon: faCalendarDays, tone: "blue" },
            { label: "Documents prêts à déposer", icon: faLandmark, tone: "orange" },
          ]}
          aside={
            <RHAsideStat
              label="Net à payer"
              value={formatNumber(state.totals.netToPay)}
              caption={`${PAYROLL_CURRENCY} · ${state.totals.headcount} salarié(s)`}
              icon={faMoneyBillWave}
            />
          }
        />

        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200">
          <FontAwesomeIcon icon={faShieldAlt} className="mt-0.5 shrink-0 text-sm" />
          <p>
            <strong>Aucune action automatique :</strong> aucun paiement, aucune transmission aux organismes, aucun lettrage bancaire ni aucune écriture comptable n’est exécuté par cette page. Tous les exports sont à vérifier puis à déposer, régler ou comptabiliser manuellement.
          </p>
        </div>

        <section className="space-y-4">
          <RHSectionTitle
            eyebrow="Période"
            title={periodLabel}
            subtitle={`Du ${state.dates.periodStart} au ${state.dates.periodEnd} · Référence ${state.reference}`}
            aside={
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Mois"
                  className={`${RH_SELECT_BASE} h-10 w-40 pl-4`}
                  value={month}
                  onChange={(event) => setMonth(Number(event.target.value))}
                >
                  {PAYSLIP_MONTHS.map((label, index) => (
                    <option key={label} value={index + 1}>
                      {label}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Année"
                  className={`${RH_SELECT_BASE} h-10 w-28 pl-4`}
                  value={year}
                  onChange={(event) => setYear(Number(event.target.value))}
                >
                  {Array.from({ length: 7 }).map((_, index) => {
                    const option = now.getFullYear() - 3 + index;
                    return (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    );
                  })}
                </select>
                <button
                  type="button"
                  className={RH_BTN_SECONDARY}
                  onClick={() => window.print()}
                >
                  <FontAwesomeIcon icon={faPrint} /> Imprimer
                </button>
              </div>
            }
          />

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <RHStatCard
              label="Effectif payé"
              value={state.totals.headcount}
              icon={faUsers}
              tone="blue"
              caption="Dossiers actifs de la période"
            />
            <RHStatCard
              label="Brut total"
              value={state.totals.gross}
              icon={faMoneyBillWave}
              tone="orange"
              caption={PAYROLL_CURRENCY}
            />
            <RHStatCard
              label="Net à payer"
              value={state.totals.netToPay}
              icon={faWallet}
              tone="emerald"
              caption={`${PAYROLL_CURRENCY} · non décaissé`}
            />
            <RHStatCard
              label="Charges employeur"
              value={state.totals.totalEmployerCharges}
              icon={faBuilding}
              tone="blue"
              caption={PAYROLL_CURRENCY}
            />
          </div>
        </section>

        <div className="flex flex-wrap gap-2">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`${active ? RH_BTN_PRIMARY : RH_BTN_SECONDARY} h-10`}
              >
                <FontAwesomeIcon icon={tab.icon} /> {tab.label}
              </button>
            );
          })}
        </div>

        {activeTab === "STATE" && (
          <section className="space-y-4">
            <RHSectionTitle
              eyebrow="État nominatif"
              title="État de paie de la période"
              subtitle="Calculé depuis les dossiers, variables approuvées et retenues de présence · montants en FCFA."
              aside={
                <button
                  type="button"
                  className={RH_BTN_PRIMARY}
                  disabled={!canExport || state.rows.length === 0}
                  onClick={() =>
                    downloadCSV(serializePayrollStateCSV(state), `etat_paie_${state.reference}.csv`)
                  }
                >
                  <FontAwesomeIcon icon={faFileDownload} /> Exporter état de paie CSV
                </button>
              }
            />
            <div className={`${RH_CARD} w-full max-w-full min-w-0 overflow-hidden`}>
              <div className="max-h-[560px] w-full max-w-full overflow-auto">
                <table className="w-full min-w-[640px] border-collapse text-left text-xs text-slate-700 dark:text-slate-300">
                  <thead className="sticky top-0 z-10 bg-[#f8fafc] text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:bg-[#16233a] dark:text-slate-400">
                    <tr>
                      <th className="min-w-[170px] px-2.5 py-3">Collaborateur</th>
                      <th className="px-2.5 py-3 text-right">Brut</th>
                      <th className="hidden px-2.5 py-3 text-right xl:table-cell">Exonéré</th>
                      <th className="px-2.5 py-3 text-right">Net imposable</th>
                      <th className="hidden px-2.5 py-3 text-right 2xl:table-cell">CNSS S / P</th>
                      <th className="hidden px-2.5 py-3 text-right 2xl:table-cell">CFP S / P</th>
                      <th className="hidden px-2.5 py-3 text-right xl:table-cell">ITS</th>
                      <th className="px-2.5 py-3 text-right">Retenues S</th>
                      <th className="hidden px-2.5 py-3 text-right xl:table-cell">Avances</th>
                      <th className="hidden px-2.5 py-3 text-right xl:table-cell">Remb.</th>
                      <th className="px-2.5 py-3 text-right">Net à payer</th>
                      <th className="px-2.5 py-3 text-right">Coût employeur</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                    {state.rows.length === 0 ? (
                      <tr>
                        <td colSpan={12} className="px-4 py-10 text-center text-xs text-slate-500">
                          Aucun dossier de paie disponible pour cette période.
                        </td>
                      </tr>
                    ) : (
                      state.rows.map((row) => (
                        <tr key={row.UserId} className="hover:bg-[#359ADE]/[0.035]">
                          <td className="px-2.5 py-2.5">
                            <p className="font-semibold text-[#10243E] dark:text-white">{row.name}</p>
                            <p className="mt-0.5 text-[10px] text-slate-400">
                              {row.matricule} · {row.bulletinReference} · {row.post}
                            </p>
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2.5 text-right tabular-nums">{formatNumber(row.gross)}</td>
                          <td className="hidden whitespace-nowrap px-2.5 py-2.5 text-right tabular-nums xl:table-cell">{formatNumber(row.exemptEarnings)}</td>
                          <td className="whitespace-nowrap px-2.5 py-2.5 text-right tabular-nums">{formatNumber(row.taxableNet)}</td>
                          <td className="hidden whitespace-nowrap px-2.5 py-2.5 text-right tabular-nums 2xl:table-cell">
                            {formatNumber(row.employeeCnss)} / {formatNumber(row.employerCnss)}
                          </td>
                          <td className="hidden whitespace-nowrap px-2.5 py-2.5 text-right tabular-nums 2xl:table-cell">
                            {formatNumber(row.cfpEmployee)} / {formatNumber(row.cfpEmployer)}
                          </td>
                          <td className="hidden whitespace-nowrap px-2.5 py-2.5 text-right tabular-nums xl:table-cell">{formatNumber(row.its)}</td>
                          <td className="whitespace-nowrap px-2.5 py-2.5 text-right tabular-nums">
                            {formatNumber(row.totalEmployeeDeductions + row.advances)}
                          </td>
                          <td className="hidden whitespace-nowrap px-2.5 py-2.5 text-right tabular-nums xl:table-cell">{formatNumber(row.advances)}</td>
                          <td className="hidden whitespace-nowrap px-2.5 py-2.5 text-right tabular-nums xl:table-cell">{formatNumber(row.reimbursements)}</td>
                          <td className="whitespace-nowrap px-2.5 py-2.5 text-right font-bold tabular-nums text-emerald-700">
                            {formatNumber(row.netToPay)}
                          </td>
                          <td className="whitespace-nowrap px-2.5 py-2.5 text-right tabular-nums">{formatNumber(row.totalEmployerCost)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                  {state.rows.length > 0 && (
                    <tfoot className="bg-slate-50 font-bold text-[#10243E] dark:bg-white/[0.04] dark:text-white">
                      <tr className="border-t-2 border-slate-200 dark:border-white/10">
                        <td className="px-2.5 py-3 uppercase">Total ({state.totals.headcount} salarié(s))</td>
                        <td className="px-2.5 py-3 text-right tabular-nums">{formatNumber(state.totals.gross)}</td>
                        <td className="hidden px-2.5 py-3 text-right tabular-nums xl:table-cell">{formatNumber(state.totals.exemptEarnings)}</td>
                        <td className="px-2.5 py-3 text-right tabular-nums">{formatNumber(state.totals.taxableNet)}</td>
                        <td className="hidden px-2.5 py-3 text-right tabular-nums 2xl:table-cell">
                          {formatNumber(state.totals.employeeCnss)} / {formatNumber(state.totals.employerCnss)}
                        </td>
                        <td className="hidden px-2.5 py-3 text-right tabular-nums 2xl:table-cell">
                          {formatNumber(state.totals.cfpEmployee)} / {formatNumber(state.totals.cfpEmployer)}
                        </td>
                        <td className="hidden px-2.5 py-3 text-right tabular-nums xl:table-cell">{formatNumber(state.totals.its)}</td>
                        <td className="px-2.5 py-3 text-right tabular-nums">
                          {formatNumber(state.totals.totalEmployeeDeductions + state.totals.advances)}
                        </td>
                        <td className="hidden px-2.5 py-3 text-right tabular-nums xl:table-cell">{formatNumber(state.totals.advances)}</td>
                        <td className="hidden px-2.5 py-3 text-right tabular-nums xl:table-cell">{formatNumber(state.totals.reimbursements)}</td>
                        <td className="px-2.5 py-3 text-right tabular-nums text-emerald-700">{formatNumber(state.totals.netToPay)}</td>
                        <td className="px-2.5 py-3 text-right tabular-nums">{formatNumber(state.totals.totalEmployerCost)}</td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </div>
            {state.rows.length > 0 && (
              <div className={`${RH_CARD} flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-xs text-slate-500`}>
                <span>
                  Comptes à débiter : <strong>{maskPayrollValue(state.rows[0].bankAccount, "account")}</strong> ({state.rows[0].bankName || "mode " + state.rows[0].paymentMethod}) pour le premier salarié.
                </span>
                <span>État généré le {formatDate(state.dates.generatedAt)} · aucun paiement exécuté</span>
              </div>
            )}
          </section>
        )}

        {activeTab === "DECLARATIONS" && (
          <section className="space-y-4">
            <RHSectionTitle
              eyebrow="Organismes"
              title="Déclarations officielles prêtes à déposer"
              subtitle="CNSS, CFP et DGI (ITS / IRPP) · échéance le 15 du mois suivant · aucune transmission automatique."
            />
            <div className="grid gap-4 xl:grid-cols-2">
              {declarations.map((doc) => (
                <article key={doc.kind} className={`${RH_CARD} flex min-w-0 flex-col overflow-hidden`}>
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-white/5">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <RHPill tone="blue">{doc.kind}</RHPill>
                        <RHPill tone="orange" dot>Prêt à déposer</RHPill>
                      </div>
                      <h3 className="mt-2 text-sm font-extrabold text-[#10243E] dark:text-white">
                        {doc.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">{doc.institution}</p>
                      <p className="mt-1 text-[11px] text-slate-400">
                        {doc.reference} · Échéance {formatDate(doc.dueDate)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Montant à déclarer
                      </p>
                      <p className="mt-1 text-xl font-extrabold text-[#10243E] dark:text-white">
                        {formatPayrollAmount(doc.amountDue)}
                      </p>
                    </div>
                  </div>
                  <div className="max-h-[320px] w-full max-w-full flex-1 overflow-auto px-5 py-4">
                    <table className="w-full min-w-[520px] border-collapse text-left text-[11px] text-slate-700 dark:text-slate-300">
                      <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:bg-white/[0.04]">
                        <tr>
                          {doc.headers.map((header, index) => (
                            <th key={`${doc.kind}-h-${index}`} className="whitespace-nowrap px-2 py-2">
                              {header}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                        {doc.rows.map((row, rowIndex) => (
                          <tr key={`${doc.kind}-r-${rowIndex}`}>
                            {row.map((cell, cellIndex) => (
                              <td
                                key={`${doc.kind}-r-${rowIndex}-c-${cellIndex}`}
                                className="whitespace-nowrap px-2 py-2 tabular-nums"
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <div className="mt-3 space-y-1 border-t border-slate-200 pt-3 text-xs dark:border-white/10">
                      {doc.totals.map((total) => (
                        <div key={total.label} className="flex items-center justify-between gap-4">
                          <span className="text-slate-500">{total.label}</span>
                          <span className="font-bold tabular-nums text-[#10243E] dark:text-white">
                            {formatPayrollAmount(total.amount)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 dark:border-white/5">
                    <span className="text-[11px] text-slate-400">Vérifier avant dépôt manuel</span>
                    <button
                      type="button"
                      className={RH_BTN_SECONDARY}
                      disabled={!canExport}
                      onClick={() =>
                        downloadCSV(
                          serializeDeclarationCSV(doc, enterprise),
                          `declaration_${doc.kind.toLowerCase()}_${year}${pad(month)}.csv`
                        )
                      }
                    >
                      <FontAwesomeIcon icon={faFileDownload} /> Exporter CSV
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {activeTab === "QUITTANCES" && (
          <section className="space-y-4">
            <RHSectionTitle
              eyebrow="Attestations"
              title="Quittances & reçus"
              subtitle="Reçus de paie par salarié et attestations prêtes à déposer par organisme."
              aside={
                <button
                  type="button"
                  className={RH_BTN_PRIMARY}
                  disabled={!canExport || quittances.length === 0}
                  onClick={() =>
                    downloadCSV(
                      serializeQuittancesCSV(quittances),
                      `quittances_${year}${pad(month)}.csv`
                    )
                  }
                >
                  <FontAwesomeIcon icon={faFileDownload} /> Exporter quittances CSV
                </button>
              }
            />
            <div className={`${RH_CARD} w-full max-w-full min-w-0 overflow-hidden`}>
              <div className="max-h-[560px] w-full max-w-full overflow-auto">
                <table className="w-full min-w-[900px] border-collapse text-left text-xs text-slate-700 dark:text-slate-300">
                  <thead className="sticky top-0 z-10 bg-[#f8fafc] text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:bg-[#16233a]">
                    <tr>
                      <th className="px-4 py-3">Référence</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Bénéficiaire / Organisme</th>
                      <th className="px-4 py-3">Période</th>
                      <th className="px-4 py-3 text-right">Montant</th>
                      <th className="px-4 py-3">Libellé & mention</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                    {quittances.map((item) => (
                      <tr key={item.reference} className="hover:bg-[#359ADE]/[0.035]">
                        <td className="whitespace-nowrap px-4 py-3 font-semibold text-[#10243E] dark:text-white">{item.reference}</td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <RHPill tone={item.kind === "SALAIRE" ? "blue" : "orange"}>{item.kind}</RHPill>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 font-semibold">
                          {item.party}
                          <span className="ml-1 text-slate-400">({item.partyCode})</span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">{item.periodLabel}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-bold tabular-nums">
                          {formatPayrollAmount(item.amount)}
                        </td>
                        <td className="px-4 py-3 text-slate-500">
                          <p>{item.label}</p>
                          <p className="mt-0.5 text-[10px] text-slate-400">{item.note}</p>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {activeTab === "VENTILATION" && (
          <section className="space-y-4">
            <RHSectionTitle
              eyebrow="SYSCOHADA / OHADA"
              title="Ventilation comptable de la paie"
              subtitle="Brouillon de ventilation équilibrée à contrôler avant saisie manuelle dans le journal."
              aside={
                <div className="flex flex-wrap items-center gap-2">
                  <RHPill tone={ventilation.balanced ? "emerald" : "rose"} dot>
                    {ventilation.balanced ? "Équilibrée" : "Déséquilibrée"}
                  </RHPill>
                  <button
                    type="button"
                    className={RH_BTN_PRIMARY}
                    disabled={!canExport || !ventilation.balanced}
                    onClick={() =>
                      downloadCSV(
                        serializeVentilationCSV(ventilation),
                        `ventilation_${ventilation.reference}.csv`
                      )
                    }
                  >
                    <FontAwesomeIcon icon={faFileDownload} /> Exporter ventilation CSV
                  </button>
                </div>
              }
            />
            <div className={`${RH_CARD} w-full max-w-full min-w-0 overflow-hidden`}>
              <div className="w-full max-w-full overflow-auto">
                <table className="w-full min-w-[720px] border-collapse text-left text-xs text-slate-700 dark:text-slate-300">
                  <thead className="bg-[#f8fafc] text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:bg-[#16233a]">
                    <tr>
                      <th className="px-4 py-3">Compte</th>
                      <th className="px-4 py-3">Libellé</th>
                      <th className="px-4 py-3">Sens</th>
                      <th className="px-4 py-3 text-right">Montant</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                    {ventilation.lines.map((line) => (
                      <tr key={line.account} className="hover:bg-[#359ADE]/[0.035]">
                        <td className="whitespace-nowrap px-4 py-3 font-bold text-[#10243E] dark:text-white">{line.account}</td>
                        <td className="px-4 py-3">{line.label}</td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <RHPill tone={line.direction === "DEBIT" ? "blue" : "orange"}>
                            {line.direction}
                          </RHPill>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums">
                          {formatPayrollAmount(line.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-slate-50 font-bold text-[#10243E] dark:bg-white/[0.04] dark:text-white">
                    <tr className="border-t-2 border-slate-200 dark:border-white/10">
                      <td colSpan={3} className="px-4 py-3 text-right">TOTAL DÉBIT / CRÉDIT</td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {formatPayrollAmount(ventilation.totalDebit)} / {formatPayrollAmount(ventilation.totalCredit)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-xs text-slate-500 dark:border-white/10 dark:bg-white/[0.03]">
              <FontAwesomeIcon icon={faCircleExclamation} className="mt-0.5 shrink-0 text-[#d18c00]" />
              <p>Aucune écriture n’est postée dans le journal comptable : cette ventilation sert de pièce justificative à saisir ou vérifier manuellement.</p>
            </div>
          </section>
        )}

        {activeTab === "BANK" && (
          <section className="space-y-4">
            <RHSectionTitle
              eyebrow="Contrôle"
              title="Rapprochement paie / relevé bancaire"
              subtitle="Import CSV du relevé (séparateur , ou ;, colonnes Date et Montant) puis rapprochement indicatif par référence, matricule, nom, compte et montant."
              aside={
                <button
                  type="button"
                  className={RH_BTN_SECONDARY}
                  disabled={!canExport || bankTransactions.length === 0}
                  onClick={() =>
                    downloadCSV(
                      serializeBankReconciliationCSV(state, reconciliation),
                      `rapprochement_${state.reference}.csv`
                    )
                  }
                >
                  <FontAwesomeIcon icon={faFileDownload} /> Exporter rapprochement CSV
                </button>
              }
            />

            <div className={`${RH_CARD} space-y-3 p-5`}>
              <div className="flex flex-wrap items-center gap-3">
                <label className={`${RH_BTN_SECONDARY} cursor-pointer`}>
                  <FontAwesomeIcon icon={faUpload} /> Importer relevé CSV
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    className="hidden"
                    onChange={(event) => void handleBankFile(event.target.files?.[0] ?? null)}
                  />
                </label>
                <button
                  type="button"
                  className={RH_BTN_PRIMARY}
                  disabled={!bankText.trim()}
                  onClick={analyzeBankStatement}
                >
                  Analyser le relevé
                </button>
                <span className="text-xs text-slate-400">
                  {bankTransactions.length} transaction(s) chargée(s) · données conservées uniquement en mémoire de session
                </span>
              </div>
              <textarea
                aria-label="Contenu du relevé bancaire CSV"
                className={`${RH_FIELD_BASE} min-h-[110px] font-mono text-xs`}
                placeholder="Date;Référence;Libellé;Bénéficiaire;Compte;Montant"
                value={bankText}
                onChange={(event) => setBankText(event.target.value)}
              />
            </div>

            {bankTransactions.length > 0 && (
              <>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <RHStatCard label="Attendu" value={reconciliation.totalExpected} icon={faWallet} tone="blue" caption={PAYROLL_CURRENCY} />
                  <RHStatCard label="Relevé" value={reconciliation.totalPaid} icon={faBuilding} tone="orange" caption={PAYROLL_CURRENCY} />
                  <RHStatCard label="Conformes" value={reconciliation.conformCount} icon={faCheckCircle} tone="emerald" caption="Salariés" />
                  <RHStatCard label="Écarts / non payés" value={reconciliation.ecartCount + reconciliation.unpaidCount} icon={faTriangleExclamation} tone="rose" caption="À vérifier" />
                </div>

                <div className={`${RH_CARD} w-full max-w-full min-w-0 overflow-hidden`}>
                  <div className="w-full max-w-full overflow-auto">
                    <table className="w-full min-w-[900px] border-collapse text-left text-xs text-slate-700 dark:text-slate-300">
                      <thead className="bg-[#f8fafc] text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:bg-[#16233a]">
                        <tr>
                          <th className="px-4 py-3">Bulletin</th>
                          <th className="px-4 py-3">Collaborateur</th>
                          <th className="px-4 py-3 text-right">Attendu</th>
                          <th className="px-4 py-3 text-right">Relevé</th>
                          <th className="px-4 py-3 text-right">Écart</th>
                          <th className="px-4 py-3">Statut</th>
                          <th className="px-4 py-3">Références banque</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                        {reconciliation.rows.map((row) => (
                          <tr key={row.UserId} className="hover:bg-[#359ADE]/[0.035]">
                            <td className="whitespace-nowrap px-4 py-3 font-semibold text-[#10243E] dark:text-white">{row.bulletinReference}</td>
                            <td className="whitespace-nowrap px-4 py-3">
                              {row.name} <span className="text-slate-400">({row.matricule})</span>
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{formatPayrollAmount(row.expectedAmount)}</td>
                            <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{formatPayrollAmount(row.paidAmount)}</td>
                            <td className={`whitespace-nowrap px-4 py-3 text-right font-bold tabular-nums ${row.difference !== 0 ? "text-rose-600" : "text-slate-400"}`}>
                              {row.difference !== 0 ? formatSigned(row.difference) : "—"}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3">
                              <RHPill tone={statusTone(row.status)} dot>{row.status}</RHPill>
                            </td>
                            <td className="px-4 py-3 text-slate-500">
                              {row.matchedReferences.length > 0
                                ? `${row.matchedReferences.join(" | ")} (${row.matchedDates.join(", ")})`
                                : "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="bg-slate-50 font-bold text-[#10243E] dark:bg-white/[0.04] dark:text-white">
                        <tr className="border-t-2 border-slate-200 dark:border-white/10">
                          <td colSpan={2} className="px-4 py-3 text-right">TOTAL</td>
                          <td className="px-4 py-3 text-right tabular-nums">{formatPayrollAmount(reconciliation.totalExpected)}</td>
                          <td className="px-4 py-3 text-right tabular-nums">{formatPayrollAmount(reconciliation.totalPaid)}</td>
                          <td className="px-4 py-3 text-right tabular-nums">
                            {reconciliation.totalDifference !== 0 ? formatSigned(reconciliation.totalDifference) : "—"}
                          </td>
                          <td colSpan={2} className="px-4 py-3 text-[11px] font-medium text-slate-500">
                            {reconciliation.unmatchedTransactions.length} ligne(s) bancaire(s) non rapprochée(s)
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>

                {reconciliation.unmatchedTransactions.length > 0 && (
                  <div className={`${RH_CARD} space-y-2 p-5`}>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                      Transactions non rapprochées
                    </p>
                    <div className="space-y-1.5">
                      {reconciliation.unmatchedTransactions.map((transaction, index) => (
                        <div
                          key={`${transaction.reference}-${index}`}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 px-3 py-2 text-xs dark:border-white/5"
                        >
                          <span>
                            {transaction.date || "—"} · {transaction.reference || transaction.label || "Sans référence"}
                            {transaction.beneficiary ? ` · ${transaction.beneficiary}` : ""}
                          </span>
                          <span className="font-bold tabular-nums">{formatPayrollAmount(transaction.amount)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </section>
        )}

        {activeTab === "CLOSING" && (
          <section className="space-y-4">
            <RHSectionTitle
              eyebrow="Clôture documentaire"
              title={`Clôture de la période ${periodLabel}`}
              subtitle="Enregistre un récapitulatif de contrôle en mémoire de session ; ne modifie aucune donnée backend."
              aside={
                <button
                  type="button"
                  className={RH_BTN_PRIMARY}
                  disabled={!canExport || !ventilation.balanced || Boolean(closing)}
                  onClick={closePeriod}
                >
                  <FontAwesomeIcon icon={faCheckCircle} /> {closing ? "Période clôturée" : "Clôturer la période"}
                </button>
              }
            />

            {closing && (
              <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-200">
                <FontAwesomeIcon icon={faCheckCircle} className="mt-0.5 shrink-0" />
                <div>
                  <p className="font-bold">
                    {closing.reference} — clôture documentaire enregistrée le {formatDate(closing.at)}
                  </p>
                  <p className="mt-0.5">
                    Par {closing.actor} ({closing.actorRole}) · {closing.note}
                  </p>
                </div>
              </div>
            )}

            <div className="grid gap-4 lg:grid-cols-2">
              <div className={`${RH_CARD} space-y-3 p-5`}>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#10243E] dark:text-white">
                  Synthèse de la période
                </h3>
                {[
                  ["Effectif", `${state.totals.headcount} salarié(s)`],
                  ["Brut total", formatPayrollAmount(state.totals.gross)],
                  ["Retenues salariales", formatPayrollAmount(state.totals.totalEmployeeDeductions + state.totals.advances)],
                  ["Net à payer", formatPayrollAmount(state.totals.netToPay)],
                  ["Charges employeur", formatPayrollAmount(state.totals.totalEmployerCharges)],
                  ["Coût employeur", formatPayrollAmount(state.totals.gross + state.totals.totalEmployerCharges)],
                  ["Ventilation", ventilation.balanced ? "Équilibrée" : "Déséquilibrée"],
                  [
                    "Déclarations",
                    declarations
                      .filter((doc) => doc.kind !== "RECAP")
                      .map((doc) => `${doc.kind}: ${formatPayrollAmount(doc.amountDue)}`)
                      .join(" · "),
                  ],
                ].map(([label, value]) => (
                  <div key={label} className="flex items-start justify-between gap-4 border-b border-slate-100 pb-2 text-xs last:border-0 dark:border-white/5">
                    <span className="text-slate-500">{label}</span>
                    <span className="text-right font-bold text-[#10243E] dark:text-white">{value}</span>
                  </div>
                ))}
              </div>

              <div className={`${RH_CARD} space-y-4 p-5`}>
                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#10243E] dark:text-white">
                    Note de clôture
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Renseigner une note de contrôle avant l’enregistrement documentaire.
                  </p>
                </div>
                <textarea
                  aria-label="Note de clôture"
                  className={`${RH_FIELD_BASE} min-h-[110px]`}
                  placeholder="Ex. : déclarations vérifiées, ventilation contrôlée, paiement à initier manuellement"
                  value={closingNote}
                  onChange={(event) => setClosingNote(event.target.value)}
                  disabled={Boolean(closing)}
                />
                <button
                  type="button"
                  className={RH_BTN_SECONDARY}
                  disabled={!canExport}
                  onClick={() =>
                    downloadCSV(
                      serializeClosingReportCSV({
                        state,
                        declarations,
                        ventilation,
                        reconciliation,
                        closing,
                      }),
                      `rapport_cloture_${state.reference}.csv`
                    )
                  }
                >
                  <FontAwesomeIcon icon={faFileInvoice} /> Exporter rapport de clôture CSV
                </button>
                <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-[11px] text-slate-500 dark:border-white/10 dark:bg-white/[0.03]">
                  <FontAwesomeIcon icon={faShieldAlt} className="mt-0.5 shrink-0 text-[#359ADE]" />
                  <span>La clôture est conservée uniquement dans l’état de cette session. Elle ne déclenche aucun paiement ni écriture comptable.</span>
                </div>
              </div>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
