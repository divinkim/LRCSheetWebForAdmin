"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { providers, REQUIRED_ADMIN_ROLES } from "@/index";
import { useToast } from "@/components/toast";
import type { CrmContact, CrmContactsResponseDto, Enterprise, EnterprisesResponseDto, SalesOrder, SalesOrderDto, SalesOrderResponseDto, SalesOrdersResponseDto, SalesOrderStatus, SalesOrderType } from "@/types/global";

export const SALES_TYPES: { value: SalesOrderType; label: string }[] = [
  { value: "QUOTE", label: "Devis" },
  { value: "ORDER", label: "Commande" },
];
export const SALES_STATUSES: { value: SalesOrderStatus; label: string }[] = [
  { value: "DRAFT", label: "Brouillon" },
  { value: "SENT", label: "Envoyé" },
  { value: "ACCEPTED", label: "Accepté" },
  { value: "CONFIRMED", label: "Confirmé" },
  { value: "DELIVERED", label: "Livré" },
  { value: "PAID", label: "Payé" },
  { value: "CANCELLED", label: "Annulé" },
];
export const getSalesTypeLabel = (v: string) => SALES_TYPES.find((t) => t.value === v)?.label ?? "Commande";
export const getSalesStatusLabel = (v: string) => SALES_STATUSES.find((s) => s.value === v)?.label ?? "Brouillon";

export type NormalizedSalesOrder = { id: number; reference: string; type: SalesOrderType; status: SalesOrderStatus; clientName: string; CrmContactId: number | null; CrmContact?: CrmContact; issueDate: string; dueDate: string; totalAmount: number; note: string; EnterpriseId: number; Enterprise?: Enterprise; createdAt: string; updatedAt: string; [key: string]: any; };
const normalize = (o: Partial<SalesOrder>): NormalizedSalesOrder => ({ id: Number(o.id), reference: String(o.reference ?? ""), type: (o.type ?? "ORDER") as SalesOrderType, status: (o.status ?? "DRAFT") as SalesOrderStatus, clientName: String(o.clientName ?? ""), CrmContactId: o.CrmContactId ? Number(o.CrmContactId) : null, CrmContact: o.CrmContact, issueDate: String(o.issueDate ?? ""), dueDate: String(o.dueDate ?? ""), totalAmount: Number(o.totalAmount ?? 0), note: String(o.note ?? ""), EnterpriseId: Number(o.EnterpriseId ?? 0), Enterprise: o.Enterprise, createdAt: String(o.createdAt ?? ""), updatedAt: String(o.updatedAt ?? "") });

const getDate = (v: string) => { if (!v) return null; const d = new Date(v.length === 10 ? `${v}T00:00:00` : v); return Number.isNaN(d.getTime()) ? null : d; };

