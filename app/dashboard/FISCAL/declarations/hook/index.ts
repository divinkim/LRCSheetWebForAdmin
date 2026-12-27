"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";

import { providers, REQUIRED_ADMIN_ROLES } from "@/index";
import { useToast } from "@/components/toast";
import type {
  Enterprise,
  EnterprisesResponseDto,
  FiscalDeclaration,
  FiscalDeclarationDto,
  FiscalDeclarationStatus,
  FiscalDeclarationType,
  FiscalDeclarationsResponseDto,
  FiscalDeclarationResponseDto,
} from "@/types/global";

export const FISCAL_CURRENCY = "XAF";

export const FISCAL_MONTHS = [
  "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
  "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre",
];

export const FISCAL_DECLARATION_TYPES: { value: FiscalDeclarationType; label: string }[] = [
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

export const FISCAL_DECLARATION_STATUSES: { value: FiscalDeclarationStatus; label: string }[] = [
  { value: "DRAFT", label: "Brouillon" },
  { value: "PENDING", label: "En attente" },
  { value: "DECLARED", label: "Déclarée" },
  { value: "PAID", label: "Payée" },
  { value: "OVERDUE", label: "En retard" },
];

export type FiscalDeclarationFilters = {
  search: string;
  type: string;
  status: string;
  month: number | "all";
  year: number | "all";
  enterpriseId: number | "all";
};

export const DEFAULT_FISCAL_FILTERS: FiscalDeclarationFilters = {
  search: "",
  type: "all",
  status: "all",
  month: "all",
  year: "all",
  enterpriseId: "all",
};

export const getFiscalTypeLabel = (value: string) =>
  FISCAL_DECLARATION_TYPES.find((t) => t.value === value)?.label ?? (value || "Autre");

export const getFiscalStatusLabel = (value: string) =>
  FISCAL_DECLARATION_STATUSES.find((s) => s.value === value)?.label ?? (value || "Brouillon");

const getDate = (value: string) => {
  if (!value) return null;
  const d = new Date(value.length === 10 ? `${value}T00:00:00` : value);
  return Number.isNaN(d.getTime()) ? null : d;
};

export type NormalizedFiscalDeclaration = {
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
  Enterprise?: Enterprise;
  createdAt: string;
  updatedAt: string;
  [key: string]: any;
};

const normalize = (e: Partial<FiscalDeclaration>): NormalizedFiscalDeclaration => ({
  id: Number(e.id),
  reference: String(e.reference ?? ""),
  type: (e.type ?? "OTHER") as FiscalDeclarationType,
  period: String(e.period ?? ""),
  dueDate: String(e.dueDate ?? ""),
  amount: Number(e.amount ?? 0),
  penaltyAmount: Number(e.penaltyAmount ?? 0),
  status: (e.status ?? "PENDING") as FiscalDeclarationStatus,
  authority: String(e.authority ?? ""),
  note: String(e.note ?? ""),
  EnterpriseId: Number(e.EnterpriseId ?? 0),
  Enterprise: e.Enterprise,
  createdAt: String(e.createdAt ?? ""),
  updatedAt: String(e.updatedAt ?? ""),
});

export function useFiscalDeclarations() {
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

  const [entries, setEntries] = useState<NormalizedFiscalDeclaration[]>([]);
  const [enterprises, setEnterprises] = useState<Enterprise[]>([]);
  const [filters, setFilters] = useState<FiscalDeclarationFilters>(DEFAULT_FISCAL_FILTERS);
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
        const [entRes, decRes] = await Promise.allSettled([
          providers.API.getAll<EnterprisesResponseDto>(providers.APIUrl, "enterprises", null),
          providers.API.getAll<FiscalDeclarationsResponseDto>(providers.APIUrl, "fiscal-declarations", null),
        ]);
        if (cancelled) return;

        const errors: string[] = [];
        let scopedEnterprises: Enterprise[] = [];

        if (entRes.status === "fulfilled") {
          const all = entRes.value.data ?? [];
          scopedEnterprises = isPlatformAdmin
            ? all
            : all.filter((e) =>
                e.id === sessionEnterpriseId || e.id === sessionMainEnterpriseId ||
                e.MainEnterpriseId === sessionEnterpriseId || e.MainEnterpriseId === sessionMainEnterpriseId
              );
          setEnterprises(scopedEnterprises);
        } else {
          errors.push(entRes.reason instanceof Error ? entRes.reason.message : "Erreur lors de la récupération des entreprises");
        }

        if (decRes.status === "fulfilled") {
          const ids = new Set(scopedEnterprises.map((e) => e.id));
          if (!isPlatformAdmin) { if (sessionEnterpriseId) ids.add(sessionEnterpriseId); if (sessionMainEnterpriseId) ids.add(sessionMainEnterpriseId); }
          const raw = decRes.value.data ?? [];
          const scoped = isPlatformAdmin ? raw : raw.filter((d) => ids.has(Number(d.EnterpriseId)));
          setEntries(scoped.map(normalize));
        } else {
          setEntries([]);
          errors.push(decRes.reason instanceof Error ? decRes.reason.message : "Erreur lors de la récupération des déclarations fiscales");
        }

        if (errors.length > 0) { const msg = errors.join(" · "); setError(msg); toastError("Erreur", msg); }
      } catch (e) {
        if (cancelled) return;
        const msg = e instanceof Error ? e.message : "Erreur lors de la récupération des déclarations fiscales";
        setError(msg); toastError("Erreur", msg);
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

  const scopedEntries = useMemo(() => entries.filter((e) => {
    if (allowedEnterpriseIds && !allowedEnterpriseIds.has(e.EnterpriseId)) return false;
    if (filters.enterpriseId !== "all" && e.EnterpriseId !== filters.enterpriseId) return false;
    return true;
  }), [entries, allowedEnterpriseIds, filters.enterpriseId]);

  const filteredEntries = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return scopedEntries
      .filter((e) => {
        if (filters.type !== "all" && e.type !== filters.type) return false;
        if (filters.status !== "all" && e.status !== filters.status) return false;
        if (filters.month !== "all" || filters.year !== "all") {
          const d = getDate(e.dueDate) ?? getDate(e.period);
          if (!d) return false;
          if (filters.month !== "all" && d.getMonth() !== filters.month) return false;
          if (filters.year !== "all" && d.getFullYear() !== filters.year) return false;
        }
        if (!q) return true;
        return [e.reference, e.period, e.authority, e.note, getFiscalTypeLabel(e.type), getFiscalStatusLabel(e.status)]
          .some((v) => String(v ?? "").toLowerCase().includes(q));
      })
      .sort((a, b) => (getDate(b.dueDate)?.getTime() ?? 0) - (getDate(a.dueDate)?.getTime() ?? 0));
  }, [scopedEntries, filters]);

  const stats = useMemo(() => {
    let total = 0, paid = 0, pending = 0, overdue = 0;
    for (const e of filteredEntries) {
      total += e.amount + e.penaltyAmount;
      if (e.status === "PAID") paid += e.amount + e.penaltyAmount;
      if (e.status === "DECLARED" || e.status === "DRAFT" || e.status === "PENDING") pending += e.amount + e.penaltyAmount;
      if (e.status === "OVERDUE") overdue += e.amount + e.penaltyAmount;
    }
    return { total: Math.round(total), paid: Math.round(paid), pending: Math.round(pending), overdue: Math.round(overdue), count: filteredEntries.length };
  }, [filteredEntries]);

  const years = useMemo(() => {
    const current = new Date().getFullYear();
    const found = new Set<number>([current, current - 1]);
    entries.forEach((e) => { const d = getDate(e.dueDate) ?? getDate(e.period); if (d) found.add(d.getFullYear()); });
    return [...found].sort((a, b) => b - a);
  }, [entries]);

  const getEnterpriseName = useCallback((id: number) => enterprises.find((e) => e.id === id)?.name ?? `Entreprise #${id}`, [enterprises]);

  const updateFilter = useCallback(<K extends keyof FiscalDeclarationFilters>(key: K, value: FiscalDeclarationFilters[K]) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }, []);
  const resetFilters = useCallback(() => setFilters(DEFAULT_FISCAL_FILTERS), []);

  const saveDeclaration = useCallback(async (draft: FiscalDeclarationDto, declarationId?: number) => {
    if (!canAccess) { toastError("Accès restreint", "Vous n'avez pas les droits nécessaires pour effectuer cette action."); return null; }
    try {
      setIsSaving(true);
      const response = declarationId
        ? await providers.API.update<FiscalDeclarationResponseDto>(providers.APIUrl, "fiscal-declarations", null, draft, declarationId)
        : await providers.API.post<FiscalDeclarationResponseDto>(providers.APIUrl, "fiscal-declarations", null, draft);
      const saved = normalize(response.data);
      setEntries((prev) => {
        const exists = prev.some((e) => e.id === saved.id);
        return exists ? prev.map((e) => (e.id === saved.id ? saved : e)) : [saved, ...prev];
      });
      toastSuccess(declarationId ? "Déclaration mise à jour" : "Déclaration créée", declarationId ? "La déclaration fiscale a été modifiée avec succès." : "La déclaration fiscale a été enregistrée avec succès.");
      return saved;
    } catch (e) {
      toastError("Enregistrement impossible", e instanceof Error ? e.message : "Une erreur est survenue lors de l'enregistrement de la déclaration.");
      return null;
    } finally {
      setIsSaving(false);
    }
  }, [canAccess, toastError, toastSuccess]);

  const deleteDeclaration = useCallback(async (id: number) => {
    if (!canAccess) { toastError("Accès restreint", "Vous n'avez pas les droits nécessaires pour effectuer cette action."); return false; }
    try {
      await providers.API.delete(providers.APIUrl, "fiscal-declarations", id, {});
      setEntries((prev) => prev.filter((e) => e.id !== id));
      toastSuccess("Déclaration supprimée", "L'écriture fiscale a été supprimée du journal.");
      return true;
    } catch (e) {
      toastError("Suppression impossible", e instanceof Error ? e.message : "Une erreur est survenue lors de la suppression.");
      return false;
    }
  }, [canAccess, toastError, toastSuccess]);

  return {
    status, canAccess, isPlatformAdmin, sessionEnterpriseId,
    isLoading, isSaving, error, enterprises, filters, updateFilter, resetFilters,
    filteredEntries, stats, years, getEnterpriseName, saveDeclaration, deleteDeclaration,
  };
}
