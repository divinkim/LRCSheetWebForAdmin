import type {
  PayrollAccess,
  PayrollDossier,
  PayrollMonthVariable,
  PayrollVariableAccess,
  PayrollVariableHistoryEntry,
  PayrollVariableValues,
} from "@/types/payroll";

export const PAYROLL_VIEW_ROLES = [
  "SUPER_ADMIN_PLATFORM",
  "SUPER_ADMIN_ENTERPRISE",
  "ENTERPRISE_ADMIN",
] as const;

export const PAYROLL_SENSITIVE_ROLES = [
  "SUPER_ADMIN_PLATFORM",
  "SUPER_ADMIN_ENTERPRISE",
] as const;

export const PAYROLL_EDIT_ROLES = [
  "SUPER_ADMIN_PLATFORM",
  "SUPER_ADMIN_ENTERPRISE",
] as const;

export const SENSITIVE_PAYROLL_FIELDS = [
  "cnssNumber",
  "residenceAddress",
  "taxId",
  "taxSituation",
  "dependentsCount",
  "bankName",
  "bankAccount",
  "paymentBeneficiary",
  "remuneration",
] as const;

export const SENSITIVE_VARIABLE_FIELDS = [
  "overtimeRate",
  "primeCommission",
  "avantageEnNature",
  "remboursement",
  "absenceDeduction",
  "exemptElements",
  "advances",
] as const;

export type SensitivePayrollField = (typeof SENSITIVE_PAYROLL_FIELDS)[number];
export type SensitiveVariableField = (typeof SENSITIVE_VARIABLE_FIELDS)[number];

const normalizeRole = (role: unknown): string =>
  String(role ?? "")
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, "_");

export function isSensitivePayrollField(field: string): field is SensitivePayrollField {
  return (SENSITIVE_PAYROLL_FIELDS as readonly string[]).includes(field);
}

export function getPayrollAccess(role: unknown): PayrollAccess {
  const normalized = normalizeRole(role);

  return {
    canView: (PAYROLL_VIEW_ROLES as readonly string[]).includes(normalized),
    canEdit: (PAYROLL_EDIT_ROLES as readonly string[]).includes(normalized),
    canViewSensitive: (PAYROLL_SENSITIVE_ROLES as readonly string[]).includes(normalized),
    canExportSensitive: (PAYROLL_SENSITIVE_ROLES as readonly string[]).includes(normalized),
  };
}

export function getVariableAccess(role: unknown): PayrollVariableAccess {
  const payroll = getPayrollAccess(role);
  return {
    canView: payroll.canView,
    canPropose: payroll.canView,
    canEditAmounts: payroll.canEdit,
    canApprove: payroll.canEdit,
    canViewSensitive: payroll.canViewSensitive,
    canExportSensitive: payroll.canExportSensitive,
  };
}

function stripSensitiveVariableValues(values: PayrollVariableValues): PayrollVariableValues {
  const sanitized = { ...values };
  for (const field of SENSITIVE_VARIABLE_FIELDS) {
    (sanitized as Record<string, unknown>)[field] = 0;
  }
  return sanitized;
}

export function sanitizePayrollVariable<T extends Partial<PayrollMonthVariable>>(
  variable: T,
  access: Pick<PayrollVariableAccess, "canViewSensitive">
): T {
  if (access.canViewSensitive) return variable;

  const sanitized = { ...variable };
  for (const field of SENSITIVE_VARIABLE_FIELDS) {
    delete (sanitized as Record<string, unknown>)[field];
  }
  if (Array.isArray(sanitized.history)) {
    sanitized.history = sanitized.history.map((entry: PayrollVariableHistoryEntry) => ({
      ...entry,
      values: stripSensitiveVariableValues(entry.values),
    }));
  }
  return sanitized;
}

export function sanitizePayrollDossier<T extends Partial<PayrollDossier>>(
  dossier: T,
  access: Pick<PayrollAccess, "canViewSensitive">
): T {
  if (access.canViewSensitive) return dossier;

  const sanitized = { ...dossier };
  for (const field of SENSITIVE_PAYROLL_FIELDS) {
    delete (sanitized as Record<string, unknown>)[field];
  }
  return sanitized;
}

export function maskPayrollValue(value: unknown, kind: "text" | "amount" | "account" = "text"): string {
  if (value === null || value === undefined || value === "") return "—";

  if (kind === "amount") {
    const amount = Number(value);
    if (!Number.isFinite(amount)) return "—";
    return `••••• ${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(amount)}`;
  }

  const raw = String(value).trim();
  if (kind === "account") {
    return raw.length <= 4 ? "••••" : `${"•".repeat(Math.min(8, raw.length - 4))}${raw.slice(-4)}`;
  }
  return raw.length <= 3 ? "•••" : `${raw.slice(0, 2)}${"•".repeat(Math.min(6, raw.length - 2))}`;
}
