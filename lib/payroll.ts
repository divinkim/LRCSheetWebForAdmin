import type {
  PayrollCharges,
  PayrollClassification,
  PayrollContractKind,
  PayrollDossier,
  PayrollDossierInput,
  PayrollExceptionCode,
  PayrollMonthVariable,
  PayrollPaymentMethod,
  PayrollRemuneration,
  PayrollResidenceStatus,
  PayrollTaxSituation,
  PayrollVariableHistoryEntry,
  PayrollVariableImpact,
  PayrollVariableInput,
  PayrollVariableStatus,
  PayrollVariableValues,
} from "@/types/payroll";
import { PAYROLL_DEFAULT_CEILINGS, computePayrollBreakdown } from "@/lib/payroll-calculation";
import { PAYROLL_DEFAULT_ITS_BRACKETS } from "@/lib/payroll-regulatory";

export const PAYROLL_CURRENCY = "FCFA";

export const PAYROLL_CLASSIFICATION_OPTIONS: { value: PayrollClassification; label: string }[] = [
  { value: "DIRECTION", label: "Direction" },
  { value: "CADRE", label: "Cadre" },
  { value: "AGENT_MAITRISE", label: "Agent de maîtrise" },
  { value: "EMPLOYE", label: "Employé" },
  { value: "OUVRIER", label: "Ouvrier" },
];

export const PAYROLL_CONTRACT_KIND_OPTIONS: { value: PayrollContractKind; label: string }[] = [
  { value: "CDI", label: "CDI" },
  { value: "CDD", label: "CDD" },
  { value: "STAGE", label: "Stage" },
  { value: "ALTERNANCE", label: "Alternance" },
  { value: "MISSION", label: "Mission / Prestation" },
];

export const PAYROLL_TAX_SITUATION_OPTIONS: { value: PayrollTaxSituation; label: string }[] = [
  { value: "CELIBATAIRE", label: "Célibataire" },
  { value: "MARIE", label: "Marié(e)" },
  { value: "UNION_LIBRE", label: "En union libre" },
  { value: "DIVORCE", label: "Divorcé(e)" },
  { value: "VEUF", label: "Veuf / Veuve" },
];

export const PAYROLL_RESIDENCE_STATUS_OPTIONS: { value: PayrollResidenceStatus; label: string }[] = [
  { value: "PROPRIETAIRE", label: "Propriétaire" },
  { value: "LOCATAIRE", label: "Locataire" },
  { value: "LOGEMENT_ENTREPRISE", label: "Logement d'entreprise" },
  { value: "AUTRE", label: "Autre" },
];

export const PAYROLL_PAYMENT_METHOD_OPTIONS: { value: PayrollPaymentMethod; label: string }[] = [
  { value: "BANK_TRANSFER", label: "Virement bancaire" },
  { value: "MOBILE_MONEY", label: "Mobile Money" },
  { value: "CASH", label: "Espèces" },
  { value: "CHECK", label: "Chèque" },
];

export const DEFAULT_REMUNERATION: PayrollRemuneration = {
  baseSalary: 0,
  housingAllowance: 0,
  transportAllowance: 0,
  otherAllowances: 0,
  bonuses: 0,
  cnssEmployeeRate: 4,
  cnssEmployerRate: 15.05,
  cfpRate: 1,
  otherDeductions: 0,
  cnssCeiling: PAYROLL_DEFAULT_CEILINGS.cnss,
  cfpCeiling: PAYROLL_DEFAULT_CEILINGS.cfp,
  exemptAllowance: 0,
  cfpEmployeeRate: 0,
  irppRate: 0,
  itsAbattement: 0,
  itsBrackets: PAYROLL_DEFAULT_ITS_BRACKETS,
  rppRate: 0,
  rppFixedAmount: 0,
  legalDeduction: 0,
  employerContributionRate: 0,
  employerContributionLabel: "Contribution employeur complémentaire",
  roundingMode: "UNIT",
  adjustments: [],
  exceptions: [],
};

const toPositiveNumber = (value: unknown): number => {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : 0;
};

export const formatPayrollAmount = (value: number | null | undefined): string =>
  `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(toPositiveNumber(value))} ${PAYROLL_CURRENCY}`;

export const getPayrollOptionLabel = <T extends { value: string; label: string }>(
  options: T[],
  value: string | null | undefined,
  fallback = "—"
): string => options.find((option) => option.value === value)?.label ?? (value || fallback);

export const PAYROLL_VARIABLE_STATUS_LABELS: Record<PayrollVariableStatus, string> = {
  DRAFT: "Brouillon",
  PENDING: "En attente d'approbation",
  APPROVED: "Approuvé",
  REJECTED: "Rejeté",
};

