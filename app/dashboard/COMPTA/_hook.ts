"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";

import { providers, REQUIRED_ADMIN_ROLES } from "@/index";
import { useToast } from "@/components/toast";
import type {
  AccountingBreakdownItem,
  AccountingFilters,
  AccountingJournalEntry,
  AccountingMonthlyPoint,
  AccountingSummary,
  AttendanceListDto,
  AttendancesResponseDto,
  Enterprise,
  EnterprisesResponseDto,
  Expense,
  ExpensePaymentMethod,
  ExpenseResponseDto,
  ExpensesResponseDto,
  ExpenseStatus,
  FiscalDeadline,
  FiscalDeadlineBucket,
  FiscalDeclaration,
  FiscalDeclarationResponseDto,
  FiscalDeclarationStatus,
  FiscalDeclarationType,
  FiscalDeclarationsResponseDto,
  FiscalTax,
  FiscalTaxesResponseDto,
  FiscalTaxFrequency,
  FiscalTaxStatus,
  Salary,
  SalariesResponseDto,
  SalesOrder,
  SalesOrderStatus,
  SalesOrdersResponseDto,
} from "@/types/global";
import {
  ACCOUNTING_MONTHS,
  getDeclarationTypeLabel,
  getExpenseCategoryLabel,
  parseDate,
  toNumber,
} from "./_config";

export const DEFAULT_ACCOUNTING_FILTERS: AccountingFilters = {
  search: "",
  source: "all",
  status: "all",
  month: "all",
  year: "all",
  enterpriseId: "all",
  type: "all",
};

export type AccountingExpense = {
  id: number;
  label: string;
  category: string;
  amount: number;
  date: string;
  paymentMethod: ExpensePaymentMethod;
  status: ExpenseStatus;
  supplier: string;
  reference: string;
  note: string;
  EnterpriseId: number;
};

export type AccountingDeclaration = {
  id: number;
  reference: string;
  type: FiscalDeclarationType;
  period: string;
  dueDate: string;
  amount: number;
  penaltyAmount: number;
  status: FiscalDeclarationStatus;
  authority: string;
  note: string;
  EnterpriseId: number;
};

export type AccountingTax = {
  id: number;
  name: string;
  code: string;
  type: FiscalDeclarationType;
  rate: number | null;
  frequency: FiscalTaxFrequency;
  authority: string;
  status: FiscalTaxStatus;
  EnterpriseId: number;
};

export type AccountingSale = {
  id: number;
  reference: string;
  type: string;
  status: SalesOrderStatus;
  clientName: string;
  issueDate: string;
  dueDate: string;
  totalAmount: number;
  EnterpriseId: number;
};

const normalizeExpense = (entry: Partial<Expense>): AccountingExpense => ({
  id: Number(entry.id ?? 0),
  label: String(entry.label ?? ""),
  category: String(entry.category ?? "OTHER"),
  amount: toNumber(entry.amount),
  date: String(entry.date ?? ""),
  paymentMethod: (entry.paymentMethod ?? "CASH") as ExpensePaymentMethod,
  status: (entry.status ?? "PENDING") as ExpenseStatus,
  supplier: String(entry.supplier ?? ""),
  reference: String(entry.reference ?? ""),
  note: String(entry.note ?? ""),
  EnterpriseId: Number(entry.EnterpriseId ?? 0),
});

const normalizeDeclaration = (entry: Partial<FiscalDeclaration>): AccountingDeclaration => ({
  id: Number(entry.id ?? 0),
  reference: String(entry.reference ?? ""),
  type: (entry.type ?? "OTHER") as FiscalDeclarationType,
  period: String(entry.period ?? ""),
  dueDate: String(entry.dueDate ?? ""),
  amount: toNumber(entry.amount),
  penaltyAmount: toNumber(entry.penaltyAmount),
  status: (entry.status ?? "PENDING") as FiscalDeclarationStatus,
  authority: String(entry.authority ?? ""),
  note: String(entry.note ?? ""),
  EnterpriseId: Number(entry.EnterpriseId ?? 0),
});

