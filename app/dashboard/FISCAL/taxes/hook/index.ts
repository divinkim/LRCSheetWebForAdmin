"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";

import { providers, REQUIRED_ADMIN_ROLES } from "@/index";
import { useToast } from "@/components/toast";
import type {
  Enterprise,
  EnterprisesResponseDto,
  FiscalDeclarationType,
  FiscalTax,
  FiscalTaxDto,
  FiscalTaxFrequency,
  FiscalTaxesResponseDto,
  FiscalTaxResponseDto,
  FiscalTaxStatus,
} from "@/types/global";

export const FISCAL_TAX_TYPES: { value: FiscalDeclarationType; label: string }[] = [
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

export const FISCAL_TAX_FREQUENCIES: { value: FiscalTaxFrequency; label: string }[] = [
  { value: "MONTHLY", label: "Mensuelle" },
  { value: "QUARTERLY", label: "Trimestrielle" },
  { value: "SEMI_ANNUAL", label: "Semestrielle" },
  { value: "ANNUAL", label: "Annuelle" },
  { value: "ONE_TIME", label: "Ponctuelle" },
];

export const FISCAL_TAX_STATUSES: { value: FiscalTaxStatus; label: string }[] = [
  { value: "ACTIVE", label: "Active" },
  { value: "INACTIVE", label: "Inactive" },
];

export type FiscalTaxFilters = {
  search: string;
  type: string;
  frequency: string;
  status: string;
  enterpriseId: number | "all";
};

export const DEFAULT_TAX_FILTERS: FiscalTaxFilters = {
  search: "",
  type: "all",
  frequency: "all",
  status: "all",
  enterpriseId: "all",
};

export const getTaxTypeLabel = (value: string) => FISCAL_TAX_TYPES.find((t) => t.value === value)?.label ?? (value || "Autre");
export const getTaxFrequencyLabel = (value: string) => FISCAL_TAX_FREQUENCIES.find((f) => f.value === value)?.label ?? "—";
export const getTaxStatusLabel = (value: string) => FISCAL_TAX_STATUSES.find((s) => s.value === value)?.label ?? "Inactive";

export type NormalizedFiscalTax = {
  id: number;
  name: string;
  code: string;
  type: FiscalDeclarationType;
  rate: number | null;
  frequency: FiscalTaxFrequency;
  authority: string;
  description: string;
  status: FiscalTaxStatus;
  EnterpriseId: number;
  Enterprise?: Enterprise;
  createdAt: string;
  updatedAt: string;
  [key: string]: any;
};

const normalize = (t: Partial<FiscalTax>): NormalizedFiscalTax => ({
  id: Number(t.id),
  name: String(t.name ?? ""),
  code: String(t.code ?? ""),
  type: (t.type ?? "OTHER") as FiscalDeclarationType,
  rate: t.rate === null || t.rate === undefined || t.rate === "" ? null : Number(t.rate),
  frequency: (t.frequency ?? "MONTHLY") as FiscalTaxFrequency,
  authority: String(t.authority ?? ""),
  description: String(t.description ?? ""),
  status: (t.status ?? "ACTIVE") as FiscalTaxStatus,
  EnterpriseId: Number(t.EnterpriseId ?? 0),
  Enterprise: t.Enterprise,
  createdAt: String(t.createdAt ?? ""),
  updatedAt: String(t.updatedAt ?? ""),
});

export function useFiscalTaxes() {
  const { data: session, status } = useSession();
  const { success: toastSuccess, error: toastError } = useToast();
  const sessionUser = session?.user as { adminRole?: string; EnterpriseId?: number; MainEnterpriseId?: number } | undefined;

  const adminRole = String(sessionUser?.adminRole ?? "");
  const sessionEnterpriseId = Number(sessionUser?.EnterpriseId ?? 0);
  const sessionMainEnterpriseId = Number(sessionUser?.MainEnterpriseId ?? sessionEnterpriseId);
  const canAccess = REQUIRED_ADMIN_ROLES.includes(adminRole);
  const isPlatformAdmin = adminRole === REQUIRED_ADMIN_ROLES[0];

  const [entries, setEntries] = useState<NormalizedFiscalTax[]>([]);
  const [enterprises, setEnterprises] = useState<Enterprise[]>([]);
  const [filters, setFilters] = useState<FiscalTaxFilters>(DEFAULT_TAX_FILTERS);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (status === "loading") return;
    if (status !== "authenticated" || !session?.user || !canAccess) { setIsLoading(false); return; }
    let cancelled = false;
    (async () => {
      try {
        setIsLoading(true); setError("");
        const [entRes, taxRes] = await Promise.allSettled([
          providers.API.getAll<EnterprisesResponseDto>(providers.APIUrl, "enterprises", null),
          providers.API.getAll<FiscalTaxesResponseDto>(providers.APIUrl, "fiscal-taxes", null),
        ]);
        if (cancelled) return;
        const errors: string[] = [];
        let scopedEnterprises: Enterprise[] = [];
        if (entRes.status === "fulfilled") {
          const all = entRes.value.data ?? [];
          scopedEnterprises = isPlatformAdmin ? all : all.filter((e) => e.id === sessionEnterpriseId || e.id === sessionMainEnterpriseId || e.MainEnterpriseId === sessionEnterpriseId || e.MainEnterpriseId === sessionMainEnterpriseId);
          setEnterprises(scopedEnterprises);
        } else errors.push(entRes.reason instanceof Error ? entRes.reason.message : "Erreur lors de la récupération des entreprises");

        if (taxRes.status === "fulfilled") {
          const ids = new Set(scopedEnterprises.map((e) => e.id));
          if (!isPlatformAdmin) { if (sessionEnterpriseId) ids.add(sessionEnterpriseId); if (sessionMainEnterpriseId) ids.add(sessionMainEnterpriseId); }
          const raw = taxRes.value.data ?? [];
          setEntries((isPlatformAdmin ? raw : raw.filter((t) => ids.has(Number(t.EnterpriseId)))).map(normalize));
        } else { setEntries([]); errors.push(taxRes.reason instanceof Error ? taxRes.reason.message : "Erreur lors de la récupération des taxes"); }
        if (errors.length) { const msg = errors.join(" · "); setError(msg); toastError("Erreur", msg); }
      } catch (e) { if (!cancelled) { const msg = e instanceof Error ? e.message : "Erreur lors de la récupération des taxes"; setError(msg); toastError("Erreur", msg); } }
      finally { if (!cancelled) setIsLoading(false); }
    })();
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
    return scopedEntries.filter((e) => {
      if (filters.type !== "all" && e.type !== filters.type) return false;
      if (filters.frequency !== "all" && e.frequency !== filters.frequency) return false;
      if (filters.status !== "all" && e.status !== filters.status) return false;
      if (!q) return true;
      return [e.name, e.code, e.authority, e.description, getTaxTypeLabel(e.type), getTaxFrequencyLabel(e.frequency)].some((v) => String(v ?? "").toLowerCase().includes(q));
    }).sort((a, b) => a.name.localeCompare(b.name));
  }, [scopedEntries, filters]);

  const stats = useMemo(() => ({
    total: filteredEntries.length,
    active: filteredEntries.filter((e) => e.status === "ACTIVE").length,
    inactive: filteredEntries.filter((e) => e.status === "INACTIVE").length,
  }), [filteredEntries]);

  const getEnterpriseName = useCallback((id: number) => enterprises.find((e) => e.id === id)?.name ?? `Entreprise #${id}`, [enterprises]);
  const updateFilter = useCallback(<K extends keyof FiscalTaxFilters>(key: K, value: FiscalTaxFilters[K]) => setFilters((p) => ({ ...p, [key]: value })), []);
  const resetFilters = useCallback(() => setFilters(DEFAULT_TAX_FILTERS), []);

  const saveTax = useCallback(async (draft: FiscalTaxDto, id?: number) => {
    if (!canAccess) { toastError("Accès restreint", "Vous n'avez pas les droits nécessaires pour effectuer cette action."); return null; }
    try {
      setIsSaving(true);
      const response = id
        ? await providers.API.update<FiscalTaxResponseDto>(providers.APIUrl, "fiscal-taxes", null, draft, id)
        : await providers.API.post<FiscalTaxResponseDto>(providers.APIUrl, "fiscal-taxes", null, draft);
      const saved = normalize(response.data);
      setEntries((prev) => prev.some((e) => e.id === saved.id) ? prev.map((e) => (e.id === saved.id ? saved : e)) : [saved, ...prev]);
      toastSuccess(id ? "Taxe mise à jour" : "Taxe créée", id ? "La taxe a été modifiée avec succès." : "La taxe a été enregistrée avec succès.");
      return saved;
    } catch (e) { toastError("Enregistrement impossible", e instanceof Error ? e.message : "Une erreur est survenue lors de l'enregistrement."); return null; }
    finally { setIsSaving(false); }
  }, [canAccess, toastError, toastSuccess]);

  const deleteTax = useCallback(async (id: number) => {
    if (!canAccess) { toastError("Accès restreint", "Vous n'avez pas les droits nécessaires pour effectuer cette action."); return false; }
    try {
      await providers.API.delete(providers.APIUrl, "fiscal-taxes", id, {});
      setEntries((prev) => prev.filter((e) => e.id !== id));
      toastSuccess("Taxe supprimée", "La taxe a été supprimée.");
      return true;
    } catch (e) { toastError("Suppression impossible", e instanceof Error ? e.message : "Une erreur est survenue lors de la suppression."); return false; }
  }, [canAccess, toastError, toastSuccess]);

  return { status, canAccess, isPlatformAdmin, sessionEnterpriseId, isLoading, isSaving, error, enterprises, filters, updateFilter, resetFilters, filteredEntries, stats, getEnterpriseName, saveTax, deleteTax };
}