export function createEmptyVariableValues(): PayrollVariableValues {
  return {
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
}

export function createEmptyVariableInput(
  UserId: number,
  EnterpriseId: number | null,
  month: number,
  year: number
): PayrollVariableInput {
  return {
    UserId,
    EnterpriseId,
    month,
    year,
    ...createEmptyVariableValues(),
    notes: "",
  };
}

export function normalizeVariableInput(value: unknown): PayrollVariableInput {
  const raw = (typeof value === "object" && value !== null ? value : {}) as Record<string, unknown>;
  const month = Math.min(12, Math.max(1, Math.round(Number(raw.month ?? new Date().getMonth() + 1) || 1)));
  const year = Math.round(Number(raw.year ?? new Date().getFullYear()) || new Date().getFullYear());

  const nonNegative = (key: keyof PayrollVariableValues) => toPositiveNumber(raw[key]);

  return {
    UserId: Number(raw.UserId ?? 0),
    EnterpriseId: raw.EnterpriseId ? Number(raw.EnterpriseId) : null,
    month,
    year,
    presentDays: nonNegative("presentDays"),
    absentDays: nonNegative("absentDays"),
    lateDays: nonNegative("lateDays"),
    approvedLeaveDays: nonNegative("approvedLeaveDays"),
    overtimeHours: Math.round(Number(raw.overtimeHours ?? 0) || 0),
    overtimeRate: nonNegative("overtimeRate"),
    primeCommission: nonNegative("primeCommission"),
    avantageEnNature: nonNegative("avantageEnNature"),
    remboursement: nonNegative("remboursement"),
    absenceDeduction: nonNegative("absenceDeduction"),
    exemptElements: nonNegative("exemptElements"),
    advances: nonNegative("advances"),
    notes: raw.notes === null || raw.notes === undefined ? "" : String(raw.notes).trim(),
    submit: raw.submit === true,
  };
}

export function validateVariableInput(input: PayrollVariableInput): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!Number.isInteger(Number(input.UserId)) || Number(input.UserId) <= 0) {
    errors.UserId = "Collaborateur invalide";
  }
  if (input.month < 1 || input.month > 12) {
    errors.month = "Mois invalide";
  }
  if (input.year < 2000 || input.year > 2100) {
    errors.year = "Année invalide";
  }
  if (input.presentDays < 0 || input.absentDays < 0 || input.lateDays < 0) {
    errors.presentDays = "Les jours de présence et d'absence doivent être positifs";
  }
  if (input.overtimeHours < 0) {
    errors.overtimeHours = "Les heures supplémentaires doivent être positives";
  }
  return errors;
}

export function computeVariableImpact(values: PayrollVariableValues): PayrollVariableImpact {
  const overtimePay = Math.round(Math.max(0, values.overtimeHours) * toPositiveNumber(values.overtimeRate));
  const primeCommission = Math.round(toPositiveNumber(values.primeCommission));
  const avantageEnNature = Math.round(toPositiveNumber(values.avantageEnNature));
  const remboursement = Math.round(toPositiveNumber(values.remboursement));
  const absenceDeduction = Math.round(toPositiveNumber(values.absenceDeduction));
  const exemptElements = Math.round(toPositiveNumber(values.exemptElements));
  const advances = Math.round(toPositiveNumber(values.advances));

  const taxableVariable = overtimePay + primeCommission + avantageEnNature;
  const additionalGross = taxableVariable - absenceDeduction;
  const additionalNet = additionalGross + remboursement - advances;

  return {
    overtimePay,
    taxableVariable,
    nonTaxableVariable: remboursement,
    additionalGross,
    absenceDeduction,
    exemptElements,
    advances,
    additionalNet,
  };
}

export function computePayrollCharges(
  remuneration: PayrollRemuneration,
  variables?: PayrollVariableValues | null
): PayrollCharges {
  const breakdown = computePayrollBreakdown(remuneration, variables);
  return {
    grossSalary: breakdown.gross,
    taxableBase: breakdown.taxableBase,
    employeeCnss: breakdown.charges.employeeCnss,
    employerCnss: breakdown.charges.employerCnss,
    cfp: breakdown.charges.cfp,
    irpp: breakdown.charges.irpp,
    otherDeductions: breakdown.charges.otherDeductions,
    its: breakdown.charges.irpp,
    rpp: breakdown.charges.rpp,
    legalDeduction: breakdown.charges.legalDeduction,
    cfpEmployee: breakdown.charges.cfpEmployee,
    employerContribution: breakdown.charges.employerContribution,
    adjustmentsTotal: breakdown.charges.adjustmentsTotal,
    roundingDelta: breakdown.charges.roundingDelta,
    totalEmployeeDeductions: breakdown.charges.totalEmployeeDeductions,
    netToPay: breakdown.netToPay,
    totalEmployerCharges: breakdown.charges.totalEmployerCharges,
    totalEmployerCost: breakdown.totalEmployerCost,
    ...(variables ? { variableImpact: computeVariableImpact(variables) } : {}),
    breakdown,
  };
}