const normalizeTax = (entry: Partial<FiscalTax>): AccountingTax => ({
  id: Number(entry.id ?? 0),
  name: String(entry.name ?? ""),
  code: String(entry.code ?? ""),
  type: (entry.type ?? "OTHER") as FiscalDeclarationType,
  rate: entry.rate === null || entry.rate === undefined || entry.rate === "" ? null : toNumber(entry.rate),
  frequency: (entry.frequency ?? "MONTHLY") as FiscalTaxFrequency,
  authority: String(entry.authority ?? ""),
  status: (entry.status ?? "ACTIVE") as FiscalTaxStatus,
  EnterpriseId: Number(entry.EnterpriseId ?? 0),
});

const normalizeSale = (entry: Partial<SalesOrder>): AccountingSale => ({
  id: Number(entry.id ?? 0),
  reference: String(entry.reference ?? ""),
  type: String(entry.type ?? "ORDER"),
  status: (entry.status ?? "DRAFT") as SalesOrderStatus,
  clientName: String(entry.clientName ?? ""),
  issueDate: String(entry.issueDate ?? ""),
  dueDate: String(entry.dueDate ?? ""),
  totalAmount: toNumber(entry.totalAmount),
  EnterpriseId: Number(entry.EnterpriseId ?? 0),
});

const RECOGNIZED_SALE_STATUSES = new Set<string>(["ACCEPTED", "CONFIRMED", "DELIVERED", "PAID"]);

const getDeclarationDate = (entry: AccountingDeclaration) =>
  parseDate(entry.dueDate) ?? parseDate(entry.period);

