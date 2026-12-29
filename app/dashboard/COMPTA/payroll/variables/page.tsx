"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCalendarDays,
  faCheckCircle,
  faClock,
  faFileDownload,
  faFilePen,
  faLock,
  faSearch,
  faUsers,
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
import MonthlyVariablesModal from "@/components/payroll/MonthlyVariablesModal";
import { getVariableAccess, maskPayrollValue } from "@/lib/payroll-access";
import {
  PAYROLL_CURRENCY,
  PAYROLL_VARIABLE_STATUS_LABELS,
  computeVariableImpact,
  formatPayrollAmount,
  formatVariablePeriod,
} from "@/lib/payroll";
import type { User, UsersResponseDto } from "@/types/global";
import type {
  PayrollDossier,
  PayrollDossiersResponse,
  PayrollMonthVariable,
  PayrollVariableStatus,
  PayrollVariablesResponse,
} from "@/types/payroll";

type VariableRow = {
  user: User;
  variable: PayrollMonthVariable | null;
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

const now = new Date();
const escapeCSV = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;

function normalizeDossier(raw: RawDossier): PayrollDossier | null {
  const uid = Number(raw.UserId ?? raw.userId);
  if (Number.isNaN(uid)) return null;
  const eid =
    raw.EnterpriseId !== undefined ? raw.EnterpriseId : (raw.enterpriseId ?? null);
  return {
    ...raw,
    UserId: uid,
    EnterpriseId: eid,
  };
}

function normalizeVariable(raw: RawVariable): PayrollMonthVariable | null {
  const uid = Number(raw.UserId ?? raw.userId);
  if (Number.isNaN(uid)) return null;
  const eid =
    raw.EnterpriseId !== undefined ? raw.EnterpriseId : (raw.enterpriseId ?? null);
  return {
    ...raw,
    UserId: uid,
    EnterpriseId: eid,
  };
}

const statusClass: Record<PayrollVariableStatus, string> = {
  DRAFT: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  PENDING: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
  APPROVED: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
  REJECTED: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300",
};

export default function PayrollVariablesPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const toast = useToast();

  const sessionUser = session?.user as
    | { adminRole?: string; EnterpriseId?: number; MainEnterpriseId?: number }
    | undefined;
  const adminRole = String(sessionUser?.adminRole ?? "");
  const access = useMemo(() => getVariableAccess(adminRole), [adminRole]);
  const enterpriseId = Number(sessionUser?.EnterpriseId ?? 0);
  const mainEnterpriseId = Number(sessionUser?.MainEnterpriseId ?? enterpriseId);

  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [rows, setRows] = useState<VariableRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<VariableRow | null>(null);

  useEffect(() => {
    if (status === "authenticated" && !access.canView) {
      router.replace("/home");
    }
  }, [status, access.canView, router]);

  const loadData = useCallback(async () => {
    if (status !== "authenticated" || !access.canView) return;

    setLoading(true);
    try {
      const [usersResponse, variablesResponse, dossiersResponse] = await Promise.all([
        providers.API.getAll<UsersResponseDto>(providers.APIUrl, "users", null),
        providers.API.getAll<PayrollVariablesResponse>(
          providers.APIUrl,
          "payroll/variables",
          null
        ),
        providers.API.getAll<PayrollDossiersResponse>(
          providers.APIUrl,
          "payroll/dossiers",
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

      const variableByUserId = new Map<number, PayrollMonthVariable>();
      for (const raw of (variablesResponse.data ?? []) as RawVariable[]) {
        const normalized = normalizeVariable(raw);
        if (!normalized) continue;
        if (normalized.month === month && normalized.year === year) {
          variableByUserId.set(normalized.UserId, normalized);
        }
      }

      const dossierByUserId = new Map<number, PayrollDossier>();
      for (const raw of (dossiersResponse.data ?? []) as RawDossier[]) {
        const normalized = normalizeDossier(raw);
        if (normalized) {
          dossierByUserId.set(normalized.UserId, normalized);
        }
      }

      setRows(
        scopedUsers.map((user) => ({
          user,
          variable: variableByUserId.get(user.id) ?? null,
          dossier: dossierByUserId.get(user.id) ?? null,
        }))
      );
    } catch (error) {
      toast.error(
        "Erreur",
        error instanceof Error ? error.message : "Chargement impossible"
      );
    } finally {
      setLoading(false);
    }
  }, [status, access.canView, month, year, adminRole, enterpriseId, mainEnterpriseId, toast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    return rows.filter(({ user, variable }) => {
      const fullName =
        `${user.firstname ?? ""} ${user.lastname ?? ""} ${user.email ?? ""}`.toLowerCase();
      const matchQuery =
        !query ||
        fullName.includes(query) ||
        String(variable?.notes ?? "").toLowerCase().includes(query);
      const matchStatus =
        !statusFilter || (variable?.status ?? "DRAFT") === statusFilter;
      return matchQuery && matchStatus;
    });
  }, [rows, search, statusFilter]);

  const summary = useMemo(() => {
    const pending = rows.filter((row) => row.variable?.status === "PENDING").length;
    const approved = rows.filter((row) => row.variable?.status === "APPROVED").length;
    const totalNet = rows.reduce((total, row) => {
      if (!row.variable || row.variable.status !== "APPROVED") return total;
      return total + computeVariableImpact(row.variable).additionalNet;
    }, 0);
    return { pending, approved, totalNet, count: rows.length };
  }, [rows]);

  const exportCSV = () => {
    const headers = [
      "Collaborateur",
      "Matricule",
      "Période",
      "Présences",
      "Absences",
      "Retards",
      "Congés",
      "Heures sup.",
      ...(access.canExportSensitive
        ? [
            "Taux horaire",
            "Prime / commission",
            "Avantage en nature",
            "Remboursement",
            "Retenue absence",
            "Exonérés",
            "Avances",
            "Impact net",
          ]
        : []),
      "Statut",
      "Approuvé par",
    ];

    const lines = filteredRows.map(({ user, variable, dossier }) => {
      const impact = variable ? computeVariableImpact(variable) : null;
      return [
        `${user.lastname ?? ""} ${user.firstname ?? ""}`.trim(),
        dossier?.matricule ?? "",
        formatVariablePeriod(month, year),
        variable?.presentDays ?? 0,
        variable?.absentDays ?? 0,
        variable?.lateDays ?? 0,
        variable?.approvedLeaveDays ?? 0,
        variable?.overtimeHours ?? 0,
        ...(access.canExportSensitive
          ? [
              variable?.overtimeRate ?? 0,
              variable?.primeCommission ?? 0,
              variable?.avantageEnNature ?? 0,
              variable?.remboursement ?? 0,
              variable?.absenceDeduction ?? 0,
              variable?.exemptElements ?? 0,
              variable?.advances ?? 0,
              impact?.additionalNet ?? 0,
            ]
          : []),
        variable ? PAYROLL_VARIABLE_STATUS_LABELS[variable.status] : "Non renseigné",
        variable?.approvedBy ?? "",
      ]
        .map(escapeCSV)
        .join(",");
    });

    const blob = new Blob(
      ["\uFEFF" + [headers.map(escapeCSV).join(","), ...lines].join("\n")],
      { type: "text/csv;charset=utf-8;" }
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `variables_paie_${year}_${String(month).padStart(2, "0")}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <main className={RH_PAGE}>
      <div className={RH_CONTAINER}>
        <RHHero
          label="Paie & charges sociales"
          title="Variables du mois"
          description="Présences, absences, heures supplémentaires, primes, avantages en nature, éléments exonérés, remboursements, avances, historique et approbation."
          icon={faCalendarDays}
          chips={[
            { label: formatVariablePeriod(month, year) },
            { label: `${summary.pending} en attente` },
          ]}
        />

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: "Collaborateurs",
              value: String(summary.count),
              caption: "Périmètre actif",
              icon: faUsers,
            },
            {
              label: "À approuver",
              value: String(summary.pending),
              caption: "Dossiers soumis",
              icon: faClock,
            },
            {
              label: "Approuvés",
              value: String(summary.approved),
              caption: "Variables validées",
              icon: faCheckCircle,
            },
            {
              label: "Impact net approuvé",
              value: access.canViewSensitive
                ? formatPayrollAmount(summary.totalNet)
                : maskPayrollValue(summary.totalNet, "amount"),
              caption: PAYROLL_CURRENCY,
              icon: faCalendarDays,
            },
          ].map((item) => (
            <div
              key={item.label}
              className={`${RH_CARD} flex items-center justify-between gap-3 p-5`}
            >
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">
                  {item.label}
                </p>
                <p className="mt-2 truncate text-xl font-extrabold text-slate-900 dark:text-white">
                  {item.value}
                </p>
                <p className="mt-1 text-[11px] text-slate-400">{item.caption}</p>
              </div>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#359ADE]/10 text-[#359ADE]">
                <FontAwesomeIcon icon={item.icon} />
              </div>
            </div>
          ))}
        </div>

        <div className={`${RH_CARD} mt-5 overflow-hidden`}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 p-4 dark:border-white/10">
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
                className={`${RH_SEARCH_BASE} min-w-[150px]`}
              >
                {Array.from({ length: 12 }, (_, index) => (
                  <option key={index} value={index + 1}>
                    {formatVariablePeriod(index + 1, year)}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={2000}
                max={2100}
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className={`${RH_SEARCH_BASE} w-[110px]`}
              />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className={`${RH_SEARCH_BASE} min-w-[180px]`}
              >
                <option value="">Tous les statuts</option>
                {Object.entries(PAYROLL_VARIABLE_STATUS_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
              <div className="relative">
                <FontAwesomeIcon
                  icon={faSearch}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Rechercher un collaborateur..."
                  className={`${RH_SEARCH_BASE} pl-9`}
                />
              </div>
            </div>
            <button
              type="button"
              onClick={exportCSV}
              className={`${RH_BTN_SECONDARY} inline-flex items-center gap-2 text-xs`}
            >
              <FontAwesomeIcon icon={faFileDownload} /> Exporter CSV
            </button>
          </div>

          {loading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className={`h-10 w-full ${RH_SKELETON}`} />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1120px] border-collapse text-left text-sm">
                <thead className={`${RH_TH}`}>
                  <tr>
                    <th className="px-4 py-3">Collaborateur</th>
                    <th className="px-4 py-3">Présences / Absences</th>
                    <th className="px-4 py-3">Heures sup.</th>
                    <th className="px-4 py-3">Primes & avantages</th>
                    <th className="px-4 py-3">Remboursement</th>
                    <th className="px-4 py-3">Exonérés / Avances</th>
                    <th className="px-4 py-3">Impact net</th>
                    <th className="px-4 py-3">Statut</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-white/[0.06]">
                  {filteredRows.map((row) => {
                    const impact = row.variable
                      ? computeVariableImpact(row.variable)
                      : null;
                    const sensitive = access.canViewSensitive;
                    return (
                      <tr
                        key={row.user.id}
                        className="transition hover:bg-slate-50/70 dark:hover:bg-white/[0.02]"
                      >
                        <td className={`${RH_TD} px-4 py-3`}>
                          <p className="font-bold text-slate-900 dark:text-white">
                            {row.user.firstname} {row.user.lastname}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {row.dossier?.matricule || row.user.email || "—"}
                          </p>
                        </td>
                        <td className={`${RH_TD} px-4 py-3 tabular-nums`}>
                          {row.variable
                            ? `${row.variable.presentDays} j / ${row.variable.absentDays} j`
                            : "—"}
                          {row.variable && row.variable.approvedLeaveDays > 0 && (
                            <p className="text-[11px] text-slate-400">
                              {row.variable.approvedLeaveDays} j de congés
                            </p>
                          )}
                        </td>
                        <td className={`${RH_TD} px-4 py-3 tabular-nums`}>
                          {row.variable ? `${row.variable.overtimeHours} h` : "—"}
                          {sensitive && impact?.overtimePay ? (
                            <p className="text-[11px] text-slate-400">
                              {formatPayrollAmount(impact.overtimePay)}
                            </p>
                          ) : null}
                        </td>
                        <td className={`${RH_TD} px-4 py-3 tabular-nums`}>
                          {row.variable && sensitive
                            ? formatPayrollAmount(
                                row.variable.primeCommission +
                                  row.variable.avantageEnNature
                              )
                            : row.variable
                              ? maskPayrollValue(1, "amount")
                              : "—"}
                        </td>
                        <td className={`${RH_TD} px-4 py-3 tabular-nums`}>
                          {row.variable && sensitive
                            ? formatPayrollAmount(row.variable.remboursement)
                            : row.variable
                              ? maskPayrollValue(1, "amount")
                              : "—"}
                        </td>
                        <td className={`${RH_TD} px-4 py-3 tabular-nums`}>
                          {row.variable && sensitive ? (
                            <>
                              <p>
                                +{formatPayrollAmount(row.variable.exemptElements)}{" "}
                                exonérés
                              </p>
                              <p className="text-[11px] text-rose-600 dark:text-rose-400">
                                -{formatPayrollAmount(row.variable.advances)} avances
                              </p>
                            </>
                          ) : row.variable ? (
                            maskPayrollValue(1, "amount")
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className={`${RH_TD} px-4 py-3 font-bold tabular-nums`}>
                          {impact && sensitive
                            ? formatPayrollAmount(impact.additionalNet)
                            : impact
                              ? maskPayrollValue(impact.additionalNet, "amount")
                              : "—"}
                        </td>
                        <td className={`${RH_TD} px-4 py-3`}>
                          {row.variable ? (
                            <span
                              className={`inline-flex rounded-md px-2 py-1 text-[10px] font-bold ${statusClass[row.variable.status]}`}
                            >
                              {PAYROLL_VARIABLE_STATUS_LABELS[row.variable.status]}
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400">Non renseigné</span>
                          )}
                        </td>
                        <td className={`${RH_TD} px-4 py-3 text-right`}>
                          <button
                            type="button"
                            onClick={() => setSelected(row)}
                            className={`${RH_BTN_SECONDARY} inline-flex items-center gap-2 px-3 py-1.5 text-xs`}
                          >
                            <FontAwesomeIcon
                              icon={access.canPropose ? faFilePen : faLock}
                            />
                            {access.canPropose ? "Saisir / Approuver" : "Consulter"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredRows.length === 0 && (
                    <tr>
                      <td
                        colSpan={9}
                        className="px-4 py-10 text-center text-sm text-slate-500"
                      >
                        Aucun collaborateur trouvé pour cette période.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {selected && (
        <MonthlyVariablesModal
          user={selected.user}
          variable={selected.variable}
          month={month}
          year={year}
          dossier={selected.dossier}
          access={access}
          onClose={() => setSelected(null)}
          onSaved={(value) => {
            const normalized = normalizeVariable(value as RawVariable) ?? value;
            setRows((prev) =>
              prev.map((row) =>
                row.user.id === normalized.UserId
                  ? { ...row, variable: normalized }
                  : row
              )
            );
          }}
        />
      )}
    </main>
  );
}