export function formatVariablePeriod(month: number, year: number): string {
  const label = PAYSLIP_MONTH_LABELS[month - 1] ?? String(month);
  return `${label} ${year}`;
}

const PAYSLIP_MONTH_LABELS = [
  "Janvier",
  "Février",
  "Mars",
  "Avril",
  "Mai",
  "Juin",
  "Juillet",
  "Août",
  "Septembre",
  "Octobre",
  "Novembre",
  "Décembre",
];

export function createEmptyPayrollInput(UserId: number, EnterpriseId: number | null): PayrollDossierInput {
  return {
    UserId,
    EnterpriseId,
    matricule: "",
    cnssNumber: "",
    contractKind: "CDI",
    contractReference: "",
    classification: "EMPLOYE",
    classificationGrade: "",
    hireDate: "",
    exitDate: null,
    residenceAddress: "",
    residenceCity: "",
    residenceCountry: "",
    residenceStatus: "LOCATAIRE",
    taxId: "",
    taxSituation: "CELIBATAIRE",
    dependentsCount: 0,
    costCenterCode: "",
    costCenterLabel: "",
    paymentMethod: "BANK_TRANSFER",
    bankName: "",
    bankAccount: "",
    paymentBeneficiary: "",
    remuneration: { ...DEFAULT_REMUNERATION },
  };
}

