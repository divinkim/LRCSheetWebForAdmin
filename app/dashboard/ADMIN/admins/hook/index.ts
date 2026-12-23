"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import Swal from "sweetalert2";
import { providers, REQUIRED_ADMIN_ROLES } from "@/index";
import { useToast } from "@/components/toast";
import type { AdminAccount, AdminAccountsResponseDto, Enterprise, EnterprisesResponseDto } from "@/types/global";

export const ADMIN_ROLE_OPTIONS = [
  { value: "SUPER_ADMIN_PLATFORM", label: "Super Admin Plateforme" },
  { value: "SUPER_ADMIN_ENTERPRISE", label: "Super Admin Entreprise" },
  { value: "ENTERPRISE_ADMIN", label: "Admin Entreprise" },
  { value: "Reception_Admin", label: "Admin Réception" },
] as const;

export const getAdminRoleLabel = (value?: string) => {
  const v = String(value || "");
  const found = ADMIN_ROLE_OPTIONS.find((r) => r.value === v);
  if (found) return found.label;
  if (v === "ENTERPRISE_AMIN") return "Admin Entreprise";
  return v || "—";
};

export type AdminRow = AdminAccount & { __displayName: string; __status: boolean };

const normalize = (a: AdminAccount): AdminRow => {
  const firstname = String(a.firstname ?? "");
  const lastname = String(a.lastname ?? "");
  const rawStatus = a.status;
  const status = typeof rawStatus === "boolean" ? rawStatus : String(rawStatus ?? "1") === "1" || String(rawStatus).toLowerCase() === "active";
  return {
    ...a,
    id: Number(a.id),
    firstname,
    lastname,
    email: String(a.email ?? ""),
    phone: String(a.phone ?? ""),
    adminRole: String(a.adminRole ?? a.role ?? ""),
    adminService: String(a.adminService ?? ""),
    EnterpriseId: a.EnterpriseId != null ? Number(a.EnterpriseId) : null,
    MainEnterpriseId: a.MainEnterpriseId != null ? Number(a.MainEnterpriseId) : null,
    __displayName: `${firstname} ${lastname}`.trim() || a.email || `Admin #${a.id}`,
    __status: status,
  };
};

