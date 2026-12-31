import { PAYROLL_CURRENCY, createEmptyVariableValues } from "@/lib/payroll";
import { computePayrollBreakdown } from "@/lib/payroll-calculation";
import type {
  PayrollAnnualCumulative,
  PayrollAnnualMonth,
  PayrollBulletin,
  PayrollBulletinLine,
  PayrollBulletinValidationEvent,
  PayrollBulletinValidationStatus,
  PayrollBreakdown,
  PayrollDossier,
  PayrollMonthVariable,
  PayrollRemuneration,
  PayrollVariableValues,
} from "@/types/payroll";

const toNumber = (value: unknown): number => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const isoPeriodStart = (month: number, year: number) =>
  `${year}-${String(month).padStart(2, "0")}-01`;

const isoPeriodEnd = (month: number, year: number) => {
  const lastDay = new Date(year, month, 0);
  return `${lastDay.getFullYear()}-${String(lastDay.getMonth() + 1).padStart(2, "0")}-${String(
    lastDay.getDate()
  ).padStart(2, "0")}`;
};

const escapeCSV = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;

export function buildBulletinLines(breakdown: PayrollBreakdown): {
  gains: PayrollBulletinLine[];
  deductions: PayrollBulletinLine[];
  employerLines: PayrollBulletinLine[];
} {
  const gains: PayrollBulletinLine[] = breakdown.earnings
    .filter((line) => line.amount !== 0)
    .map((line) => ({
      code: line.code,
      label: line.label,
      kind: "GAIN",
      base: breakdown.gross,
      rate: 0,
      amount: line.amount,
    }));

  const deductions: PayrollBulletinLine[] = [];
  for (const line of breakdown.regulatory.employeeLines) {
    if (line.amount === 0) continue;
    deductions.push({
      code: line.code,
      label: line.label,
      kind: "RETENUE",
      base: line.base,
      rate: line.rate,
      amount: line.amount,
    });
  }

  if (breakdown.advances > 0) {
    deductions.push({
      code: "ADVANCES",
      label: "Avances / acompte sur salaire",
      kind: "RETENUE",
      base: 0,
      rate: 0,
      amount: breakdown.advances,
    });
  }

  if (breakdown.reimbursements > 0) {
    gains.push({
      code: "REMBOURSEMENT",
      label: "Remboursements de frais",
      kind: "GAIN",
      base: 0,
      rate: 0,
      amount: breakdown.reimbursements,
    });
  }

  const employerLines: PayrollBulletinLine[] = breakdown.regulatory.employerLines
    .filter((line) => line.amount !== 0)
    .map((line) => ({
      code: line.code,
      label: line.label,
      kind: "CHARGE_PATRONALE",
      base: line.base,
      rate: line.rate,
      amount: line.amount,
    }));

  return { gains, deductions, employerLines };
}

export function buildBulletinValidationTrail(params: {
  dossier?: PayrollDossier | null;
  approvedVariable?: PayrollMonthVariable | null;
  localValidation?: PayrollBulletinValidationEvent | null;
}): PayrollBulletinValidationEvent[] {
  const events: PayrollBulletinValidationEvent[] = [];
  const { dossier, approvedVariable, localValidation } = params;

  if (dossier?.createdAt) {
    events.push({
      kind: "DOSSIER",
      actor: "Système",
      actorRole: "DOSSIER_PAIE",
      at: dossier.createdAt,
      note: "Création du dossier de paie",
    });
  }

  if (approvedVariable) {
    const history = Array.isArray(approvedVariable.history) ? approvedVariable.history : [];
    for (const entry of history) {
      events.push({
        kind: "VARIABLES",
        actor: entry.actor || "Système",
        actorRole: entry.actorRole || "VARIABLES_PAIE",
        at: entry.at,
        note: `Variables mensuelles : ${entry.action} (${entry.status})`,
      });
    }
    if (history.length === 0) {
      if (approvedVariable.submittedAt) {
        events.push({
          kind: "VARIABLES",
          actor: approvedVariable.submittedBy || "Système",
          actorRole: "VARIABLES_PAIE",
          at: approvedVariable.submittedAt,
          note: "Variables mensuelles soumises",
        });
      }
      if (approvedVariable.approvedAt) {
        events.push({
          kind: "VARIABLES",
          actor: approvedVariable.approvedBy || "Système",
          actorRole: "ADMIN_PAIE",
          at: approvedVariable.approvedAt,
          note: "Variables mensuelles approuvées",
        });
      }
    }
  }

  if (localValidation) events.push(localValidation);

  return events
    .filter((event) => Boolean(event.at) && !Number.isNaN(new Date(event.at).getTime()))
    .sort((first, second) => new Date(first.at).getTime() - new Date(second.at).getTime());
}

