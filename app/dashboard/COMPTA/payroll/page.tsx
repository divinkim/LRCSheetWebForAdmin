"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowRight,
  faBuilding,
  faCalendarDays,
  faCalculator,
  faFileDownload,
  faFilePen,
  faLock,
  faMoneyBillWave,
  faSearch,
  faUsers,
  faWallet,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";

import { providers } from "@/index";
import {
  RH_PAGE,
  RH_CONTAINER,
  RH_CARD,
  RH_SEARCH_BASE,
  RH_BTN_SECONDARY,
  RH_TH,
  RH_TD,
  RH_SKELETON,
  RHHero,
} from "@/app/dashboard/ADMIN/_ui";
import { useToast } from "@/components/toast";
import PayrollBreakdownPanel from "@/components/payroll/PayrollBreakdownPanel";
import PayrollDossierModal from "@/components/payroll/PayrollDossierModal";
import { getPayrollAccess, maskPayrollValue } from "@/lib/payroll-access";
import { computePayrollBreakdown } from "@/lib/payroll-calculation";
import {
  PAYROLL_CLASSIFICATION_OPTIONS,
  PAYROLL_CURRENCY,
  PAYROLL_PAYMENT_METHOD_OPTIONS,
  computePayrollCharges,
  formatPayrollAmount,
  getPayrollOptionLabel,
} from "@/lib/payroll";
import type { User, UsersResponseDto } from "@/types/global";
import type {
  PayrollDossier,
  PayrollDossiersResponse,
  PayrollMonthVariable,
  PayrollVariablesResponse,
} from "@/types/payroll";

type PayrollRow = {
  user: User;
  dossier: PayrollDossier | null;
};

type RawDossier = PayrollDossier & {
  userId?: number;
  enterpriseId?: number | null;
};

type RawVariable = PayrollMonthVariable & {
  userId?: number;
  enterpriseId?: number | null;
};

const safeDate = (value?: string | null) =>
  value ? new Date(value).toLocaleDateString("fr-FR") : "—";
const escapeCSV = (value: unknown) =>
  `"${String(value ?? "").replace(/"/g, '""')}"`;

function normalizeDossier(raw: RawDossier): PayrollDossier | null {
  const uid = Number(raw.UserId ?? raw.userId);
  if (Number.isNaN(uid)) return null;
  const eid = raw.EnterpriseId !== undefined ? raw.EnterpriseId : (raw.enterpriseId ?? null);
  return {
    ...raw,
    UserId: uid,
    EnterpriseId: eid,
  };
}

function normalizeVariable(raw: RawVariable): PayrollMonthVariable | null {
  const uid = Number(raw.UserId ?? raw.userId);
  if (Number.isNaN(uid)) return null;
  const eid = raw.EnterpriseId !== undefined ? raw.EnterpriseId : (raw.enterpriseId ?? null);
  return {
    ...raw,
    UserId: uid,
    EnterpriseId: eid,
  };
}

