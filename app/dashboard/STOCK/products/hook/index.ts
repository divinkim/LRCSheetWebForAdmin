"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { providers, REQUIRED_ADMIN_ROLES } from "@/index";
import { useToast } from "@/components/toast";
import type { Enterprise, EnterprisesResponseDto, StockProduct, StockProductDto, StockProductResponseDto, StockProductsResponseDto, StockProductStatus } from "@/types/global";

export const PRODUCT_STATUSES: { value: StockProductStatus; label: string }[] = [
  { value: "ACTIVE", label: "Actif" },
  { value: "INACTIVE", label: "Inactif" },
];
export const getProductStatusLabel = (v: string) => PRODUCT_STATUSES.find((s) => s.value === v)?.label ?? "Actif";

export type NormalizedStockProduct = { id: number; name: string; sku: string; category: string; unit: string; purchasePrice: number; salePrice: number; stockQuantity: number; minStockLevel: number; status: StockProductStatus; description: string; EnterpriseId: number; Enterprise?: Enterprise; createdAt: string; updatedAt: string; [key: string]: any; };
const normalize = (p: Partial<StockProduct>): NormalizedStockProduct => ({ id: Number(p.id), name: String(p.name ?? ""), sku: String(p.sku ?? ""), category: String(p.category ?? ""), unit: String(p.unit ?? ""), purchasePrice: Number(p.purchasePrice ?? 0), salePrice: Number(p.salePrice ?? 0), stockQuantity: Number(p.stockQuantity ?? 0), minStockLevel: Number(p.minStockLevel ?? 0), status: (p.status ?? "ACTIVE") as StockProductStatus, description: String(p.description ?? ""), EnterpriseId: Number(p.EnterpriseId ?? 0), Enterprise: p.Enterprise, createdAt: String(p.createdAt ?? ""), updatedAt: String(p.updatedAt ?? "") });

