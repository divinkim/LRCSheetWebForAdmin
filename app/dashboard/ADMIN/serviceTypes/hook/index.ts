"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";

import { providers, REQUIRED_ADMIN_ROLES } from "@/index";
import { useToast } from "@/components/toast";
import type {
  Enterprise,
  EnterprisesResponseDto,
  ServiceType,
  ServiceTypeDto,
  ServiceTypeResponseDto,
  ServiceTypesResponseDto,
} from "@/types/global";

export type ServiceTypeFilters = {
  search: string;
  enterpriseId: number | "all";
};

const DEFAULT_FILTERS: ServiceTypeFilters = { search: "", enterpriseId: "all" };

export type NormalizedServiceType = {
  id: number;
  name: string;
  code: string;
  description: string;
  EnterpriseId: number;
  Enterprise?: Enterprise;
  Admins?: ServiceType["Admins"];
  createdAt: string;
  updatedAt: string;
  [key: string]: unknown;
};

const normalize = (st: Partial<ServiceType>): NormalizedServiceType => ({
  id: Number(st.id),
  name: String(st.name ?? ""),
  code: String(st.code ?? ""),
  description: String(st.description ?? ""),
  EnterpriseId: Number(st.EnterpriseId ?? 0),
  Enterprise: st.Enterprise,
  Admins: st.Admins,
  createdAt: String(st.createdAt ?? ""),
  updatedAt: String(st.updatedAt ?? ""),
});

