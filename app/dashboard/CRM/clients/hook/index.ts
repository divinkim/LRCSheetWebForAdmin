"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { providers, REQUIRED_ADMIN_ROLES } from "@/index";
import { useToast } from "@/components/toast";
import type { CrmContact, CrmContactDto, CrmContactResponseDto, CrmContactsResponseDto, CrmContactStatus, CrmContactType, Enterprise, EnterprisesResponseDto } from "@/types/global";

export const CRM_TYPES: { value: CrmContactType; label: string }[] = [
  { value: "CLIENT", label: "Client" },
  { value: "LEAD", label: "Prospect / Lead" },
];
export const CRM_STATUSES: { value: CrmContactStatus; label: string }[] = [
  { value: "ACTIVE", label: "Actif" },
  { value: "PROSPECT", label: "Prospect" },
  { value: "INACTIVE", label: "Inactif" },
  { value: "LOST", label: "Perdu" },
];
export const getCrmTypeLabel = (v: string) => CRM_TYPES.find((t) => t.value === v)?.label ?? "Client";
export const getCrmStatusLabel = (v: string) => CRM_STATUSES.find((s) => s.value === v)?.label ?? "Actif";

export type NormalizedCrmContact = {
  id: number; name: string; companyName: string; email: string; phone: string; address: string;
  type: CrmContactType; status: CrmContactStatus; source: string; note: string;
  EnterpriseId: number; Enterprise?: Enterprise; createdAt: string; updatedAt: string; [key: string]: any;
};
const normalize = (c: Partial<CrmContact>): NormalizedCrmContact => ({
  id: Number(c.id), name: String(c.name ?? ""), companyName: String(c.companyName ?? ""), email: String(c.email ?? ""),
  phone: String(c.phone ?? ""), address: String(c.address ?? ""), type: (c.type ?? "CLIENT") as CrmContactType,
  status: (c.status ?? "ACTIVE") as CrmContactStatus, source: String(c.source ?? ""), note: String(c.note ?? ""),
  EnterpriseId: Number(c.EnterpriseId ?? 0), Enterprise: c.Enterprise, createdAt: String(c.createdAt ?? ""), updatedAt: String(c.updatedAt ?? ""),
});