export function normalizePayrollInput(value: unknown): PayrollDossierInput {
  const raw = (typeof value === "object" && value !== null ? value : {}) as Record<string, unknown>;
  const remunerationRaw = (typeof raw.remuneration === "object" && raw.remuneration !== null
    ? raw.remuneration
    : {}) as Record<string, unknown>;
  const UserId = Number(raw.UserId ?? raw.userId ?? 0);
  const enterpriseRaw = raw.EnterpriseId ?? raw.enterpriseId;
  const base = createEmptyPayrollInput(UserId, enterpriseRaw ? Number(enterpriseRaw) : null);

  const text = (key: keyof PayrollDossierInput) => {
    const camel = key.charAt(0).toLowerCase() + key.slice(1);
    const value = raw[key] ?? raw[camel];
    return value === null || value === undefined ? "" : String(value).trim();
  };

  return {
    ...base,
    UserId,
    EnterpriseId: enterpriseRaw ? Number(enterpriseRaw) : null,
    matricule: text("matricule"),
    cnssNumber: text("cnssNumber"),
    contractKind: (text("contractKind") || base.contractKind) as PayrollDossierInput["contractKind"],
    contractReference: text("contractReference"),
    classification: (text("classification") || base.classification) as PayrollDossierInput["classification"],
    classificationGrade: text("classificationGrade"),
    hireDate: text("hireDate"),
    exitDate: text("exitDate") || null,
    residenceAddress: text("residenceAddress"),
    residenceCity: text("residenceCity"),
    residenceCountry: text("residenceCountry"),
    residenceStatus: (text("residenceStatus") || base.residenceStatus) as PayrollDossierInput["residenceStatus"],
    taxId: text("taxId"),
    taxSituation: (text("taxSituation") || base.taxSituation) as PayrollDossierInput["taxSituation"],
    dependentsCount: Math.max(0, Math.round(Number(raw.dependentsCount ?? 0) || 0)),
    costCenterCode: text("costCenterCode"),
    costCenterLabel: text("costCenterLabel"),
    paymentMethod: (text("paymentMethod") || base.paymentMethod) as PayrollDossierInput["paymentMethod"],
    bankName: text("bankName"),
    bankAccount: text("bankAccount"),
    paymentBeneficiary: text("paymentBeneficiary"),
    notes: text("notes"),
    remuneration: {
      baseSalary: toPositiveNumber(remunerationRaw.baseSalary),
      housingAllowance: toPositiveNumber(remunerationRaw.housingAllowance),
      transportAllowance: toPositiveNumber(remunerationRaw.transportAllowance),
      otherAllowances: toPositiveNumber(remunerationRaw.otherAllowances),
      bonuses: toPositiveNumber(remunerationRaw.bonuses),
      cnssEmployeeRate: toPositiveNumber(remunerationRaw.cnssEmployeeRate ?? DEFAULT_REMUNERATION.cnssEmployeeRate),
      cnssEmployerRate: toPositiveNumber(remunerationRaw.cnssEmployerRate ?? DEFAULT_REMUNERATION.cnssEmployerRate),
      cfpRate: toPositiveNumber(remunerationRaw.cfpRate ?? DEFAULT_REMUNERATION.cfpRate),
      cfpEmployeeRate: toPositiveNumber(remunerationRaw.cfpEmployeeRate ?? DEFAULT_REMUNERATION.cfpEmployeeRate),
      irppRate: toPositiveNumber(remunerationRaw.irppRate ?? DEFAULT_REMUNERATION.irppRate),
      itsAbattement: toPositiveNumber(remunerationRaw.itsAbattement),
      itsBrackets: Array.isArray(remunerationRaw.itsBrackets)
        ? (remunerationRaw.itsBrackets as Record<string, unknown>[])
            .map((bracket) => ({
              limit: Math.max(0, Math.round(Number(bracket?.limit ?? 0) || 0)),
              rate: Math.max(0, Number(bracket?.rate ?? 0) || 0),
            }))
            .filter((bracket) => bracket.rate > 0 || bracket.limit > 0)
        : [...DEFAULT_REMUNERATION.itsBrackets],
      rppRate: toPositiveNumber(remunerationRaw.rppRate),
      rppFixedAmount: toPositiveNumber(remunerationRaw.rppFixedAmount),
      legalDeduction: toPositiveNumber(remunerationRaw.legalDeduction),
      employerContributionRate: toPositiveNumber(remunerationRaw.employerContributionRate),
      employerContributionLabel:
        remunerationRaw.employerContributionLabel === undefined ||
        remunerationRaw.employerContributionLabel === null
          ? DEFAULT_REMUNERATION.employerContributionLabel
          : String(remunerationRaw.employerContributionLabel).trim() ||
            DEFAULT_REMUNERATION.employerContributionLabel,
      otherDeductions: toPositiveNumber(remunerationRaw.otherDeductions),
      cnssCeiling:
        remunerationRaw.cnssCeiling === undefined || remunerationRaw.cnssCeiling === null
          ? DEFAULT_REMUNERATION.cnssCeiling
          : toPositiveNumber(remunerationRaw.cnssCeiling),
      cfpCeiling:
        remunerationRaw.cfpCeiling === undefined || remunerationRaw.cfpCeiling === null
          ? DEFAULT_REMUNERATION.cfpCeiling
          : toPositiveNumber(remunerationRaw.cfpCeiling),
      exemptAllowance: toPositiveNumber(remunerationRaw.exemptAllowance),
      roundingMode: (["UNIT", "TEN", "HUNDRED"].includes(String(remunerationRaw.roundingMode))
        ? remunerationRaw.roundingMode
        : DEFAULT_REMUNERATION.roundingMode) as PayrollRemuneration["roundingMode"],
      adjustments: Array.isArray(remunerationRaw.adjustments)
        ? (remunerationRaw.adjustments as Record<string, unknown>[]).map((adjustment, index) => ({
            id: String(adjustment?.id ?? `ADJ-${index + 1}`),
            label: String(adjustment?.label ?? "Régularisation").trim() || "Régularisation",
            side: adjustment?.side === "EMPLOYER" ? "EMPLOYER" : "EMPLOYEE",
            amount: Number(adjustment?.amount ?? 0) || 0,
            reason: String(adjustment?.reason ?? "").trim(),
            createdAt: adjustment?.createdAt ? String(adjustment.createdAt) : undefined,
          }))
        : [],
      exceptions: Array.isArray(remunerationRaw.exceptions)
        ? (remunerationRaw.exceptions as Record<string, unknown>[])
            .filter((exception) =>
              [
                "EXEMPT_CNSS",
                "NO_CEILING_CNSS",
                "CUSTOM_CNSS_CEILING",
                "EXEMPT_CFP",
                "EXEMPT_ITS",
                "CUSTOM_ITS_RATE",
                "EXEMPT_RPP",
              ].includes(String(exception?.code))
            )
            .map((exception) => ({
              code: String(exception.code) as PayrollExceptionCode,
              reason: String(exception?.reason ?? "").trim(),
              active: Boolean(exception?.active),
              ceiling: exception?.ceiling === undefined ? undefined : toPositiveNumber(exception.ceiling),
              rate: exception?.rate === undefined ? undefined : Math.max(0, Number(exception.rate) || 0),
            }))
        : [],
    },
  };
}