export function useAdminsList() {
  const { data: session, status } = useSession();
  const toast = useToast();

  const sessionUser = session?.user as { adminRole?: string; EnterpriseId?: number; MainEnterpriseId?: number; id?: string } | undefined;
  const adminRole = String(sessionUser?.adminRole ?? "");
  const sessionEnterpriseId = Number(sessionUser?.EnterpriseId ?? 0);
  const sessionMainEnterpriseId = Number(sessionUser?.MainEnterpriseId ?? sessionEnterpriseId);
  const currentAdminId = Number(sessionUser?.id ?? 0);

  const canAccess = REQUIRED_ADMIN_ROLES.includes(adminRole);
  const isPlatformAdmin = adminRole === "SUPER_ADMIN_PLATFORM";

  const [rows, setRows] = useState<AdminRow[]>([]);
  const [enterprises, setEnterprises] = useState<Enterprise[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState({ search: "", role: "all", enterpriseId: "all" as number | "all" });

  useEffect(() => {
    if (status === "loading") return;
    if (status !== "authenticated" || !session?.user || !canAccess) {
      setIsLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        setIsLoading(true);
        setError("");
        const [adminsRes, entRes] = await Promise.allSettled([
          providers.API.getAll<AdminAccountsResponseDto>(providers.APIUrl, "admins", null),
          providers.API.getAll<EnterprisesResponseDto>(providers.APIUrl, "enterprises", null),
        ]);
        if (cancelled) return;

        let scopedEnterprises: Enterprise[] = [];
        if (entRes.status === "fulfilled") {
          const all = entRes.value.data ?? [];
          scopedEnterprises = isPlatformAdmin
            ? all
            : all.filter((e) => e.id === sessionEnterpriseId || e.id === sessionMainEnterpriseId || e.MainEnterpriseId === sessionEnterpriseId || e.MainEnterpriseId === sessionMainEnterpriseId);
          setEnterprises(scopedEnterprises);
        }

        if (adminsRes.status === "fulfilled") {
          const allowedIds = new Set(scopedEnterprises.map((e) => e.id));
          if (!isPlatformAdmin) {
            if (sessionEnterpriseId) allowedIds.add(sessionEnterpriseId);
            if (sessionMainEnterpriseId) allowedIds.add(sessionMainEnterpriseId);
          }
          const raw = adminsRes.value.data ?? [];
          const scoped = isPlatformAdmin
            ? raw
            : raw.filter((a) => {
                const eid = Number(a.EnterpriseId ?? a.MainEnterpriseId ?? 0);
                return allowedIds.has(eid) || Number(a.id) === currentAdminId;
              });
          setRows(scoped.map(normalize));
        } else {
          setRows([]);
          const msg = adminsRes.reason instanceof Error ? adminsRes.reason.message : "Erreur lors du chargement des administrateurs";
          setError(msg);
          toast.error("Erreur", msg);
        }
      } catch (e) {
        if (!cancelled) {
          const msg = e instanceof Error ? e.message : "Erreur de chargement";
          setError(msg);
          toast.error("Erreur", msg);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [status, session, canAccess, isPlatformAdmin, sessionEnterpriseId, sessionMainEnterpriseId, currentAdminId, toast]);

  const updateFilter = useCallback((key: "search" | "role" | "enterpriseId", value: string | number) => {
    setFilters((p) => ({ ...p, [key]: value }));
  }, []);
  const resetFilters = useCallback(() => setFilters({ search: "", role: "all", enterpriseId: "all" }), []);

  const scopedRows = useMemo(() => {
    return rows.filter((r) => {
      if (filters.enterpriseId !== "all" && Number(r.EnterpriseId) !== Number(filters.enterpriseId)) return false;
      if (filters.role !== "all" && String(r.adminRole) !== filters.role) return false;
      return true;
    });
  }, [rows, filters.enterpriseId, filters.role]);

  const filteredRows = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    if (!q) return scopedRows;
    return scopedRows.filter((r) =>
      [r.__displayName, r.email, r.phone, r.adminService, getAdminRoleLabel(r.adminRole), r.Enterprise?.name]
        .some((v) => String(v ?? "").toLowerCase().includes(q))
    );
  }, [scopedRows, filters.search]);

  const stats = useMemo(() => {
    const total = scopedRows.length;
    const active = scopedRows.filter((r) => r.__status).length;
    const superAdmins = scopedRows.filter((r) => String(r.adminRole).includes("SUPER_ADMIN")).length;
    return { total, active, inactive: total - active, superAdmins };
  }, [scopedRows]);

  const getEnterpriseName = useCallback((id?: number | null) => {
    if (!id) return "—";
    return enterprises.find((e) => e.id === Number(id))?.name ?? `Entreprise #${id}`;
  }, [enterprises]);

  const deleteAdmin = useCallback(async (id: number) => {
    if (!canAccess) {
      Swal.fire({ icon: "warning", title: "Accès restreint", text: "Action non autorisée." });
      return false;
    }
    if (id === currentAdminId) {
      toast.error("Action impossible", "Vous ne pouvez pas supprimer votre propre compte.");
      return false;
    }
    const ok = await Swal.fire({
      icon: "warning",
      title: "Confirmer la suppression",
      text: "Supprimer ce compte administrateur ?",
      showCancelButton: true,
      cancelButtonText: "Annuler",
      confirmButtonText: "Oui, supprimer",
      confirmButtonColor: "#ef4444",
    });
    if (!ok.isConfirmed) return false;
    try {
      await providers.API.delete(providers.APIUrl, "admins", id, {});
      setRows((prev) => prev.filter((r) => r.id !== id));
      toast.success("Succès", "Compte administrateur supprimé.");
      return true;
    } catch (e) {
      toast.error("Erreur", e instanceof Error ? e.message : "Suppression impossible.");
      return false;
    }
  }, [canAccess, currentAdminId, toast]);

  return {
    status,
    canAccess,
    isPlatformAdmin,
    sessionEnterpriseId,
    isLoading,
    error,
    enterprises,
    filters,
    updateFilter,
    resetFilters,
    filteredRows,
    stats,
    getEnterpriseName,
    deleteAdmin,
    currentAdminId,
  };
}