function PayrollKpi({
  label,
  value,
  caption,
  icon,
  tone,
}: {
  label: string;
  value: string;
  caption: string;
  icon: typeof faUsers;
  tone: "blue" | "orange" | "emerald";
}) {
  const tones = {
    blue: "text-[#359ADE] bg-[#359ADE]/10 ring-[#359ADE]/15",
    orange: "text-[#d18c00] bg-[#FFAB02]/10 ring-[#FFAB02]/20",
    emerald: "text-emerald-600 bg-emerald-500/10 ring-emerald-500/20",
  };
  const bars = {
    blue: "bg-[#359ADE]",
    orange: "bg-[#FFAB02]",
    emerald: "bg-emerald-500",
  };

  return (
    <div className={`${RH_CARD} relative min-w-0 overflow-hidden p-5`}>
      <div className={`absolute left-0 top-0 h-full w-[3px] ${bars[tone]}`} />
      <div className="flex min-w-0 items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">
            {label}
          </p>
          <p className="mt-2 truncate text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {value}
          </p>
          <p className="mt-2 text-[11px] text-slate-400">{caption}</p>
        </div>
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ring-1 ${tones[tone]}`}
        >
          <FontAwesomeIcon icon={icon} className="text-lg" />
        </div>
      </div>
    </div>
  );
}

export default function PayrollPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const toast = useToast();

  const sessionUser = session?.user as
    | { adminRole?: string; EnterpriseId?: number; MainEnterpriseId?: number }
    | undefined;
  const adminRole = String(sessionUser?.adminRole ?? "");
  const access = useMemo(() => getPayrollAccess(adminRole), [adminRole]);
  const enterpriseId = Number(sessionUser?.EnterpriseId ?? 0);
  const mainEnterpriseId = Number(sessionUser?.MainEnterpriseId ?? enterpriseId);

  const [rows, setRows] = useState<PayrollRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<PayrollRow | null>(null);
  const [selectedDossier, setSelectedDossier] = useState<PayrollDossier | null>(null);
  const [breakdownRow, setBreakdownRow] = useState<PayrollRow | null>(null);
  const [approvedVariables, setApprovedVariables] = useState<
    Map<number, PayrollMonthVariable>
  >(new Map());

  useEffect(() => {
    if (status === "authenticated" && !access.canView) {
      router.replace("/home");
    }
  }, [status, access.canView, router]);

  const loadData = useCallback(async () => {
    if (status !== "authenticated" || !access.canView) return;

    setLoading(true);
    try {
      const [usersResponse, dossiersResponse, variablesResponse] = await Promise.all([
        providers.API.getAll<UsersResponseDto>(providers.APIUrl, "users", null),
        providers.API.getAll<PayrollDossiersResponse>(
          providers.APIUrl,
          "payroll/dossiers",
          null
        ),
        providers.API.getAll<PayrollVariablesResponse>(
          providers.APIUrl,
          "payroll/variables",
          null
        ),
      ]);

      const rawUsers = usersResponse.data || [];
      const scopedUsers =
        adminRole.toUpperCase().replace(/[\s-]+/g, "_") === "SUPER_ADMIN_PLATFORM"
          ? rawUsers
          : rawUsers.filter(
              (user) =>
                user.EnterpriseId === enterpriseId ||
                user.Enterprise?.MainEnterpriseId === mainEnterpriseId
            );

      const dossierByUserId = new Map<number, PayrollDossier>();
      for (const raw of (dossiersResponse.data ?? []) as RawDossier[]) {
        const normalized = normalizeDossier(raw);
        if (normalized) {
          dossierByUserId.set(normalized.UserId, normalized);
        }
      }

      const variableMap = new Map<number, PayrollMonthVariable>();
      for (const raw of (variablesResponse.data ?? []) as RawVariable[]) {
        const normalized = normalizeVariable(raw);
        if (normalized && normalized.status === "APPROVED") {
          variableMap.set(normalized.UserId, normalized);
        }
      }

      setApprovedVariables(variableMap);
      setRows(
        scopedUsers.map((user) => ({
          user,
          dossier: dossierByUserId.get(user.id) ?? null,
        }))
      );
    } catch (error) {
      toast.error(
        "Erreur",
        error instanceof Error ? error.message : "Erreur lors du chargement de la paie"
      );
    } finally {
      setLoading(false);
    }
  }, [status, access.canView, adminRole, enterpriseId, mainEnterpriseId, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return rows;

    return rows.filter(({ user, dossier }) => {
      const fullName = `${user.firstname ?? ""} ${user.lastname ?? ""}`.toLowerCase();
      return (
        fullName.includes(query) ||
        (user.email ?? "").toLowerCase().includes(query) ||
        (dossier?.matricule ?? "").toLowerCase().includes(query) ||
        (dossier?.costCenterCode ?? "").toLowerCase().includes(query) ||
        (dossier?.costCenterLabel ?? "").toLowerCase().includes(query) ||
        (access.canViewSensitive &&
          (dossier?.cnssNumber ?? "").toLowerCase().includes(query))
      );
    });
  }, [rows, search, access.canViewSensitive]);

  const totals = useMemo(() => {
    const dossiers = rows
      .map((row) => row.dossier)
      .filter((dossier): dossier is PayrollDossier => Boolean(dossier));

    return dossiers.reduce(
      (acc, dossier) => {
        const charges = computePayrollCharges(
          dossier.remuneration ?? {
            baseSalary: 0,
            housingAllowance: 0,
            transportAllowance: 0,
            otherAllowances: 0,
            bonuses: 0,
            cnssEmployeeRate: 0,
            cnssEmployerRate: 0,
            cfpRate: 0,
            irppRate: 0,
            otherDeductions: 0,
          },
          approvedVariables.get(Number(dossier.UserId))
        );
        acc.gross += charges.grossSalary;
        acc.employerCharges += charges.totalEmployerCharges;
        acc.net += charges.netToPay;
        acc.covered += 1;
        return acc;
      },
      { gross: 0, employerCharges: 0, net: 0, covered: 0 }
    );
  }, [rows, approvedVariables]);

  const exportToCSV = useCallback(() => {
    const headers = [
      "Matricule",
      "Nom",
      "Prénom",
      "Classification",
      "Date d'entrée",
      "Date de sortie",
      "Centre de coût",
      "Mode de paiement",
    ];
    if (access.canExportSensitive) {
      headers.push(
        "CNSS",
        `Salaire brut (${PAYROLL_CURRENCY})`,
        `Base imposable (${PAYROLL_CURRENCY})`,
        `Assiette CNSS (${PAYROLL_CURRENCY})`,
        `Assiette CFP (${PAYROLL_CURRENCY})`,
        `Exonérés (${PAYROLL_CURRENCY})`,
        `ITS / IRPP (${PAYROLL_CURRENCY})`,
        `RPP / retenue légale (${PAYROLL_CURRENCY})`,
        `Contribution employeur (${PAYROLL_CURRENCY})`,
        `Régularisations (${PAYROLL_CURRENCY})`,
        `Arrondi (${PAYROLL_CURRENCY})`,
        `Remboursements (${PAYROLL_CURRENCY})`,
        `Avances (${PAYROLL_CURRENCY})`,
        `Net à payer (${PAYROLL_CURRENCY})`
      );
    }

    const lines = filteredRows.map(({ user, dossier }) => {
      const breakdown = dossier
        ? computePayrollBreakdown(dossier.remuneration, approvedVariables.get(user.id) ?? null)
        : null;
      const values: (string | number)[] = [
        escapeCSV(dossier?.matricule ?? ""),
        escapeCSV(user.lastname ?? ""),
        escapeCSV(user.firstname ?? ""),
        escapeCSV(
          getPayrollOptionLabel(PAYROLL_CLASSIFICATION_OPTIONS, dossier?.classification, "")
        ),
        escapeCSV(safeDate(dossier?.hireDate)),
        escapeCSV(safeDate(dossier?.exitDate)),
        escapeCSV(
          dossier ? `${dossier.costCenterCode} ${dossier.costCenterLabel}`.trim() : ""
        ),
        escapeCSV(
          getPayrollOptionLabel(PAYROLL_PAYMENT_METHOD_OPTIONS, dossier?.paymentMethod, "")
        ),
      ];
      if (access.canExportSensitive) {
        values.push(
          escapeCSV(dossier?.cnssNumber ?? ""),
          breakdown?.gross ?? "",
          breakdown?.taxableBase ?? "",
          breakdown?.socialBases.cnss ?? "",
          breakdown?.socialBases.cfp ?? "",
          breakdown?.exemptEarnings ?? "",
          breakdown?.charges.irpp ?? "",
          breakdown ? breakdown.charges.rpp + breakdown.charges.legalDeduction : "",
          breakdown?.charges.employerContribution ?? "",
          breakdown?.charges.adjustmentsTotal ?? "",
          breakdown?.charges.roundingDelta ?? "",
          breakdown?.reimbursements ?? "",
          breakdown?.advances ?? "",
          breakdown?.netToPay ?? ""
        );
      }
      return values.join(";");
    });

    const csv = "\uFEFF" + [headers.join(";"), ...lines].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `paie_charges_sociales_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [filteredRows, approvedVariables, access.canExportSensitive]);

  const openDossier = (row: PayrollRow) => {
    setSelected(row);
    setSelectedDossier(row.dossier);
  };

  return (
    <main className={RH_PAGE}>
      <div className={RH_CONTAINER}>
        <RHHero
          label="Comptabilité · Paie"
          title="Paie & charges sociales"
          description="Dossiers individuels, rémunération, Cotisations CNSS/CFP et affectation par centre de coût."
          icon={faMoneyBillWave}
          chips={[
            { label: `${rows.length} collaborateurs`, icon: faUsers, tone: "blue" },
            {
              label: access.canViewSensitive ? "Données sensibles autorisées" : "Accès restreint",
              icon: faLock,
              tone: access.canViewSensitive ? "emerald" : "orange",
            },
          ]}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <PayrollKpi
            label="Dossiers renseignés"
            value={String(totals.covered)}
            icon={faFilePen}
            tone="blue"
            caption="Sur l'effectif sélectionné"
          />
          <PayrollKpi
            label="Masse salariale brute"
            value={access.canViewSensitive ? formatPayrollAmount(totals.gross) : "•••••"}
            icon={faWallet}
            tone="orange"
            caption={
              access.canViewSensitive
                ? "Salaires + indemnités + primes"
                : "Donnée sensible restreinte"
            }
          />
          <PayrollKpi
            label="Charges patronales"
            value={
              access.canViewSensitive ? formatPayrollAmount(totals.employerCharges) : "•••••"
            }
            icon={faBuilding}
            tone="blue"
            caption={
              access.canViewSensitive
                ? "CNSS patronale + CFP"
                : "Donnée sensible restreinte"
            }
          />
          <PayrollKpi
            label="Net à payer"
            value={access.canViewSensitive ? formatPayrollAmount(totals.net) : "•••••"}
            icon={faCalendarDays}
            tone="emerald"
            caption={
              access.canViewSensitive
                ? "Après retenues salariales"
                : "Donnée sensible restreinte"
            }
          />
        </div>

        <section className="min-w-0 space-y-4">
          <div
            className={`${RH_CARD} flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between`}
          >
            <div className="relative flex-1">
              <FontAwesomeIcon
                icon={faSearch}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher par nom, matricule, centre de coût..."
                className={RH_SEARCH_BASE}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => router.push("/dashboard/COMPTA/payroll/variables")}
                className={`${RH_BTN_SECONDARY} inline-flex items-center gap-2`}
              >
                <FontAwesomeIcon icon={faCalendarDays} />
                Variables du mois
                <FontAwesomeIcon icon={faArrowRight} />
              </button>
              <button
                type="button"
                onClick={exportToCSV}
                disabled={filteredRows.length === 0}
                className={RH_BTN_SECONDARY}
              >
                <FontAwesomeIcon icon={faFileDownload} />
                Exporter CSV
                {access.canExportSensitive ? " (complet)" : " (sans données sensibles)"}
              </button>
            </div>
          </div>

          <div className={`${RH_CARD} overflow-hidden`}>
            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[1100px] border-collapse text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50/80 dark:border-white/[0.07] dark:bg-white/[0.025]">
                  <tr>
                    <th className={`${RH_TH} pl-5`}>Collaborateur</th>
                    <th className={RH_TH}>Matricule</th>
                    <th className={RH_TH}>CNSS</th>
                    <th className={RH_TH}>Classification</th>
                    <th className={RH_TH}>Entrée / Sortie</th>
                    <th className={RH_TH}>Centre de coût</th>
                    <th className={RH_TH}>Paiement</th>
                    <th className={RH_TH}>Net à payer</th>
                    <th className={`${RH_TH} pr-5 text-right`}>Dossier</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                  {loading ? (
                    Array.from({ length: 6 }).map((_, index) => (
                      <tr key={index}>
                        {Array.from({ length: 9 }).map((__, cell) => (
                          <td key={cell} className={RH_TD}>
                            <div className={RH_SKELETON + " h-4 w-20"} />
                          </td>
                        ))}
                      </tr>
                    ))
                  ) : filteredRows.length > 0 ? (
                    filteredRows.map((row) => {
                      const { user, dossier } = row;
                      const charges = dossier
                        ? computePayrollCharges(
                            dossier.remuneration,
                            approvedVariables.get(user.id)
                          )
                        : null;

                      return (
                        <tr
                          key={user.id}
                          className="transition-colors hover:bg-[#359ADE]/[0.035] dark:hover:bg-[#359ADE]/[0.05]"
                        >
                          <td className={`${RH_TD} pl-5`}>
                            <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                              {user.firstname} {user.lastname}
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-400">
                              {user.Post?.title || "—"}
                            </p>
                          </td>
                          <td className={`${RH_TD} text-xs font-semibold`}>
                            {dossier?.matricule || "—"}
                          </td>
                          <td className={`${RH_TD} text-xs`}>
                            {dossier
                              ? access.canViewSensitive
                                ? dossier.cnssNumber || "—"
                                : maskPayrollValue(dossier.cnssNumber, "text")
                              : "—"}
                          </td>
                          <td className={`${RH_TD} text-xs`}>
                            {getPayrollOptionLabel(
                              PAYROLL_CLASSIFICATION_OPTIONS,
                              dossier?.classification
                            )}
                          </td>
                          <td className={`${RH_TD} text-xs`}>
                            {dossier?.hireDate ? safeDate(dossier.hireDate) : "—"}
                            {dossier?.exitDate ? ` → ${safeDate(dossier.exitDate)}` : ""}
                          </td>
                          <td className={`${RH_TD} text-xs`}>
                            {dossier?.costCenterCode || "—"}
                            {dossier?.costCenterLabel
                              ? ` · ${dossier.costCenterLabel}`
                              : ""}
                          </td>
                          <td className={`${RH_TD} text-xs`}>
                            {getPayrollOptionLabel(
                              PAYROLL_PAYMENT_METHOD_OPTIONS,
                              dossier?.paymentMethod
                            )}
                          </td>
                          <td className={`${RH_TD} text-xs font-bold`}>
                            {!charges
                              ? "—"
                              : access.canViewSensitive
                                ? formatPayrollAmount(charges.netToPay)
                                : maskPayrollValue(charges.netToPay, "amount")}
                          </td>
                          <td className={`${RH_TD} pr-5 text-right`}>
                            <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                              {dossier && (
                                <button
                                  type="button"
                                  onClick={() => setBreakdownRow(row)}
                                  title="Détail du calcul de base"
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-600 transition hover:border-[#359ADE]/40 hover:text-[#359ADE] dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-300"
                                >
                                  <FontAwesomeIcon icon={faCalculator} /> Calcul
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => openDossier(row)}
                                className="inline-flex items-center gap-2 rounded-lg border border-[#359ADE]/25 bg-[#359ADE]/10 px-3 py-1.5 text-[11px] font-bold text-[#359ADE] transition hover:bg-[#359ADE]/20 dark:text-[#8ccfff]"
                              >
                                <FontAwesomeIcon icon={faFilePen} />
                                {access.canEdit
                                  ? dossier
                                    ? "Modifier"
                                    : "Créer"
                                  : "Consulter"}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td
                        colSpan={9}
                        className="px-5 py-12 text-center text-xs text-slate-400"
                      >
                        Aucun collaborateur ne correspond à cette recherche.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {selected && (
          <PayrollDossierModal
            user={selected.user}
            dossier={selectedDossier}
            access={access}
            approvedVariables={Array.from(approvedVariables.values())}
            onClose={() => {
              setSelected(null);
              setSelectedDossier(null);
            }}
            onSaved={(saved) => {
              const normalized = normalizeDossier(saved as RawDossier) ?? saved;
              setRows((prev) =>
                prev.map((row) =>
                  row.user.id === normalized.UserId
                    ? { ...row, dossier: normalized }
                    : row
                )
              );
              setSelectedDossier(normalized);
            }}
          />
        )}

        {breakdownRow?.dossier && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
            <div className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl dark:bg-[#0b1628]">
              <div className="mb-5 flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                    Calcul de base · {breakdownRow.user.firstname}{" "}
                    {breakdownRow.user.lastname}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Rémunérations, brut, imposables, assiettes sociales, plafonds,
                    exonérés, remboursements et avances
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setBreakdownRow(null)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10"
                >
                  <FontAwesomeIcon icon={faXmark} />
                </button>
              </div>
              <PayrollBreakdownPanel
                breakdown={computePayrollBreakdown(
                  breakdownRow.dossier.remuneration,
                  approvedVariables.get(breakdownRow.user.id) ?? null
                )}
                access={access}
              />
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