export function useServiceTypes() {
  const { data: session, status } = useSession();
  const { success: toastSuccess, error: toastError } = useToast();
  const sessionUser = session?.user as
    | { adminRole?: string; role?: string; EnterpriseId?: number; MainEnterpriseId?: number }
    | undefined;

  const adminRole = String(sessionUser?.role ?? sessionUser?.adminRole ?? "");
  const sessionEnterpriseId = Number(sessionUser?.EnterpriseId ?? 0);
  const sessionMainEnterpriseId = Number(sessionUser?.MainEnterpriseId ?? sessionEnterpriseId);
  const canAccess = REQUIRED_ADMIN_ROLES.includes(adminRole);
  const isPlatformAdmin = adminRole === REQUIRED_ADMIN_ROLES[0];

  const [entries, setEntries] = useState<NormalizedServiceType[]>([]);
  const [enterprises, setEnterprises] = useState<Enterprise[]>([]);
  const [filters, setFilters] = useState<ServiceTypeFilters>(DEFAULT_FILTERS);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (status === "loading") return;
    if (status !== "authenticated" || !session?.user || !canAccess) { setIsLoading(false); return; }
    let cancelled = false;
    (async () => {
      try {
        setIsLoading(true);
        setError("");
        const [entRes, stRes] = await Promise.allSettled([
          providers.API.getAll<EnterprisesResponseDto>(providers.APIUrl, "enterprises", null),
          providers.API.getAll<ServiceTypesResponseDto>(providers.APIUrl, "service-types", null),
        ]);
        if (cancelled) return;
        const errors: string[] = [];
        let scopedEnterprises: Enterprise[] = [];
        if (entRes.status === "fulfilled") {
          const all = entRes.value.data ?? [];
          scopedEnterprises = isPlatformAdmin
            ? all
            : all.filter(
                (e) =>
                  e.id === sessionEnterpriseId ||
                  e.id === sessionMainEnterpriseId ||
                  e.MainEnterpriseId === sessionEnterpriseId ||
                  e.MainEnterpriseId === sessionMainEnterpriseId
              );
          setEnterprises(scopedEnterprises);
        } else {
          errors.push(entRes.reason instanceof Error ? entRes.reason.message : "Erreur lors de la récupération des entreprises");
        }

        if (stRes.status === "fulfilled") {
          const ids = new Set(scopedEnterprises.map((e) => e.id));
          if (!isPlatformAdmin) {
            if (sessionEnterpriseId) ids.add(sessionEnterpriseId);
            if (sessionMainEnterpriseId) ids.add(sessionMainEnterpriseId);
          }
          const raw = stRes.value.data ?? [];
          setEntries((isPlatformAdmin ? raw : raw.filter((st) => ids.has(Number(st.EnterpriseId)))).map(normalize));
        } else {
          setEntries([]);
          errors.push(stRes.reason instanceof Error ? stRes.reason.message : "Erreur lors de la récupération des types de service");
        }
        if (errors.length) { const msg = errors.join(" · "); setError(msg); toastError("Erreur", msg); }
      } catch (e) {
        if (!cancelled) {
          const msg = e instanceof Error ? e.message : "Erreur lors de la récupération des types de service";
          setError(msg);
          toastError("Erreur", msg);
        }
      } finally { if (!cancelled) setIsLoading(false); }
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
    if (filters.enterpriseId !== "all" && e.EnterpriseId !== Number(filters.enterpriseId)) return false;
    return true;
  }), [entries, allowedEnterpriseIds, filters.enterpriseId]);

  const filteredEntries = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return scopedEntries.filter((e) => {
      if (!q) return true;
      return [e.name, e.code, e.description, e.Enterprise?.name]
        .some((v) => String(v ?? "").toLowerCase().includes(q));
    }).sort((a, b) => a.name.localeCompare(b.name));
  }, [scopedEntries, filters.search]);

  const stats = useMemo(() => ({
    total: scopedEntries.length,
    withCode: scopedEntries.filter((e) => Boolean(e.code)).length,
    enterprises: new Set(scopedEntries.map((e) => e.EnterpriseId)).size,
  }), [scopedEntries]);

  const getEnterpriseName = useCallback(
    (id: number) => enterprises.find((e) => e.id === Number(id))?.name ?? `Entreprise #${id}`,
    [enterprises]
  );
  const updateFilter = useCallback(<K extends keyof ServiceTypeFilters>(key: K, value: ServiceTypeFilters[K]) => setFilters((p) => ({ ...p, [key]: value })), []);
  const resetFilters = useCallback(() => setFilters(DEFAULT_FILTERS), []);

  const saveServiceType = useCallback(async (draft: ServiceTypeDto, id?: number) => {
    if (!canAccess) { toastError("Accès restreint", "Vous n'avez pas les droits nécessaires pour effectuer cette action."); return null; }
    try {
      setIsSaving(true);
      const response = id
        ? await providers.API.update<ServiceTypeResponseDto>(providers.APIUrl, "service-types", null, draft, id)
        : await providers.API.post<ServiceTypeResponseDto>(providers.APIUrl, "service-types", null, draft);
      const saved = normalize(response.data);
      setEntries((prev) => prev.some((e) => e.id === saved.id) ? prev.map((e) => (e.id === saved.id ? saved : e)) : [saved, ...prev]);
      toastSuccess(id ? "Type de service mis à jour" : "Type de service créé", id ? "Le type de service a été modifié avec succès." : "Le type de service a été enregistré avec succès.");
      return saved;
    } catch (e) {
      toastError("Enregistrement impossible", e instanceof Error ? e.message : "Une erreur est survenue lors de l'enregistrement.");
      return null;
    } finally { setIsSaving(false); }
  }, [canAccess, toastError, toastSuccess]);

  const deleteServiceType = useCallback(async (id: number) => {
    if (!canAccess) { toastError("Accès restreint", "Vous n'avez pas les droits nécessaires pour effectuer cette action."); return false; }
    try {
      await providers.API.delete(providers.APIUrl, "service-types", id, {});
      setEntries((prev) => prev.filter((e) => e.id !== id));
      toastSuccess("Type de service supprimé", "Le type de service a été supprimé.");
      return true;
    } catch (e) {
      toastError("Suppression impossible", e instanceof Error ? e.message : "Une erreur est survenue lors de la suppression.");
      return false;
    }
  }, [canAccess, toastError, toastSuccess]);

  return {
    status,
    canAccess,
    isPlatformAdmin,
    sessionEnterpriseId,
    isLoading,
    isSaving,
    error,
    enterprises,
    filters,
    updateFilter,
    resetFilters,
    filteredEntries,
    stats,
    getEnterpriseName,
    saveServiceType,
    deleteServiceType,
  };
}