export function useSalesOrders() {
  const { data: session, status } = useSession();
  const { success: toastSuccess, error: toastError } = useToast();
  const sessionUser = session?.user as { adminRole?: string; EnterpriseId?: number; MainEnterpriseId?: number } | undefined;
  const adminRole = String(sessionUser?.adminRole ?? "");
  const sessionEnterpriseId = Number(sessionUser?.EnterpriseId ?? 0);
  const sessionMainEnterpriseId = Number(sessionUser?.MainEnterpriseId ?? sessionEnterpriseId);
  const canAccess = REQUIRED_ADMIN_ROLES.includes(adminRole);
  const isPlatformAdmin = adminRole === REQUIRED_ADMIN_ROLES[0];
  const [entries, setEntries] = useState<NormalizedSalesOrder[]>([]);
  const [contacts, setContacts] = useState<CrmContact[]>([]);
  const [enterprises, setEnterprises] = useState<Enterprise[]>([]);
  const [filters, setFilters] = useState({ search: "", type: "all", status: "all", enterpriseId: "all" as number | "all" });
  const [isLoading, setIsLoading] = useState(true); const [isSaving, setIsSaving] = useState(false); const [error, setError] = useState("");

  useEffect(() => { if (status === "loading") return; if (status !== "authenticated" || !session?.user || !canAccess) { setIsLoading(false); return; } let cancelled = false;
    (async () => { try { setIsLoading(true); setError("");
      const [entRes, ordRes, ctRes] = await Promise.allSettled([
        providers.API.getAll<EnterprisesResponseDto>(providers.APIUrl, "enterprises", null),
        providers.API.getAll<SalesOrdersResponseDto>(providers.APIUrl, "sales-orders", null),
        providers.API.getAll<CrmContactsResponseDto>(providers.APIUrl, "crm-contacts", null),
      ]); if (cancelled) return; const errs: string[] = []; let scopedEnterprises: Enterprise[] = [];
      if (entRes.status === "fulfilled") { const all = entRes.value.data ?? []; scopedEnterprises = isPlatformAdmin ? all : all.filter((e) => e.id === sessionEnterpriseId || e.id === sessionMainEnterpriseId || e.MainEnterpriseId === sessionEnterpriseId || e.MainEnterpriseId === sessionMainEnterpriseId); setEnterprises(scopedEnterprises); } else errs.push("Erreur entreprises");
      const ids = new Set(scopedEnterprises.map((e) => e.id)); if (!isPlatformAdmin) { if (sessionEnterpriseId) ids.add(sessionEnterpriseId); if (sessionMainEnterpriseId) ids.add(sessionMainEnterpriseId); }
      if (ordRes.status === "fulfilled") { const raw = ordRes.value.data ?? []; setEntries((isPlatformAdmin ? raw : raw.filter((o) => ids.has(Number(o.EnterpriseId)))).map(normalize)); } else { setEntries([]); errs.push("Erreur devis/commandes"); }
      if (ctRes.status === "fulfilled") { const raw = ctRes.value.data ?? []; setContacts(isPlatformAdmin ? raw : raw.filter((c) => ids.has(Number(c.EnterpriseId)))); } else setContacts([]);
      if (errs.length) { const msg = errs.join(" · "); setError(msg); toastError("Erreur", msg); }
    } catch (e) { if (!cancelled) { const msg = e instanceof Error ? e.message : "Erreur chargement"; setError(msg); toastError("Erreur", msg); } } finally { if (!cancelled) setIsLoading(false); } })();
    return () => { cancelled = true; }; }, [status, session, canAccess, isPlatformAdmin, sessionEnterpriseId, sessionMainEnterpriseId, toastError]);

  const allowedEnterpriseIds = useMemo(() => { if (isPlatformAdmin) return null; const ids = new Set<number>(); if (sessionEnterpriseId) ids.add(sessionEnterpriseId); if (sessionMainEnterpriseId) ids.add(sessionMainEnterpriseId); enterprises.forEach((e) => ids.add(e.id)); return ids; }, [isPlatformAdmin, sessionEnterpriseId, sessionMainEnterpriseId, enterprises]);
  const scopedEntries = useMemo(() => entries.filter((e) => { if (allowedEnterpriseIds && !allowedEnterpriseIds.has(e.EnterpriseId)) return false; if (filters.enterpriseId !== "all" && e.EnterpriseId !== filters.enterpriseId) return false; return true; }), [entries, allowedEnterpriseIds, filters.enterpriseId]);
  const filteredEntries = useMemo(() => { const q = filters.search.trim().toLowerCase(); return scopedEntries.filter((e) => { if (filters.type !== "all" && e.type !== filters.type) return false; if (filters.status !== "all" && e.status !== filters.status) return false; if (!q) return true; return [e.reference, e.clientName, e.note, getSalesTypeLabel(e.type), getSalesStatusLabel(e.status)].some((v) => String(v ?? "").toLowerCase().includes(q)); }).sort((a, b) => (getDate(b.issueDate)?.getTime() ?? 0) - (getDate(a.issueDate)?.getTime() ?? 0)); }, [scopedEntries, filters]);
  const stats = useMemo(() => ({ total: filteredEntries.length, amount: Math.round(filteredEntries.reduce((s, e) => s + e.totalAmount, 0)), quotes: filteredEntries.filter((e) => e.type === "QUOTE").length, orders: filteredEntries.filter((e) => e.type === "ORDER").length }), [filteredEntries]);
  const getEnterpriseName = useCallback((id: number) => enterprises.find((e) => e.id === id)?.name ?? `Entreprise #${id}`, [enterprises]);
  const updateFilter = useCallback((k: string, v: any) => setFilters((p) => ({ ...p, [k]: v })), []);
  const resetFilters = useCallback(() => setFilters({ search: "", type: "all", status: "all", enterpriseId: "all" }), []);

  const saveOrder = useCallback(async (draft: SalesOrderDto, id?: number) => { if (!canAccess) { toastError("Accès restreint", "Action non autorisée."); return null; } try { setIsSaving(true); const response = id ? await providers.API.update<SalesOrderResponseDto>(providers.APIUrl, "sales-orders", null, draft, id) : await providers.API.post<SalesOrderResponseDto>(providers.APIUrl, "sales-orders", null, draft); const saved = normalize(response.data); setEntries((p) => p.some((e) => e.id === saved.id) ? p.map((e) => e.id === saved.id ? saved : e) : [saved, ...p]); toastSuccess(id ? "Document mis à jour" : "Document créé", "Enregistrement effectué."); return saved; } catch (e) { toastError("Enregistrement impossible", e instanceof Error ? e.message : "Erreur."); return null; } finally { setIsSaving(false); } }, [canAccess, toastError, toastSuccess]);
  const deleteOrder = useCallback(async (id: number) => { if (!canAccess) { toastError("Accès restreint", "Action non autorisée."); return false; } try { await providers.API.delete(providers.APIUrl, "sales-orders", id, {}); setEntries((p) => p.filter((e) => e.id !== id)); toastSuccess("Document supprimé", "Supprimé avec succès."); return true; } catch (e) { toastError("Suppression impossible", e instanceof Error ? e.message : "Erreur."); return false; } }, [canAccess, toastError, toastSuccess]);

  return { status, canAccess, isPlatformAdmin, sessionEnterpriseId, isLoading, isSaving, error, enterprises, contacts, filters, updateFilter, resetFilters, filteredEntries, stats, getEnterpriseName, saveOrder, deleteOrder };
}