export function computeAnnualCumulative(
  remuneration: PayrollRemuneration,
  monthlyVariables: { month: number; variables: PayrollVariableValues }[]
): PayrollAnnualCumulative {
  const byMonth = new Map<number, PayrollVariableValues>();
  for (const entry of monthlyVariables) {
    if (entry.month >= 1 && entry.month <= 12) byMonth.set(entry.month, entry.variables);
  }

  const months: PayrollAnnualMonth[] = [...byMonth.keys()]
    .sort((first, second) => first - second)
    .map((month) => {
      const breakdown = computePayrollBreakdown(
        remuneration,
        byMonth.get(month) ?? createEmptyVariableValues()
      );
      return {
        month,
        gross: breakdown.gross,
        exemptEarnings: breakdown.exemptEarnings,
        taxableNet: breakdown.taxableBase,
        employeeDeductions: breakdown.charges.totalEmployeeDeductions,
        netToPay: breakdown.netToPay,
        employerCharges: breakdown.charges.totalEmployerCharges,
        totalEmployerCost: breakdown.totalEmployerCost,
      };
    });

  const sum = (pick: (month: PayrollAnnualMonth) => number) =>
    months.reduce((total, month) => total + pick(month), 0);

  return {
    monthsCount: months.length,
    gross: sum((month) => month.gross),
    exemptEarnings: sum((month) => month.exemptEarnings),
    taxableNet: sum((month) => month.taxableNet),
    employeeDeductions: sum((month) => month.employeeDeductions),
    netToPay: sum((month) => month.netToPay),
    employerCharges: sum((month) => month.employerCharges),
    totalEmployerCost: sum((month) => month.totalEmployerCost),
    months,
  };
}

export interface BuildPayrollBulletinOptions {
  reference: string;
  period: { month: number; year: number };
  remuneration: PayrollRemuneration;
  variables: PayrollVariableValues | null;
  annualVariables: { month: number; variables: PayrollVariableValues }[];
  dossier?: PayrollDossier | null;
  approvedVariable?: PayrollMonthVariable | null;
  localValidation?: PayrollBulletinValidationEvent | null;
  currency?: string;
  generatedAt?: string;
  paymentDate?: string | null;
}

