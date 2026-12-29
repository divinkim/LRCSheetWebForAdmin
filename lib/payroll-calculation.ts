import { computeRegulatoryResult } from "@/lib/payroll-regulatory";
import type {
  PayrollBreakdown,
  PayrollBreakdownLine,
  PayrollRemuneration,
  PayrollVariableValues,
} from "@/types/payroll";

export const PAYROLL_DEFAULT_CEILINGS = {
  cnss: 750000,
  cfp: 750000,
} as const;

const toPositive = (value: unknown): number => {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : 0;
};

export function computePayrollBreakdown(
  remuneration: PayrollRemuneration,
  variables?: PayrollVariableValues | null
): PayrollBreakdown {
  const vars: PayrollVariableValues = variables ?? {
    presentDays: 0,
    absentDays: 0,
    lateDays: 0,
    approvedLeaveDays: 0,
    overtimeHours: 0,
    overtimeRate: 0,
    primeCommission: 0,
    avantageEnNature: 0,
    remboursement: 0,
    absenceDeduction: 0,
    exemptElements: 0,
    advances: 0,
  };

  const overtimePay = Math.round(Math.max(0, vars.overtimeHours) * toPositive(vars.overtimeRate));
  const primeCommission = Math.round(toPositive(vars.primeCommission));
  const avantageEnNature = Math.round(toPositive(vars.avantageEnNature));
  const remboursement = Math.round(toPositive(vars.remboursement));
  const absenceDeduction = Math.round(toPositive(vars.absenceDeduction));
  const advances = Math.round(toPositive(vars.advances));
  const exemptElements = Math.round(toPositive(vars.exemptElements));

  const earnings: PayrollBreakdownLine[] = [
    { code: "BASE", label: "Salaire de base", amount: Math.round(toPositive(remuneration.baseSalary)), category: "REMUNERATION" },
    { code: "HOUSING", label: "Indemnité de résidence", amount: Math.round(toPositive(remuneration.housingAllowance)), category: "REMUNERATION" },
    { code: "TRANSPORT", label: "Indemnité de transport", amount: Math.round(toPositive(remuneration.transportAllowance)), category: "REMUNERATION" },
    { code: "OTHER_ALLOWANCES", label: "Autres indemnités", amount: Math.round(toPositive(remuneration.otherAllowances)), category: "REMUNERATION" },
    { code: "BONUSES", label: "Primes contractuelles", amount: Math.round(toPositive(remuneration.bonuses)), category: "REMUNERATION" },
    { code: "OVERTIME", label: `Heures supplémentaires (${Math.max(0, vars.overtimeHours)} h)`, amount: overtimePay, category: "REMUNERATION" },
    { code: "PRIME_COMMISSION", label: "Prime / commission", amount: primeCommission, category: "REMUNERATION" },
    { code: "IN_KIND", label: "Avantage en nature", amount: avantageEnNature, category: "REMUNERATION" },
    { code: "ABSENCE", label: "Retenue absences / retards", amount: -absenceDeduction, category: "RETENUE" },
  ];

  const gross = Math.max(0, earnings.reduce((total, line) => total + line.amount, 0));
  const exemptEarnings = Math.min(
    gross,
    Math.round(toPositive(remuneration.exemptAllowance)) + exemptElements
  );
  const taxableBase = Math.max(0, gross - exemptEarnings);

  const cnssCap = toPositive(remuneration.cnssCeiling);
  const cfpCap = toPositive(remuneration.cfpCeiling);
  const cnssBase = Math.min(taxableBase, cnssCap || Number.POSITIVE_INFINITY);
  const cfpBase = Math.min(taxableBase, cfpCap || Number.POSITIVE_INFINITY);
  const irppBase = taxableBase;

  const regulatory = computeRegulatoryResult(remuneration, taxableBase, gross);
  const lineAmount = (code: string) =>
    regulatory.employeeLines.find((line) => line.code === code)?.amount ?? 0;
  const employerLineAmount = (code: string) =>
    regulatory.employerLines.find((line) => line.code === code)?.amount ?? 0;
  const adjustmentsTotal = [...regulatory.employeeLines, ...regulatory.employerLines]
    .filter((line) => line.category === "ADJUSTMENT")
    .reduce((sum, line) => sum + line.amount, 0);

  const employeeCnss = lineAmount("CNSS_EMPLOYEE");
  const employerCnss = employerLineAmount("CNSS_EMPLOYER");
  const cfp = employerLineAmount("CFP_EMPLOYER");
  const cfpEmployee = lineAmount("CFP_EMPLOYEE");
  const irpp = lineAmount("ITS");
  const rpp = lineAmount("RPP");
  const legalDeduction = lineAmount("LEGAL_DEDUCTION");
  const employerContribution = employerLineAmount("EMPLOYER_CONTRIBUTION");
  const otherDeductions = lineAmount("OTHER_DEDUCTIONS");
  const totalEmployeeDeductions = regulatory.totalEmployee;
  const totalEmployerCharges = regulatory.totalEmployer;

  const exemptLines: PayrollBreakdownLine[] = [
    { code: "EXEMPT_EARNINGS", label: "Éléments exonérés du brut", amount: exemptEarnings, category: "EXONERE" },
    { code: "REMBOURSEMENT", label: "Remboursements de frais", amount: remboursement, category: "REMBOURSEMENT" },
  ];

  return {
    earnings,
    gross,
    exemptEarnings,
    taxableBase,
    socialBases: {
      cnss: cnssBase,
      cfp: cfpBase,
      irpp: irppBase,
      cnssCeiling: cnssCap,
      cfpCeiling: cfpCap,
      cnssCapped: regulatory.employeeLines.some((line) => line.code === "CNSS_EMPLOYEE" && line.capped),
      cfpCapped: cfpCap > 0 && taxableBase > cfpCap,
    },
    charges: {
      employeeCnss,
      employerCnss,
      cfp,
      cfpEmployee,
      irpp,
      rpp,
      legalDeduction,
      employerContribution,
      otherDeductions,
      adjustmentsTotal,
      roundingDelta: regulatory.roundingDelta,
      totalEmployeeDeductions,
      totalEmployerCharges,
    },
    regulatory,
    exemptLines,
    reimbursements: remboursement,
    advances,
    absenceDeduction,
    netToPay: Math.max(0, gross - totalEmployeeDeductions - advances + remboursement),
    totalEmployerCost: gross + totalEmployerCharges,
  };
}