export function useAccountingFiscal() {
  const { data: session, status } = useSession();
  const { success: toastSuccess, error: toastError } = useToast();
  const sessionUser = session?.user as
    | { adminRole?: string; EnterpriseId?: number; MainEnterpriseId?: number }
    | undefined;

  const adminRole = String(sessionUser?.adminRole ?? "");
  const sessionEnterpriseId = Number(sessionUser?.EnterpriseId ?? 0);
  const sessionMainEnterpriseId = Number(sessionUser?.MainEnterpriseId ?? sessionEnterpriseId);
  const canAccess = REQUIRED_ADMIN_ROLES.includes(adminRole);
  const isPlatformAdmin = adminRole === REQUIRED_ADMIN_ROLES[0];

  const [enterprises, setEnterprises] = useState<Enterprise[]>([]);
  const [expenses, setExpenses] = useState<AccountingExpense[]>([]);
  const [declarations, setDeclarations] = useState<AccountingDeclaration[]>([]);
  const [taxes, setTaxes] = useState<AccountingTax[]>([]);
  const [sales, setSales] = useState<AccountingSale[]>([]);
  const [salaries, setSalaries] = useState<Salary[]>([]);
  const [attendances, setAttendances] = useState<AttendanceListDto[]>([]);
  const [filters, setFilters] = useState<AccountingFilters>(DEFAULT_ACCOUNTING_FILTERS);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (status === "loading") return;
    if (status !== "authenticated" || !session?.user || !canAccess) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;

    const fetchData = async () => {
      try {
        setIsLoading(true);
        setError("");

        const [entRes, expRes, decRes, taxRes, saleRes, salRes, attRes] = await Promise.allSettled([
          providers.API.getAll<EnterprisesResponseDto>(providers.APIUrl, "enterprises", null),
          providers.API.getAll<ExpensesResponseDto>(providers.APIUrl, "expenses", null),
          providers.API.getAll<FiscalDeclarationsResponseDto>(providers.APIUrl, "fiscal-declarations", null),
          providers.API.getAll<FiscalTaxesResponseDto>(providers.APIUrl, "fiscal-taxes", null),
          providers.API.getAll<SalesOrdersResponseDto>(providers.APIUrl, "sales-orders", null),
          providers.API.getAll<SalariesResponseDto>(providers.APIUrl, "salaries", null),
          providers.API.getAll<AttendancesResponseDto>(providers.APIUrl, "attendances", null),
        ]);

        if (cancelled) return;

        const errors: string[] = [];
        let scopedEnterprises: Enterprise[] = [];

        if (entRes.status === "fulfilled") {
          const all = entRes.value.data ?? [];
          scopedEnterprises = isPlatformAdmin
            ? all
            : all.filter((e) =>
                e.MainEnterpriseId === sessionEnterpriseId
              );
          setEnterprises(scopedEnterprises);
        } else {
          errors.push("Erreur lors de la récupération des entreprises");
        }

        const ids = new Set(scopedEnterprises.map((e) => e.id));
        if (!isPlatformAdmin) {
          if (sessionEnterpriseId) ids.add(sessionEnterpriseId);
          if (sessionMainEnterpriseId) ids.add(sessionMainEnterpriseId);
        }
        const inScope = (enterpriseId: unknown) => ids.has(Number(enterpriseId));

        if (expRes.status === "fulfilled") {
          const raw = expRes.value.data ?? [];
          setExpenses((isPlatformAdmin ? raw : raw.filter((e) => inScope(e.EnterpriseId))).map(normalizeExpense));
        } else {
          setExpenses([]);
          errors.push("Erreur lors de la récupération des dépenses");
        }

        if (decRes.status === "fulfilled") {
          const raw = decRes.value.data ?? [];
          setDeclarations((isPlatformAdmin ? raw : raw.filter((d) => inScope(d.EnterpriseId))).map(normalizeDeclaration));
        } else {
          setDeclarations([]);
          errors.push("Erreur lors de la récupération des déclarations fiscales");
        }

        if (taxRes.status === "fulfilled") {
          const raw = taxRes.value.data ?? [];
          setTaxes((isPlatformAdmin ? raw : raw.filter((t) => inScope(t.EnterpriseId))).map(normalizeTax));
        } else {
          setTaxes([]);
          errors.push("Erreur lors de la récupération des taxes");
        }

        if (saleRes.status === "fulfilled") {
          const raw = saleRes.value.data ?? [];
          setSales((isPlatformAdmin ? raw : raw.filter((o) => inScope(o.EnterpriseId))).map(normalizeSale));
        } else {
          setSales([]);
          errors.push("Erreur lors de la récupération des ventes");
        }

        if (salRes.status === "fulfilled") {
          const raw = salRes.value.data ?? [];
          setSalaries(isPlatformAdmin ? raw : raw.filter((s) => inScope(s.EnterpriseId)));
        } else {
          setSalaries([]);
        }

        if (attRes.status === "fulfilled") {
          const raw = attRes.value.data ?? [];
          setAttendances(isPlatformAdmin ? raw : raw.filter((a) => inScope(a.EnterpriseId)));
        } else {
          setAttendances([]);
        }

        if (errors.length > 0) {
          const message = errors.join(" · ");
          setError(message);
          toastError("Erreur", message);
        }
      } catch (fetchError) {
        if (cancelled) return;
        const message = fetchError instanceof Error ? fetchError.message : "Erreur de chargement des données comptables";
        setError(message);
        toastError("Erreur", message);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    fetchData();
    return () => { cancelled = true; };
  }, [status, session, canAccess, isPlatformAdmin, sessionEnterpriseId, sessionMainEnterpriseId, toastError]);

  const allowedEnterpriseIds = useMemo(() => {
    if (isPlatformAdmin) return null;
    const ids = new Set<number>();
    if (sessionEnterpriseId) ids.add(sessionEnterpriseId);
    if (sessionMainEnterpriseId) ids.add(sessionMainEnterpriseId);
    enterprises.forEach((e) => ids.add(e.id));
    return ids;
  }, [isPlatformAdmin, sessionEnterpriseId, sessionMainEnterpriseId, enterprises]);

  const getEnterpriseName = useCallback((id: number) =>
    enterprises.find((e) => e.id === id)?.name ?? `Entreprise #${id}`, [enterprises]);

  const inEnterpriseScope = useCallback((enterpriseId: number) => {
    if (allowedEnterpriseIds && !allowedEnterpriseIds.has(enterpriseId)) return false;
    if (filters.enterpriseId !== "all" && enterpriseId !== filters.enterpriseId) return false;
    return true;
  }, [allowedEnterpriseIds, filters.enterpriseId]);

  const inPeriod = useCallback((dateLike: string | null | undefined) => {
    if (filters.year === "all" && filters.month === "all") return true;
    const date = parseDate(dateLike);
    if (!date) return false;
    if (filters.year !== "all" && date.getFullYear() !== filters.year) return false;
    if (filters.month !== "all" && date.getMonth() !== filters.month) return false;
    return true;
  }, [filters.year, filters.month]);

  const inDeclarationPeriod = useCallback((entry: AccountingDeclaration) => {
    if (filters.year === "all" && filters.month === "all") return true;
    return inPeriod(entry.dueDate) || inPeriod(entry.period);
  }, [filters.year, filters.month, inPeriod]);

  const scopedExpenses = useMemo(
    () => expenses.filter((e) => inEnterpriseScope(e.EnterpriseId)),
    [expenses, inEnterpriseScope]
  );
  const scopedDeclarations = useMemo(
    () => declarations.filter((d) => inEnterpriseScope(d.EnterpriseId)),
    [declarations, inEnterpriseScope]
  );
  const scopedTaxes = useMemo(
    () => taxes.filter((t) => inEnterpriseScope(t.EnterpriseId)),
    [taxes, inEnterpriseScope]
  );
  const scopedSales = useMemo(
    () => sales.filter((s) => inEnterpriseScope(s.EnterpriseId)),
    [sales, inEnterpriseScope]
  );
  const scopedSalaries = useMemo(
    () => salaries.filter((s) => inEnterpriseScope(Number(s.EnterpriseId ?? 0))),
    [salaries, inEnterpriseScope]
  );
  const scopedAttendances = useMemo(
    () => attendances.filter((a) => inEnterpriseScope(Number(a.EnterpriseId ?? 0))),
    [attendances, inEnterpriseScope]
  );

  const periodExpenses = useMemo(
    () => scopedExpenses.filter((e) => inPeriod(e.date)),
    [scopedExpenses, inPeriod]
  );
  const periodDeclarations = useMemo(
    () => scopedDeclarations.filter(inDeclarationPeriod),
    [scopedDeclarations, inDeclarationPeriod]
  );
  const periodSales = useMemo(
    () => scopedSales.filter((s) => inPeriod(s.issueDate)),
    [scopedSales, inPeriod]
  );

  const journal: AccountingJournalEntry[] = useMemo(() => {
    const entries: AccountingJournalEntry[] = [];

    for (const expense of periodExpenses) {
      entries.push({
        id: `EXPENSE-${expense.id}`,
        source: "EXPENSE",
        sourceId: expense.id,
        date: expense.date,
        timestamp: parseDate(expense.date)?.getTime() ?? 0,
        reference: expense.reference,
        label: expense.label,
        category: getExpenseCategoryLabel(expense.category),
        direction: "DEBIT",
        amount: expense.amount,
        status: expense.status,
        EnterpriseId: expense.EnterpriseId,
        note: expense.note,
      });
    }

    for (const declaration of periodDeclarations) {
      const date = declaration.dueDate || declaration.period;
      entries.push({
        id: `FISCAL_DECLARATION-${declaration.id}`,
        source: "FISCAL_DECLARATION",
        sourceId: declaration.id,
        date,
        timestamp: getDeclarationDate(declaration)?.getTime() ?? 0,
        reference: declaration.reference,
        label: `${getDeclarationTypeLabel(declaration.type)}${declaration.period ? ` · ${declaration.period}` : ""}`,
        category: getDeclarationTypeLabel(declaration.type),
        direction: "DEBIT",
        amount: declaration.amount + declaration.penaltyAmount,
        status: declaration.status,
        EnterpriseId: declaration.EnterpriseId,
        note: declaration.note,
      });
    }

    for (const sale of periodSales) {
      entries.push({
        id: `SALE-${sale.id}`,
        source: "SALE",
        sourceId: sale.id,
        date: sale.issueDate,
        timestamp: parseDate(sale.issueDate)?.getTime() ?? 0,
        reference: sale.reference,
        label: sale.clientName || (sale.type === "QUOTE" ? "Devis" : "Commande"),
        category: sale.type === "QUOTE" ? "Devis" : "Commande",
        direction: "CREDIT",
        amount: sale.totalAmount,
        status: sale.status,
        EnterpriseId: sale.EnterpriseId,
        note: "",
      });
    }

    return entries.sort((a, b) => b.timestamp - a.timestamp || a.id.localeCompare(b.id));
  }, [periodExpenses, periodDeclarations, periodSales]);

  const filteredJournal = useMemo(() => {
    const query = filters.search.trim().toLowerCase();
    return journal.filter((entry) => {
      if (filters.source !== "all" && entry.source !== filters.source) return false;
      if (filters.status !== "all" && String(entry.status).toUpperCase() !== filters.status.toUpperCase()) return false;
      if (!query) return true;
      return [
        entry.reference,
        entry.label,
        entry.category,
        entry.status,
        entry.note,
        getEnterpriseName(entry.EnterpriseId),
      ].some((value) => String(value ?? "").toLowerCase().includes(query));
    });
  }, [journal, filters.search, filters.source, filters.type, filters.status, getEnterpriseName]);

  const summary: AccountingSummary = useMemo(() => {
    const revenue = periodSales
      .filter((s) => RECOGNIZED_SALE_STATUSES.has(String(s.status).toUpperCase()))
      .reduce((sum, s) => sum + s.totalAmount, 0);
    const expenses = periodExpenses.reduce((sum, e) => sum + e.amount, 0);
    const fiscalCharges = periodDeclarations.reduce((sum, d) => sum + d.amount + d.penaltyAmount, 0);
    const fiscalPaid = periodDeclarations
      .filter((d) => d.status === "PAID")
      .reduce((sum, d) => sum + d.amount + d.penaltyAmount, 0);
    const fiscalPending = periodDeclarations
      .filter((d) => d.status === "DRAFT" || d.status === "PENDING" || d.status === "DECLARED")
      .reduce((sum, d) => sum + d.amount + d.penaltyAmount, 0);
    const fiscalOverdue = periodDeclarations
      .filter((d) => d.status === "OVERDUE")
      .reduce((sum, d) => sum + d.amount + d.penaltyAmount, 0);
    const penalties = periodDeclarations.reduce((sum, d) => sum + d.penaltyAmount, 0);
    const expensesPaid = periodExpenses
      .filter((e) => e.status === "PAID")
      .reduce((sum, e) => sum + e.amount, 0);
    const expensesPending = periodExpenses
      .filter((e) => e.status === "PENDING")
      .reduce((sum, e) => sum + e.amount, 0);

    const payrollByUser = new Map<number, number>();
    for (const attendance of scopedAttendances) {
      const userId = Number(attendance.UserId ?? 0);
      if (!userId || payrollByUser.has(userId)) continue;
      payrollByUser.set(userId, toNumber(attendance.Salary?.netSalary));
    }
    const payrollEstimate = [...payrollByUser.values()].reduce((sum, value) => sum + value, 0);

    return {
      revenue: Math.round(revenue),
      expenses: Math.round(expenses),
      fiscalCharges: Math.round(fiscalCharges),
      fiscalPaid: Math.round(fiscalPaid),
      fiscalPending: Math.round(fiscalPending),
      fiscalOverdue: Math.round(fiscalOverdue),
      penalties: Math.round(penalties),
      netResult: Math.round(revenue - expenses - fiscalCharges),
      payrollEstimate: Math.round(payrollEstimate),
      expensesPaid: Math.round(expensesPaid),
      expensesPending: Math.round(expensesPending),
      activeTaxes: scopedTaxes.filter((t) => t.status === "ACTIVE").length,
      salariesCount: scopedSalaries.length,
      declarationCount: periodDeclarations.length,
      expenseCount: periodExpenses.length,
      saleCount: periodSales.length,
    };
  }, [periodSales, periodExpenses, periodDeclarations, scopedTaxes, scopedSalaries, scopedAttendances]);

  const monthlyTrend: AccountingMonthlyPoint[] = useMemo(() => {
    const now = new Date();
    const baseYear = filters.year !== "all" ? filters.year : now.getFullYear();
    const baseMonth = filters.month !== "all" ? filters.month : now.getMonth();

    return Array.from({ length: 6 }, (_, index) => {
      const reference = new Date(baseYear, baseMonth - (5 - index), 1);
      const month = reference.getMonth();
      const year = reference.getFullYear();
      const matches = (dateLike: string | null | undefined) => {
        const date = parseDate(dateLike);
        return date !== null && date.getMonth() === month && date.getFullYear() === year;
      };

      return {
        month,
        year,
        label: `${ACCOUNTING_MONTHS[month].slice(0, 3)} ${String(year).slice(2)}`,
        revenue: Math.round(scopedSales
          .filter((s) => RECOGNIZED_SALE_STATUSES.has(String(s.status).toUpperCase()) && matches(s.issueDate))
          .reduce((sum, s) => sum + s.totalAmount, 0)),
        expenses: Math.round(scopedExpenses
          .filter((e) => matches(e.date))
          .reduce((sum, e) => sum + e.amount, 0)),
        fiscal: Math.round(scopedDeclarations
          .filter((d) => {
            const date = getDeclarationDate(d);
            return date !== null && date.getMonth() === month && date.getFullYear() === year;
          })
          .reduce((sum, d) => sum + d.amount + d.penaltyAmount, 0)),
      };
    });
  }, [scopedSales, scopedExpenses, scopedDeclarations, filters.year, filters.month]);

  const expenseBreakdown: AccountingBreakdownItem[] = useMemo(() => {
    const totals = new Map<string, number>();
    for (const entry of periodExpenses) {
      totals.set(entry.category, (totals.get(entry.category) ?? 0) + entry.amount);
    }
    const grandTotal = [...totals.values()].reduce((sum, value) => sum + value, 0);
    return [...totals.entries()]
      .map(([value, amount]) => ({
        value,
        label: getExpenseCategoryLabel(value),
        amount: Math.round(amount),
        percentage: grandTotal > 0 ? Math.round((amount / grandTotal) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [periodExpenses]);

  const fiscalBreakdown: AccountingBreakdownItem[] = useMemo(() => {
    const totals = new Map<string, { amount: number; penalty: number; count: number }>();
    for (const entry of periodDeclarations) {
      const current = totals.get(entry.type) ?? { amount: 0, penalty: 0, count: 0 };
      current.amount += entry.amount;
      current.penalty += entry.penaltyAmount;
      current.count += 1;
      totals.set(entry.type, current);
    }
    const grandTotal = [...totals.values()].reduce((sum, v) => sum + v.amount + v.penalty, 0);
    return [...totals.entries()]
      .map(([value, data]) => ({
        value,
        label: getDeclarationTypeLabel(value),
        amount: Math.round(data.amount),
        penalty: Math.round(data.penalty),
        count: data.count,
        percentage: grandTotal > 0 ? Math.round(((data.amount + data.penalty) / grandTotal) * 100) : 0,
      }))
      .sort((a, b) => b.amount + (b.penalty ?? 0) - a.amount - (a.penalty ?? 0));
  }, [periodDeclarations]);

  const deadlines: FiscalDeadline[] = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dayMs = 86400000;

    return scopedDeclarations
      .filter(inDeclarationPeriod)
      .map((declaration) => {
        const dueDate = parseDate(declaration.dueDate) ?? parseDate(declaration.period);
        const daysUntil = dueDate
          ? Math.round((dueDate.getTime() - today.getTime()) / dayMs)
          : 0;
        let bucket: FiscalDeadlineBucket;
        if (declaration.status === "PAID") bucket = "SETTLED";
        else if (declaration.status === "OVERDUE" || (dueDate !== null && daysUntil < 0)) bucket = "OVERDUE";
        else if (daysUntil <= 30) bucket = "SOON";
        else bucket = "LATER";

        return {
          id: declaration.id,
          reference: declaration.reference,
          type: declaration.type,
          period: declaration.period,
          dueDate: declaration.dueDate,
          amount: declaration.amount,
          penaltyAmount: declaration.penaltyAmount,
          status: declaration.status,
          authority: declaration.authority,
          EnterpriseId: declaration.EnterpriseId,
          daysUntil,
          bucket,
        };
      })
      .sort((a, b) => {
        const order: Record<FiscalDeadlineBucket, number> = { OVERDUE: 0, SOON: 1, LATER: 2, SETTLED: 3 };
        if (order[a.bucket] !== order[b.bucket]) return order[a.bucket] - order[b.bucket];
        return (parseDate(a.dueDate)?.getTime() ?? 0) - (parseDate(b.dueDate)?.getTime() ?? 0);
      });
  }, [scopedDeclarations, inDeclarationPeriod]);

  const years = useMemo(() => {
    const current = new Date().getFullYear();
    const found = new Set<number>([current, current - 1, current - 2]);
    for (const declaration of declarations) {
      const date = getDeclarationDate(declaration);
      if (date) found.add(date.getFullYear());
    }
    for (const expense of expenses) {
      const date = parseDate(expense.date);
      if (date) found.add(date.getFullYear());
    }
    for (const sale of sales) {
      const date = parseDate(sale.issueDate);
      if (date) found.add(date.getFullYear());
    }
    return [...found].sort((a, b) => b - a);
  }, [declarations, expenses, sales]);

  const updateFilter = useCallback(<K extends keyof AccountingFilters>(key: K, value: AccountingFilters[K]) => {
    setFilters((previous) => ({ ...previous, [key]: value }));
  }, []);

  const resetFilters = useCallback(() => setFilters(DEFAULT_ACCOUNTING_FILTERS), []);

  const updateDeclarationStatus = useCallback(async (id: number, nextStatus: FiscalDeclarationStatus) => {
    if (!canAccess) {
      toastError("Accès restreint", "Vous n'avez pas les droits nécessaires pour effectuer cette action.");
      return false;
    }
    const target = declarations.find((d) => d.id === id);
    if (target && !inEnterpriseScope(target.EnterpriseId)) {
      toastError("Accès restreint", "Cette déclaration n'appartient pas à votre périmètre.");
      return false;
    }
    try {
      setIsSaving(true);
      const response = await providers.API.update<FiscalDeclarationResponseDto>(
        providers.APIUrl, "fiscal-declarations", null, { status: nextStatus }, id
      );
      setDeclarations((previous) => previous.map((entry) => {
        if (entry.id !== id) return entry;
        const data = response?.data;
        return normalizeDeclaration({
          ...entry,
          ...(data ?? {}),
          id,
          status: data?.status ?? nextStatus,
          EnterpriseId: data?.EnterpriseId ?? entry.EnterpriseId,
        });
      }));
      toastSuccess("Statut mis à jour", "La déclaration fiscale a été mise à jour.");
      return true;
    } catch (e) {
      toastError("Mise à jour impossible", e instanceof Error ? e.message : "Une erreur est survenue.");
      return false;
    } finally {
      setIsSaving(false);
    }
  }, [canAccess, declarations, inEnterpriseScope, toastError, toastSuccess]);

  const updateExpenseStatus = useCallback(async (id: number, nextStatus: ExpenseStatus) => {
    if (!canAccess) {
      toastError("Accès restreint", "Vous n'avez pas les droits nécessaires pour effectuer cette action.");
      return false;
    }
    const target = expenses.find((e) => e.id === id);
    if (target && !inEnterpriseScope(target.EnterpriseId)) {
      toastError("Accès restreint", "Cette dépense n'appartient pas à votre périmètre.");
      return false;
    }
    try {
      setIsSaving(true);
      const response = await providers.API.update<ExpenseResponseDto>(
        providers.APIUrl, "expenses", null, { status: nextStatus }, id
      );
      setExpenses((previous) => previous.map((entry) => {
        if (entry.id !== id) return entry;
        const data = response?.data;
        return normalizeExpense({
          ...entry,
          ...(data ?? {}),
          id,
          status: data?.status ?? nextStatus,
          EnterpriseId: data?.EnterpriseId ?? entry.EnterpriseId,
        });
      }));
      toastSuccess("Statut mis à jour", "La dépense a été mise à jour.");
      return true;
    } catch (e) {
      toastError("Mise à jour impossible", e instanceof Error ? e.message : "Une erreur est survenue.");
      return false;
    } finally {
      setIsSaving(false);
    }
  }, [canAccess, expenses, inEnterpriseScope, toastError, toastSuccess]);

  return {
    status,
    canAccess,
    isPlatformAdmin,
    sessionEnterpriseId,
    isLoading: status === "loading" || isLoading,
    isSaving,
    error,
    enterprises,
    filters,
    updateFilter,
    resetFilters,
    journal,
    filteredJournal,
    summary,
    monthlyTrend,
    expenseBreakdown,
    fiscalBreakdown,
    deadlines,
    years,
    scopedTaxes,
    scopedSalaries,
    periodDeclarations,
    getEnterpriseName,
    updateDeclarationStatus,
    updateExpenseStatus,
  };
}
