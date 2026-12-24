"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import Swal from "sweetalert2";
import { providers, REQUIRED_ADMIN_ROLES } from "@/index";
import { useToast } from "@/components/toast";
import type {
  AdminAccount,
  AdminAccountsResponseDto,
  Enterprise,
  EnterprisesResponseDto,
  ServiceType,
  ServiceTypesResponseDto,
} from "@/types/global";

export const ADMIN_ROLE_OPTIONS = [
  { value: "SUPER_ADMIN_PLATFORM", label: "Super administrateur LRCSheet" },
  { value: "SUPER_ADMIN_ENTERPRISE", label: "Super administrateur d'entreprise" },
  { value: "ENTERPRISE_ADMIN", label: "Administrateur d'entreprise" },
  // { value: "Reception_Admin", label: "Admin Réception" },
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
  const fullname = String(a.fullname ?? "").trim();
  const rawStatus = a.status;
  const status =
    typeof rawStatus === "boolean"
      ? rawStatus
      : String(rawStatus ?? "1") === "1" || String(rawStatus).toLowerCase() === "active";
  return {
    ...a,
    id: Number(a.id),
    fullname,
    email: String(a.email ?? ""),
    phone: String(a.phone ?? ""),
    photo: a.photo ?? null,
    role: String(a.role ?? a.adminRole ?? "ENTERPRISE_ADMIN"),
    EnterpriseId: Number(a.EnterpriseId ?? 0),
    ServiceTypeId: a.ServiceTypeId != null ? Number(a.ServiceTypeId) : null,
    status,
    __displayName: fullname || a.email || `Admin #${a.id}`,
    __status: status,
  };
};

export type AdminFilters = {
  search: string;
  role: string;
  enterpriseId: number | "all";
  serviceTypeId: number | "all";
};

const DEFAULT_FILTERS: AdminFilters = {
  search: "",
  role: "all",
  enterpriseId: "all",
  serviceTypeId: "all",
};

export function useAdminsList() {
  const { data: session, status } = useSession();
  const toast = useToast();

  const sessionUser = session?.user as
    | { adminRole?: string; role?: string; EnterpriseId?: number; MainEnterpriseId?: number; id?: string }
    | undefined;
  const adminRole = String(sessionUser?.role ?? sessionUser?.adminRole ?? "");
  const sessionEnterpriseId = Number(sessionUser?.EnterpriseId ?? 0);
  const sessionMainEnterpriseId = Number(sessionUser?.MainEnterpriseId ?? sessionEnterpriseId);
  const currentAdminId = Number(sessionUser?.id ?? 0);

  const canAccess = REQUIRED_ADMIN_ROLES.includes(adminRole);
  const isPlatformAdmin = adminRole === "SUPER_ADMIN_PLATFORM";

  const [rows, setRows] = useState<AdminRow[]>([]);
  const [enterprises, setEnterprises] = useState<Enterprise[]>([]);
  const [serviceTypes, setServiceTypes] = useState<ServiceType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState<AdminFilters>(DEFAULT_FILTERS);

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
        const [adminsRes, entRes, stRes] = await Promise.allSettled([
          providers.API.getAll<AdminAccountsResponseDto>(providers.APIUrl, "admins", null),
          providers.API.getAll<EnterprisesResponseDto>(providers.APIUrl, "enterprises", null),
          providers.API.getAll<ServiceTypesResponseDto>(providers.APIUrl, "service-types", null),
        ]);
        if (cancelled) return;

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
        }

        if (stRes.status === "fulfilled") {
          const allowedIds = new Set(scopedEnterprises.map((e) => e.id));
          if (!isPlatformAdmin) {
            if (sessionEnterpriseId) allowedIds.add(sessionEnterpriseId);
            if (sessionMainEnterpriseId) allowedIds.add(sessionMainEnterpriseId);
          }
          setServiceTypes(
            isPlatformAdmin
              ? stRes.value.data ?? []
              : (stRes.value.data ?? []).filter((st) => allowedIds.has(Number(st.EnterpriseId)))
          );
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
            : raw.filter(
              (a) => allowedIds.has(Number(a.EnterpriseId)) || Number(a.id) === currentAdminId
            );
          setRows(scoped.map(normalize));
        } else {
          setRows([]);
          const msg =
            adminsRes.reason instanceof Error
              ? adminsRes.reason.message
              : "Erreur lors du chargement des administrateurs";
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

  const updateFilter = useCallback(
    (key: keyof AdminFilters, value: string | number) => {
      setFilters((p) => ({ ...p, [key]: value }));
    },
    []
  );
  const resetFilters = useCallback(() => setFilters(DEFAULT_FILTERS), []);

  const scopedRows = useMemo(() => {
    return rows.filter((r) => {
      if (filters.enterpriseId !== "all" && r.EnterpriseId !== Number(filters.enterpriseId)) return false;
      if (filters.serviceTypeId !== "all" && r.ServiceTypeId !== Number(filters.serviceTypeId)) return false;
      if (filters.role !== "all" && String(r.role) !== filters.role) return false;
      return true;
    });
  }, [rows, filters.enterpriseId, filters.serviceTypeId, filters.role]);

  const getEnterpriseName = useCallback(
    (id?: number | null) => {
      if (!id) return "—";
      return enterprises.find((e) => e.id === Number(id))?.name ?? `Entreprise #${id}`;
    },
    [enterprises]
  );

  const getServiceTypeName = useCallback(
    (id?: number | null) => {
      if (!id) return "—";
      return serviceTypes.find((st) => st.id === Number(id))?.name ?? `Service #${id}`;
    },
    [serviceTypes]
  );

  const filteredRows = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    if (!q) return scopedRows;
    return scopedRows.filter((r) =>
      [
        r.__displayName,
        r.email,
        r.phone,
        getAdminRoleLabel(r.role),
        getServiceTypeName(r.ServiceTypeId),
        r.ServiceType?.name,
        r.Enterprise?.name,
      ].some((v) => String(v ?? "").toLowerCase().includes(q))
    );
  }, [scopedRows, filters.search, getServiceTypeName]);

  const stats = useMemo(() => {
    const total = scopedRows.length;
    const active = scopedRows.filter((r) => r.__status).length;
    const superAdmins = scopedRows.filter((r) => String(r.role).includes("SUPER_ADMIN")).length;
    return { total, active, inactive: total - active, superAdmins };
  }, [scopedRows]);

  const deleteAdmin = useCallback(
    async (id: number) => {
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
    },
    [canAccess, currentAdminId, toast]
  );

  return {
    status,
    canAccess,
    isPlatformAdmin,
    sessionEnterpriseId,
    isLoading,
    error,
    enterprises,
    serviceTypes,
    filters,
    updateFilter,
    resetFilters,
    filteredRows,
    stats,
    getEnterpriseName,
    getServiceTypeName,
    deleteAdmin,
    currentAdminId,
  };
}
