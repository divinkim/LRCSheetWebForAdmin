"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";

import { providers, REQUIRED_ADMIN_ROLES } from "@/index";
import { useToast } from "@/components/toast";
import type {
  Enterprise,
  EnterprisesResponseDto,
  Expense,
  ExpenseDto,
  ExpensePaymentMethod,
  ExpensesResponseDto,
  ExpenseResponseDto,
  ExpenseStatus,
} from "@/types/global";

export const EXPENSE_CURRENCY = "FCFA";

export const EXPENSE_MONTHS = [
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

export const EXPENSE_PAYMENT_METHODS: { value: ExpensePaymentMethod; label: string }[] = [
  { value: "CASH", label: "Espèces" },
  { value: "MOBILE_MONEY", label: "Mobile Money" },
  { value: "BANK_TRANSFER", label: "Virement bancaire" },
  { value: "CARD", label: "Carte bancaire" },
  { value: "CHECK", label: "Chèque" },
  { value: "OTHER", label: "Autre" },
];

export const EXPENSE_STATUSES: { value: ExpenseStatus; label: string }[] = [
  { value: "PAID", label: "Payée" },
  { value: "PENDING", label: "En attente" },
];

export type ExpenseFilters = {
  search: string;
  category: string;
  paymentMethod: string;
  status: string;
  month: number | "all";
  year: number | "all";
  enterpriseId: number | "all";
};

export const DEFAULT_EXPENSE_FILTERS: ExpenseFilters = {
  search: "",
  category: "all",
  paymentMethod: "all",
  status: "all",
  month: "all",
  year: "all",
  enterpriseId: "all",
};

export const getExpenseCategoryLabel = (value: string) =>
  EXPENSE_CATEGORIES.find((category) => category.value === value)?.label ?? "Divers";

export const getExpensePaymentMethodLabel = (value: string) =>
  EXPENSE_PAYMENT_METHODS.find((method) => method.value === value)?.label ?? "Autre";

export const getExpenseStatusLabel = (value: string) =>
  EXPENSE_STATUSES.find((status) => status.value === value)?.label ?? "En attente";

const getEntryDate = (value: string) => {
  if (!value) return null;
  const normalized = value.length === 10 ? `${value}T00:00:00` : value;
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date;
};

export type NormalizedExpense = {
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
  Enterprise?: Enterprise;
  createdAt: string;
  updatedAt: string;
  [key: string]: any;
};

const normalizeExpense = (entry: Partial<Expense>): NormalizedExpense => ({
  id: Number(entry.id),
  label: String(entry.label ?? ""),
  category: String(entry.category ?? "OTHER"),
  amount: Number(entry.amount ?? 0),
  date: String(entry.date ?? ""),
  paymentMethod: (entry.paymentMethod ?? "CASH") as ExpensePaymentMethod,
  status: (entry.status ?? "PAID") as ExpenseStatus,
  supplier: String(entry.supplier ?? ""),
  reference: String(entry.reference ?? ""),
  note: String(entry.note ?? ""),
  EnterpriseId: Number(entry.EnterpriseId ?? 0),
  Enterprise: entry.Enterprise,
  createdAt: String(entry.createdAt ?? ""),
  updatedAt: String(entry.updatedAt ?? ""),
});

export function useExpenses() {
  const { data: session, status } = useSession();
  const { success: toastSuccess, error: toastError } = useToast();

  const sessionUser = session?.user as
    | {
        name?: string | null;
        email?: string | null;
        adminRole?: string;
        EnterpriseId?: number;
        MainEnterpriseId?: number;
      }
    | undefined;

  const adminRole = String(sessionUser?.adminRole ?? "");
  const sessionEnterpriseId = Number(sessionUser?.EnterpriseId ?? 0);
  const sessionMainEnterpriseId = Number(sessionUser?.MainEnterpriseId ?? sessionEnterpriseId);
  const canAccess = REQUIRED_ADMIN_ROLES.includes(adminRole);
  const isPlatformAdmin = adminRole === REQUIRED_ADMIN_ROLES[0];

  const [entries, setEntries] = useState<NormalizedExpense[]>([]);
  const [enterprises, setEnterprises] = useState<Enterprise[]>([]);
  const [filters, setFilters] = useState<ExpenseFilters>(DEFAULT_EXPENSE_FILTERS);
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

        const [enterprisesResult, expensesResult] = await Promise.allSettled([
          providers.API.getAll<EnterprisesResponseDto>(
            providers.APIUrl,
            "enterprises",
            null
          ),
          providers.API.getAll<ExpensesResponseDto>(providers.APIUrl, "expenses", null),
        ]);

        if (cancelled) return;

        const errors: string[] = [];
        let scopedEnterprises: Enterprise[] = [];

        if (enterprisesResult.status === "fulfilled") {
          const allEnterprises = enterprisesResult.value.data ?? [];
          scopedEnterprises = isPlatformAdmin
            ? allEnterprises
            : allEnterprises.filter(
                (enterprise) =>
                  enterprise.id === sessionEnterpriseId ||
                  enterprise.id === sessionMainEnterpriseId ||
                  enterprise.MainEnterpriseId === sessionEnterpriseId ||
                  enterprise.MainEnterpriseId === sessionMainEnterpriseId
              );
          setEnterprises(scopedEnterprises);
        } else {
          errors.push(
            enterprisesResult.reason instanceof Error
              ? enterprisesResult.reason.message
              : "Erreur lors de la récupération des entreprises"
          );
        }

        if (expensesResult.status === "fulfilled") {
          const scopedEnterpriseIds = new Set(scopedEnterprises.map((enterprise) => enterprise.id));
          if (!isPlatformAdmin) {
            if (sessionEnterpriseId) scopedEnterpriseIds.add(sessionEnterpriseId);
            if (sessionMainEnterpriseId) scopedEnterpriseIds.add(sessionMainEnterpriseId);
          }

          const rawExpenses = expensesResult.value.data ?? [];
          const scopedExpenses = isPlatformAdmin
            ? rawExpenses
            : rawExpenses.filter((expense) =>
                scopedEnterpriseIds.has(Number(expense.EnterpriseId))
              );

          setEntries(scopedExpenses.map(normalizeExpense));
        } else {
          errors.push(
            expensesResult.reason instanceof Error
              ? expensesResult.reason.message
              : "Erreur lors de la récupération du journal des dépenses"
          );
          setEntries([]);
        }

        if (errors.length > 0) {
          const message = errors.join(" · ");
          setError(message);
          toastError("Erreur", message);
        }
      } catch (fetchError) {
        if (cancelled) return;

        const message =
          fetchError instanceof Error
            ? fetchError.message
            : "Erreur lors de la récupération du journal des dépenses";
        setError(message);
        toastError("Erreur", message);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    fetchData();

    return () => {
      cancelled = true;
    };
  }, [
    status,
    session,
    canAccess,
    isPlatformAdmin,
    sessionEnterpriseId,
    sessionMainEnterpriseId,
    toastError,
  ]);

  const allowedEnterpriseIds = useMemo(() => {
    if (isPlatformAdmin) return null;

    const ids = new Set<number>();
    if (sessionEnterpriseId) ids.add(sessionEnterpriseId);
    if (sessionMainEnterpriseId) ids.add(sessionMainEnterpriseId);
    enterprises.forEach((enterprise) => ids.add(enterprise.id));

    return ids;
  }, [isPlatformAdmin, sessionEnterpriseId, sessionMainEnterpriseId, enterprises]);

  const scopedEntries = useMemo(() => {
    return entries.filter((entry) => {
      if (allowedEnterpriseIds && !allowedEnterpriseIds.has(entry.EnterpriseId)) return false;
      if (filters.enterpriseId !== "all" && entry.EnterpriseId !== filters.enterpriseId) {
        return false;
      }
      return true;
    });
  }, [entries, allowedEnterpriseIds, filters.enterpriseId]);

  const filteredEntries = useMemo(() => {
    const query = filters.search.trim().toLowerCase();

    return scopedEntries
      .filter((entry) => {
        if (filters.category !== "all" && entry.category !== filters.category) return false;
        if (filters.paymentMethod !== "all" && entry.paymentMethod !== filters.paymentMethod) {
          return false;
        }
        if (filters.status !== "all" && entry.status !== filters.status) return false;

        if (filters.month !== "all" || filters.year !== "all") {
          const date = getEntryDate(entry.date);
          if (!date) return false;
          if (filters.month !== "all" && date.getMonth() !== filters.month) return false;
          if (filters.year !== "all" && date.getFullYear() !== filters.year) return false;
        }

        if (!query) return true;

        return [
          entry.label,
          entry.supplier,
          entry.reference,
          entry.note,
          getExpenseCategoryLabel(entry.category),
          getExpensePaymentMethodLabel(entry.paymentMethod),
        ].some((value) => String(value ?? "").toLowerCase().includes(query));
      })
      .sort((a, b) => {
        const aTime = getEntryDate(a.date)?.getTime() ?? 0;
        const bTime = getEntryDate(b.date)?.getTime() ?? 0;
        if (bTime !== aTime) return bTime - aTime;
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [scopedEntries, filters]);

  const stats = useMemo(() => {
    let total = 0;
    let paid = 0;
    let pending = 0;

    for (const entry of filteredEntries) {
      total += entry.amount;
      if (entry.status === "PAID") paid += entry.amount;
      else pending += entry.amount;
    }

    return {
      total: Math.round(total),
      paid: Math.round(paid),
      pending: Math.round(pending),
      count: filteredEntries.length,
      average: filteredEntries.length > 0 ? Math.round(total / filteredEntries.length) : 0,
    };
  }, [filteredEntries]);

  const categoryBreakdown = useMemo(() => {
    const totals = new Map<string, number>();

    for (const entry of filteredEntries) {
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
  }, [filteredEntries]);

  const monthlyTrend = useMemo(() => {
    const now = new Date();

    return Array.from({ length: 6 }, (_, index) => {
      const reference = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
      const month = reference.getMonth();
      const year = reference.getFullYear();

      const amount = scopedEntries.reduce((sum, entry) => {
        const date = getEntryDate(entry.date);
        if (!date || date.getMonth() !== month || date.getFullYear() !== year) return sum;
        return sum + entry.amount;
      }, 0);

      return {
        month,
        year,
        label: EXPENSE_MONTHS[month].slice(0, 3),
        amount: Math.round(amount),
      };
    });
  }, [scopedEntries]);

  const years = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const values = new Set<number>([
      currentYear,
      currentYear - 1,
      currentYear - 2,
      currentYear - 3,
      currentYear - 4,
    ]);

    entries.forEach((entry) => {
      const date = getEntryDate(entry.date);
      if (date) values.add(date.getFullYear());
    });

    return [...values].sort((a, b) => b - a);
  }, [entries]);

  const getEnterpriseName = useCallback(
    (enterpriseId: number) =>
      enterprises.find((enterprise) => enterprise.id === enterpriseId)?.name ??
      `Entreprise #${enterpriseId}`,
    [enterprises]
  );

  const updateFilter = useCallback(
    <K extends keyof ExpenseFilters>(key: K, value: ExpenseFilters[K]) => {
      setFilters((previous) => ({ ...previous, [key]: value }));
    },
    []
  );

  const resetFilters = useCallback(() => setFilters(DEFAULT_EXPENSE_FILTERS), []);

  const saveExpense = useCallback(
    async (draft: ExpenseDto, expenseId?: number): Promise<boolean> => {
      const enterpriseId = draft.EnterpriseId ?? sessionEnterpriseId ?? 0;
      const payload: ExpenseDto = {
        ...draft,
        label: draft.label.trim(),
        amount: String(draft.amount) || 0,
        supplier: draft.supplier?.trim() ?? "",
        reference: draft.reference?.trim() ?? "",
        note: draft.note?.trim() ?? "",
        EnterpriseId: enterpriseId,
      };

      setIsSaving(true);

      try {
        const response = expenseId
          ? await providers.API.update<ExpenseResponseDto>(
              providers.APIUrl,
              "expenses",
              null,
              payload,
              expenseId
            )
          : await providers.API.post<ExpenseResponseDto>(
              providers.APIUrl,
              "expenses",
              null,
              payload
            );

        const now = new Date().toISOString();

        setEntries((previous) => {
          const existing = expenseId
            ? previous.find((entry) => entry.id === expenseId)
            : undefined;

          const saved = normalizeExpense({
            ...(existing ?? {}),
            ...payload,
            ...(response?.data ?? {}),
            id: Number(response?.data?.id ?? expenseId ?? Date.now()),
            EnterpriseId: Number(response?.data?.EnterpriseId ?? enterpriseId),
            createdAt: String(response?.data?.createdAt ?? existing?.createdAt ?? now),
            updatedAt: String(response?.data?.updatedAt ?? now),
          });

          return expenseId
            ? previous.map((entry) => (entry.id === expenseId ? saved : entry))
            : [saved, ...previous];
        });

        toastSuccess(
          expenseId ? "Dépense modifiée" : "Dépense enregistrée",
          expenseId
            ? "L'écriture a été mise à jour avec succès."
            : "La nouvelle dépense a été ajoutée au journal."
        );
        return true;
      } catch (saveError) {
        console.error("Erreur lors de l'enregistrement de la dépense:", saveError);
        toastError(
          "Erreur",
          saveError instanceof Error
            ? saveError.message
            : "Erreur au serveur lors de l'enregistrement de la dépense"
        );
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [sessionEnterpriseId, toastError, toastSuccess]
  );

  const deleteExpense = useCallback(
    async (expenseId: number): Promise<boolean> => {
      try {
        await providers.API.delete(providers.APIUrl, "expenses", expenseId, {});
        setEntries((previous) => previous.filter((entry) => entry.id !== expenseId));
        toastSuccess("Bravo", "L'écriture a été supprimée du journal.");
        return true;
      } catch (deleteError) {
        console.error("Erreur lors de la suppression de la dépense:", deleteError);
        toastError(
          "Erreur",
          deleteError instanceof Error
            ? deleteError.message
            : "Erreur au serveur lors de la suppression de la dépense"
        );
        return false;
      }
    },
    [toastError, toastSuccess]
  );

  return {
    status,
    canAccess,
    isPlatformAdmin,
    sessionEnterpriseId,
    isLoading: status === "loading" || isLoading,
    isSaving,
    error,
    entries,
    enterprises,
    filters,
    updateFilter,
    resetFilters,
    filteredEntries,
    scopedEntries,
    stats,
    categoryBreakdown,
    monthlyTrend,
    years,
    getEnterpriseName,
    saveExpense,
    deleteExpense,
  };
}
