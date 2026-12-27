import type { RHTone } from "@/app/dashboard/ADMIN/_ui";
import type {
  AccountingJournalSource,
  ExpensePaymentMethod,
  ExpenseStatus,
  FiscalDeclarationStatus,
  FiscalDeclarationType,
  FiscalTaxFrequency,
} from "@/types/global";

export const ACCOUNTING_CURRENCY = "FCFA";

export const ACCOUNTING_MONTHS = [
  "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
  "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre",
];

export const DECLARATION_TYPES: { value: FiscalDeclarationType; label: string }[] = [
  { value: "TVA", label: "TVA" },
  { value: "IS", label: "Impôt sur les sociétés (IS)" },
  { value: "IRPP", label: "IRPP / Impôt sur le revenu" },
  { value: "CNPS", label: "Cotisations sociales (CNPS)" },
  { value: "CFP", label: "Contribution au crédit foncier (CFP)" },
  { value: "PATENTE", label: "Patente" },
  { value: "CAC", label: "Centimes additionnels communaux" },
  { value: "RETENUE_SOURCE", label: "Retenue à la source" },
  { value: "IMPOT", label: "Impôt" },
  { value: "OTHER", label: "Autre" },
];

export const DECLARATION_STATUSES: { value: FiscalDeclarationStatus; label: string }[] = [
  { value: "DRAFT", label: "Brouillon" },
  { value: "PENDING", label: "En attente" },
  { value: "DECLARED", label: "Déclarée" },
  { value: "PAID", label: "Payée" },
  { value: "OVERDUE", label: "En retard" },
];

export const DECLARATION_STATUS_TONES: Record<string, RHTone> = {
  DRAFT: "slate",
  PENDING: "amber",
  DECLARED: "blue",
  PAID: "emerald",
  OVERDUE: "rose",
};

export const EXPENSE_STATUSES: { value: ExpenseStatus; label: string }[] = [
  { value: "PAID", label: "Payée" },
  { value: "PENDING", label: "En attente" },
];

export const EXPENSE_PAYMENT_METHODS: { value: ExpensePaymentMethod; label: string }[] = [
  { value: "CASH", label: "Espèces" },
  { value: "MOBILE_MONEY", label: "Mobile Money" },
  { value: "BANK_TRANSFER", label: "Virement bancaire" },
  { value: "CARD", label: "Carte bancaire" },
  { value: "CHECK", label: "Chèque" },
  { value: "OTHER", label: "Autre" },
];

export const EXPENSE_CATEGORIES: { value: string; label: string }[] = [
  { value: "SALARY", label: "Salaires & paie" },
  { value: "RENT", label: "Loyer & charges" },
  { value: "UTILITIES", label: "Eau & électricité" },
  { value: "SUPPLIES", label: "Fournitures & consommables" },
  { value: "TRANSPORT", label: "Transport & carburant" },
  { value: "TELECOM", label: "Télécom & internet" },
  { value: "MAINTENANCE", label: "Maintenance & réparations" },
  { value: "MARKETING", label: "Marketing & publicité" },
  { value: "TAXES", label: "Taxes & impôts" },
  { value: "INSURANCE", label: "Assurance" },
  { value: "SERVICES", label: "Prestations & honoraires" },
  { value: "OTHER", label: "Divers" },
];

export const TAX_FREQUENCIES: { value: FiscalTaxFrequency; label: string }[] = [
  { value: "MONTHLY", label: "Mensuelle" },
  { value: "QUARTERLY", label: "Trimestrielle" },
  { value: "SEMI_ANNUAL", label: "Semestrielle" },
  { value: "ANNUAL", label: "Annuelle" },
  { value: "ONE_TIME", label: "Ponctuelle" },
];

export const JOURNAL_SOURCES: { value: AccountingJournalSource; label: string }[] = [
  { value: "EXPENSE", label: "Dépense" },
  { value: "FISCAL_DECLARATION", label: "Déclaration fiscale" },
  { value: "SALE", label: "Vente / Devis" },
];

export const getDeclarationTypeLabel = (value: string) =>
  DECLARATION_TYPES.find((t) => t.value === value)?.label ?? (value || "Autre");

export const getDeclarationStatusLabel = (value: string) =>
  DECLARATION_STATUSES.find((s) => s.value === value)?.label ?? value ?? "En attente";

export const getExpenseCategoryLabel = (value: string) =>
  EXPENSE_CATEGORIES.find((c) => c.value === value)?.label ?? (value || "Divers");

export const getExpenseStatusLabel = (value: string) =>
  EXPENSE_STATUSES.find((s) => s.value === value)?.label ?? (value || "En attente");

export const getExpensePaymentMethodLabel = (value: string) =>
  EXPENSE_PAYMENT_METHODS.find((m) => m.value === value)?.label ?? (value || "Autre");

export const getTaxFrequencyLabel = (value: string) =>
  TAX_FREQUENCIES.find((f) => f.value === value)?.label ?? (value || "—");

export const getJournalSourceLabel = (value: string) =>
  JOURNAL_SOURCES.find((s) => s.value === value)?.label ?? value;

export const getStatusTone = (value: string): RHTone => {
  const normalized = String(value ?? "").toUpperCase();
  if (DECLARATION_STATUS_TONES[normalized]) return DECLARATION_STATUS_TONES[normalized];
  if (["PAID", "PAYE", "ACTIVE", "CONFIRMED", "DELIVERED", "ACCEPTED"].includes(normalized)) return "emerald";
  if (["OVERDUE", "CANCELLED", "REJECTED"].includes(normalized)) return "rose";
  if (["DECLARED", "SENT"].includes(normalized)) return "blue";
  if (["PENDING", "DRAFT"].includes(normalized)) return "amber";
  return "slate";
};

export const toNumber = (value: unknown): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

export const parseDate = (value: string | null | undefined): Date | null => {
  if (!value) return null;
  const normalized = String(value).length === 10 ? `${String(value)}T00:00:00` : String(value);
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date;
};

export const formatDateFR = (value: string | null | undefined) => {
  const date = parseDate(value);
  if (!date) return "-";
  return date.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
};

export const formatNumber = (value: number) =>
  new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(Number.isFinite(value) ? value : 0);

export const formatAmount = (value: number, currency = ACCOUNTING_CURRENCY) =>
  `${formatNumber(value)} ${currency}`;

export const escapeCSV = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;

export const downloadCSV = (filename: string, headers: string[], rows: (string | number)[][]) => {
  const csv = [headers.map(escapeCSV).join(";"), ...rows.map((row) => row.map(escapeCSV).join(";"))].join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