export function buildPayrollBulletin(options: BuildPayrollBulletinOptions): PayrollBulletin {
  const breakdown = computePayrollBreakdown(options.remuneration, options.variables);
  const { gains, deductions, employerLines } = buildBulletinLines(breakdown);
  const annualCumulative = computeAnnualCumulative(
    options.remuneration,
    options.annualVariables
  );
  const validationTrail = buildBulletinValidationTrail({
    dossier: options.dossier,
    approvedVariable: options.approvedVariable,
    localValidation: options.localValidation,
  });
  const validationStatus: PayrollBulletinValidationStatus = options.localValidation?.kind === "VALIDE"
    ? "VALIDE"
    : "BROUILLON";

  return {
    reference: options.reference,
    period: options.period,
    dates: {
      periodStart: isoPeriodStart(options.period.month, options.period.year),
      periodEnd: isoPeriodEnd(options.period.month, options.period.year),
      generatedAt: options.generatedAt ?? new Date().toISOString(),
      paymentDate: options.paymentDate ?? null,
    },
    currency: options.currency ?? PAYROLL_CURRENCY,
    gross: breakdown.gross,
    lines: [...gains, ...deductions, ...employerLines],
    gains,
    deductions,
    employerLines,
    exemptEarnings: breakdown.exemptEarnings,
    taxableNet: breakdown.taxableBase,
    totalEmployeeDeductions: breakdown.charges.totalEmployeeDeductions,
    advances: breakdown.advances,
    reimbursements: breakdown.reimbursements,
    netToPay: breakdown.netToPay,
    totalEmployerCharges: breakdown.charges.totalEmployerCharges,
    totalEmployerCost: breakdown.totalEmployerCost,
    annualCumulative,
    validationTrail,
    validationStatus,
    paymentStatus: "NON_PAYE",
    paymentInstruction: {
      method: options.dossier?.paymentMethod ?? "BANK_TRANSFER",
      bankName: options.dossier?.bankName ?? "",
      bankAccount: options.dossier?.bankAccount ?? "",
      beneficiary: options.dossier?.paymentBeneficiary ?? "",
    },
  };
}

export function serializePaymentExportCSV(params: {
  bulletin: PayrollBulletin;
  employee: { UserId: number; matricule: string; name: string; post: string };
}): string {
  const { bulletin, employee } = params;
  const lastValidation = [...bulletin.validationTrail]
    .reverse()
    .find((event) => event.kind === "VALIDE" || event.kind === "EXPORTÉ");

  const headers = [
    "Référence bulletin",
    "Période",
    "Date début",
    "Date fin",
    "Matricule",
    "Collaborateur",
    "Poste",
    "Mode de paiement",
    "Banque",
    "Compte",
    "Bénéficiaire",
    `Brut (${bulletin.currency})`,
    `Net imposable (${bulletin.currency})`,
    `Retenues salariales (${bulletin.currency})`,
    `Net à payer (${bulletin.currency})`,
    `Charges employeur (${bulletin.currency})`,
    `Coût employeur (${bulletin.currency})`,
    `Cumul annuel brut (${bulletin.currency})`,
    `Cumul annuel net à payer (${bulletin.currency})`,
    "Statut validation",
    "Validé par",
    "Rôle validateur",
    "Date validation",
    "Date génération",
    "Date paiement",
    "Statut paiement",
    "Avertissement",
  ];

  const row = [
    bulletin.reference,
    `${String(bulletin.period.month).padStart(2, "0")}/${bulletin.period.year}`,
    bulletin.dates.periodStart,
    bulletin.dates.periodEnd,
    employee.matricule,
    employee.name,
    employee.post,
    bulletin.paymentInstruction.method,
    bulletin.paymentInstruction.bankName,
    bulletin.paymentInstruction.bankAccount,
    bulletin.paymentInstruction.beneficiary,
    toNumber(bulletin.gross),
    toNumber(bulletin.taxableNet),
    toNumber(bulletin.totalEmployeeDeductions + bulletin.advances),
    toNumber(bulletin.netToPay),
    toNumber(bulletin.totalEmployerCharges),
    toNumber(bulletin.totalEmployerCost),
    toNumber(bulletin.annualCumulative.gross),
    toNumber(bulletin.annualCumulative.netToPay),
    bulletin.validationStatus,
    lastValidation?.actor ?? "",
    lastValidation?.actorRole ?? "",
    lastValidation?.at ?? "",
    bulletin.dates.generatedAt,
    bulletin.dates.paymentDate ?? "",
    bulletin.paymentStatus,
    "EXPORT UNIQUEMENT - AUCUN PAIEMENT AUTOMATIQUE",
  ];

  return `\uFEFF${[headers.map(escapeCSV).join(","), row.map(escapeCSV).join(",")].join("\r\n")}`;
}