export function useStockProducts() {
  const { data: session, status } = useSession();
  const { success: toastSuccess, error: toastError } = useToast();
  const sessionUser = session?.user as { adminRole?: string; EnterpriseId?: number; MainEnterpriseId?: number } | undefined;
  const adminRole = String(sessionUser?.adminRole ?? ""); const sessionEnterpriseId = Number(sessionUser?.EnterpriseId ?? 0); const sessionMainEnterpriseId = Number(sessionUser?.MainEnterpriseId ?? sessionEnterpriseId);
  const canAccess = REQUIRED_ADMIN_ROLES.includes(adminRole); const isPlatformAdmin = adminRole === REQUIRED_ADMIN_ROLES[0];
  const [entries, setEntries] = useState<NormalizedStockProduct[]>([]); const [enterprises, setEnterprises] = useState<Enterprise[]>([]);
  const [filters, setFilters] = useState({ search: "", status: "all", enterpriseId: "all" as number | "all" });
  const [isLoading, setIsLoading] = useState(true); const [isSaving, setIsSaving] = useState(false); const [error, setError] = useState("");

  useEffect(() => { if (status === "loading") return; if (status !== "authenticated" || !session?.user || !canAccess) { setIsLoading(false); return; } let cancelled = false;
    (async () => { try { setIsLoading(true); setError(""); const [entRes, res] = await Promise.allSettled([providers.API.getAll<EnterprisesResponseDto>(providers.APIUrl, "enterprises", null), providers.API.getAll<StockProductsResponseDto>(providers.APIUrl, "stock-products", null)]); if (cancelled) return; const errs: string[] = []; let scopedEnterprises: Enterprise[] = [];
      if (entRes.status === "fulfilled") { const all = entRes.value.data ?? []; scopedEnterprises = isPlatformAdmin ? all : all.filter((e) => e.id === sessionEnterpriseId || e.id === sessionMainEnterpriseId || e.MainEnterpriseId === sessionEnterpriseId || e.MainEnterpriseId === sessionMainEnterpriseId); setEnterprises(scopedEnterprises); } else errs.push("Erreur entreprises");
      if (res.status === "fulfilled") { const ids = new Set(scopedEnterprises.map((e) => e.id)); if (!isPlatformAdmin) { if (sessionEnterpriseId) ids.add(sessionEnterpriseId); if (sessionMainEnterpriseId) ids.add(sessionMainEnterpriseId); } const raw = res.value.data ?? []; setEntries((isPlatformAdmin ? raw : raw.filter((p) => ids.has(Number(p.EnterpriseId)))).map(normalize)); } else { setEntries([]); errs.push("Erreur produits"); }
      if (errs.length) { const msg = errs.join(" · "); setError(msg); toastError("Erreur", msg); }
    } catch (e) { if (!cancelled) { const msg = e instanceof Error ? e.message : "Erreur chargement"; setError(msg); toastError("Erreur", msg); } } finally { if (!cancelled) setIsLoading(false); } })();
    return () => { cancelled = true; }; }, [status, session, canAccess, isPlatformAdmin, sessionEnterpriseId, sessionMainEnterpriseId, toastError]);

  const allowedEnterpriseIds = useMemo(() => { if (isPlatformAdmin) return null; const ids = new Set<number>(); if (sessionEnterpriseId) ids.add(sessionEnterpriseId); if (sessionMainEnterpriseId) ids.add(sessionMainEnterpriseId); enterprises.forEach((e) => ids.add(e.id)); return ids; }, [isPlatformAdmin, sessionEnterpriseId, sessionMainEnterpriseId, enterprises]);
  const scopedEntries = useMemo(() => entries.filter((e) => { if (allowedEnterpriseIds && !allowedEnterpriseIds.has(e.EnterpriseId)) return false; if (filters.enterpriseId !== "all" && e.EnterpriseId !== filters.enterpriseId) return false; return true; }), [entries, allowedEnterpriseIds, filters.enterpriseId]);
  const filteredEntries = useMemo(() => { const q = filters.search.trim().toLowerCase(); return scopedEntries.filter((e) => { if (filters.status !== "all" && e.status !== filters.status) return false; if (!q) return true; return [e.name, e.sku, e.category, e.unit, e.description].some((v) => String(v ?? "").toLowerCase().includes(q)); }).sort((a, b) => a.name.localeCompare(b.name)); }, [scopedEntries, filters]);
  const stats = useMemo(() => ({ total: filteredEntries.length, active: filteredEntries.filter((e) => e.status === "ACTIVE").length, low: filteredEntries.filter((e) => e.minStockLevel > 0 && e.stockQuantity <= e.minStockLevel).length, value: Math.round(filteredEntries.reduce((s, e) => s + (e.stockQuantity * e.purchasePrice), 0)) }), [filteredEntries]);
  const getEnterpriseName = useCallback((id: number) => enterprises.find((e) => e.id === id)?.name ?? `Entreprise #${id}`, [enterprises]);
  const updateFilter = useCallback((k: string, v: any) => setFilters((p) => ({ ...p, [k]: v })), []);
  const resetFilters = useCallback(() => setFilters({ search: "", status: "all", enterpriseId: "all" }), []);

  const saveProduct = useCallback(async (draft: StockProductDto, id?: number) => { if (!canAccess) { toastError("Accès restreint", "Action non autorisée."); return null; } try { setIsSaving(true); const response = id ? await providers.API.update<StockProductResponseDto>(providers.APIUrl, "stock-products", null, draft, id) : await providers.API.post<StockProductResponseDto>(providers.APIUrl, "stock-products", null, draft); const saved = normalize(response.data); setEntries((p) => p.some((e) => e.id === saved.id) ? p.map((e) => e.id === saved.id ? saved : e) : [saved, ...p]); toastSuccess(id ? "Produit mis à jour" : "Produit créé", "Enregistrement effectué."); return saved; } catch (e) { toastError("Enregistrement impossible", e instanceof Error ? e.message : "Erreur."); return null; } finally { setIsSaving(false); } }, [canAccess, toastError, toastSuccess]);
  const deleteProduct = useCallback(async (id: number) => { if (!canAccess) { toastError("Accès restreint", "Action non autorisée."); return false; } try { await providers.API.delete(providers.APIUrl, "stock-products", id, {}); setEntries((p) => p.filter((e) => e.id !== id)); toastSuccess("Produit supprimé", "Supprimé avec succès."); return true; } catch (e) { toastError("Suppression impossible", e instanceof Error ? e.message : "Erreur."); return false; } }, [canAccess, toastError, toastSuccess]);

  return { status, canAccess, isPlatformAdmin, sessionEnterpriseId, isLoading, isSaving, error, enterprises, filters, updateFilter, resetFilters, filteredEntries, stats, getEnterpriseName, saveProduct, deleteProduct };
}