export function useCrmContacts() {
  const { data: session, status } = useSession();
  const { success: toastSuccess, error: toastError } = useToast();
  const sessionUser = session?.user as { adminRole?: string; EnterpriseId?: number; MainEnterpriseId?: number } | undefined;
  const adminRole = String(sessionUser?.adminRole ?? "");
  const sessionEnterpriseId = Number(sessionUser?.EnterpriseId ?? 0);
  const sessionMainEnterpriseId = Number(sessionUser?.MainEnterpriseId ?? sessionEnterpriseId);
  const canAccess = REQUIRED_ADMIN_ROLES.includes(adminRole);
  const isPlatformAdmin = adminRole === REQUIRED_ADMIN_ROLES[0];

  const [entries, setEntries] = useState<NormalizedCrmContact[]>([]);
  const [enterprises, setEnterprises] = useState<Enterprise[]>([]);
  const [filters, setFilters] = useState({ search: "", type: "all", status: "all", enterpriseId: "all" as number | "all" });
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
        const [entRes, res] = await Promise.allSettled([
          providers.API.getAll<EnterprisesResponseDto>(providers.APIUrl, "enterprises", null),
          providers.API.getAll<CrmContactsResponseDto>(providers.APIUrl, "crm-contacts", null),
        ]);
        if (cancelled) return;
        const errs: string[] = []; let scopedEnterprises: Enterprise[] = [];
        if (entRes.status === "fulfilled") {
          const all = entRes.value.data ?? [];
          scopedEnterprises = isPlatformAdmin ? all : all.filter((e) => e.id === sessionEnterpriseId || e.id === sessionMainEnterpriseId || e.MainEnterpriseId === sessionEnterpriseId || e.MainEnterpriseId === sessionMainEnterpriseId);
          setEnterprises(scopedEnterprises);
        } else errs.push(entRes.reason instanceof Error ? entRes.reason.message : "Erreur entreprises");
        if (res.status === "fulfilled") {
          const ids = new Set(scopedEnterprises.map((e) => e.id));
          if (!isPlatformAdmin) { if (sessionEnterpriseId) ids.add(sessionEnterpriseId); if (sessionMainEnterpriseId) ids.add(sessionMainEnterpriseId); }
          const raw = res.value.data ?? [];
          setEntries((isPlatformAdmin ? raw : raw.filter((c) => ids.has(Number(c.EnterpriseId)))).map(normalize));
        } else { setEntries([]); errs.push(res.reason instanceof Error ? res.reason.message : "Erreur contacts"); }
        if (errs.length) { const msg = errs.join(" · "); setError(msg); toastError("Erreur", msg); }
      } catch (e) { if (!cancelled) { const msg = e instanceof Error ? e.message : "Erreur chargement"; setError(msg); toastError("Erreur", msg); } }
      finally { if (!cancelled) setIsLoading(false); }
    })();
    return () => { cancelled = true; };
  }, [status, session, canAccess, isPlatformAdmin, sessionEnterpriseId, sessionMainEnterpriseId, toastError]);

  const allowedEnterpriseIds = useMemo(() => { if (isPlatformAdmin) return null; const ids = new Set<number>(); if (sessionEnterpriseId) ids.add(sessionEnterpriseId); if (sessionMainEnterpriseId) ids.add(sessionMainEnterpriseId); enterprises.forEach((e) => ids.add(e.id)); return ids; }, [isPlatformAdmin, sessionEnterpriseId, sessionMainEnterpriseId, enterprises]);
  const scopedEntries = useMemo(() => entries.filter((e) => { if (allowedEnterpriseIds && !allowedEnterpriseIds.has(e.EnterpriseId)) return false; if (filters.enterpriseId !== "all" && e.EnterpriseId !== filters.enterpriseId) return false; return true; }), [entries, allowedEnterpriseIds, filters.enterpriseId]);
  const filteredEntries = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return scopedEntries.filter((e) => {
      if (filters.type !== "all" && e.type !== filters.type) return false;
      if (filters.status !== "all" && e.status !== filters.status) return false;
      if (!q) return true;
      return [e.name, e.companyName, e.email, e.phone, e.source, e.note].some((v) => String(v ?? "").toLowerCase().includes(q));
    }).sort((a, b) => a.name.localeCompare(b.name));
  }, [scopedEntries, filters]);

  const stats = useMemo(() => ({ total: filteredEntries.length, clients: filteredEntries.filter((e) => e.type === "CLIENT").length, leads: filteredEntries.filter((e) => e.type === "LEAD").length, active: filteredEntries.filter((e) => e.status === "ACTIVE").length }), [filteredEntries]);
  const getEnterpriseName = useCallback((id: number) => enterprises.find((e) => e.id === id)?.name ?? `Entreprise #${id}`, [enterprises]);
  const updateFilter = useCallback((key: string, value: any) => setFilters((p) => ({ ...p, [key]: value })), []);
  const resetFilters = useCallback(() => setFilters({ search: "", type: "all", status: "all", enterpriseId: "all" }), []);

  const saveContact = useCallback(async (draft: CrmContactDto, id?: number) => {
    if (!canAccess) { toastError("Accès restreint", "Action non autorisée."); return null; }
    try { setIsSaving(true);
      const response = id ? await providers.API.update<CrmContactResponseDto>(providers.APIUrl, "crm-contacts", null, draft, id) : await providers.API.post<CrmContactResponseDto>(providers.APIUrl, "crm-contacts", null, draft);
      const saved = normalize(response.data);
      setEntries((prev) => prev.some((e) => e.id === saved.id) ? prev.map((e) => e.id === saved.id ? saved : e) : [saved, ...prev]);
      toastSuccess(id ? "Contact mis à jour" : "Contact créé", "Enregistrement effectué avec succès."); return saved;
    } catch (e) { toastError("Enregistrement impossible", e instanceof Error ? e.message : "Erreur."); return null; } finally { setIsSaving(false); }
  }, [canAccess, toastError, toastSuccess]);

  const deleteContact = useCallback(async (id: number) => {
    if (!canAccess) { toastError("Accès restreint", "Action non autorisée."); return false; }
    try { await providers.API.delete(providers.APIUrl, "crm-contacts", id, {}); setEntries((p) => p.filter((e) => e.id !== id)); toastSuccess("Contact supprimé", "Le contact a été supprimé."); return true; }
    catch (e) { toastError("Suppression impossible", e instanceof Error ? e.message : "Erreur."); return false; }
  }, [canAccess, toastError, toastSuccess]);

  return { status, canAccess, isPlatformAdmin, sessionEnterpriseId, isLoading, isSaving, error, enterprises, filters, updateFilter, resetFilters, filteredEntries, stats, getEnterpriseName, saveContact, deleteContact };
}