export function validatePayrollInput(input: PayrollDossierInput): Record<string, string> {
  const errors: Record<string, string> = {};

  if (!Number.isInteger(Number(input.UserId)) || Number(input.UserId) <= 0) {
    errors.UserId = "Collaborateur invalide";
  }
  if (!String(input.matricule ?? "").trim()) {
    errors.matricule = "Le matricule est obligatoire";
  }
  if (!String(input.cnssNumber ?? "").trim()) {
    errors.cnssNumber = "Le numéro CNSS est obligatoire";
  }
  if (!String(input.contractReference ?? "").trim()) {
    errors.contractReference = "La référence du contrat est obligatoire";
  }
  if (!String(input.hireDate ?? "").trim()) {
    errors.hireDate = "La date d'entrée est obligatoire";
  }
  if (input.exitDate) {
    if (!input.hireDate || new Date(input.exitDate) < new Date(input.hireDate)) {
      errors.exitDate = "La date de sortie doit être postérieure à la date d'entrée";
    }
  }
  if (!String(input.residenceCity ?? "").trim() || !String(input.residenceAddress ?? "").trim()) {
    errors.residenceAddress = "L'adresse et la ville de résidence sont obligatoires";
  }
  if (!String(input.costCenterCode ?? "").trim()) {
    errors.costCenterCode = "Le code du centre de coût est obligatoire";
  }
  if (!String(input.paymentBeneficiary ?? "").trim()) {
    errors.paymentBeneficiary = "Le bénéficiaire du paiement est obligatoire";
  }
  if (input.paymentMethod === "BANK_TRANSFER") {
    if (!String(input.bankName ?? "").trim() || !String(input.bankAccount ?? "").trim()) {
      errors.bankAccount = "La banque et le numéro de compte sont obligatoires pour un virement";
    }
  }
  if (toPositiveNumber(input.remuneration?.baseSalary) <= 0) {
    errors.baseSalary = "Le salaire de base doit être supérieur à 0";
  }
  if (Number(input.dependentsCount ?? 0) < 0) {
    errors.dependentsCount = "Le nombre de personnes à charge est invalide";
  }

  return errors;
}

export function normalizePayrollDossier(raw: unknown): PayrollDossier | null {
  if (typeof raw !== "object" || raw === null) return null;
  const source = raw as Record<string, unknown>;
  const UserId = Number(source.UserId ?? source.userId);
  if (!Number.isInteger(UserId) || UserId <= 0) return null;

  const id = Number(source.id);
  return {
    ...normalizePayrollInput(source),
    ...(Number.isInteger(id) && id > 0 ? { id } : {}),
    createdAt: source.createdAt ? String(source.createdAt) : undefined,
    updatedAt: source.updatedAt ? String(source.updatedAt) : undefined,
  };
}

export function normalizePayrollVariable(raw: unknown): PayrollMonthVariable | null {
  if (typeof raw !== "object" || raw === null) return null;
  const source = raw as Record<string, unknown>;
  const UserId = Number(source.UserId ?? source.userId);
  if (!Number.isInteger(UserId) || UserId <= 0) return null;

  const { submit: _submit, ...values } = normalizeVariableInput(source);
  const enterpriseRaw = source.EnterpriseId ?? source.enterpriseId;
  const statusRaw = String(source.status ?? "DRAFT").toUpperCase();
  const status = (
    ["DRAFT", "PENDING", "APPROVED", "REJECTED"].includes(statusRaw)
      ? statusRaw
      : "DRAFT"
  ) as PayrollVariableStatus;
  const optionalDate = (key: string) =>
    source[key] === null || source[key] === undefined ? null : String(source[key]);
  const optionalText = (key: string) =>
    source[key] === null || source[key] === undefined ? null : String(source[key]).trim() || null;

  return {
    ...values,
    id: Number(source.id) || 0,
    UserId,
    EnterpriseId: enterpriseRaw ? Number(enterpriseRaw) : null,
    status,
    submittedBy: optionalText("submittedBy"),
    submittedAt: optionalDate("submittedAt"),
    approvedBy: optionalText("approvedBy"),
    approvedAt: optionalDate("approvedAt"),
    rejectedReason: optionalText("rejectedReason"),
    history: Array.isArray(source.history)
      ? (source.history as PayrollVariableHistoryEntry[])
      : [],
    createdAt: String(source.createdAt ?? ""),
    updatedAt: String(source.updatedAt ?? ""),
  };
}
