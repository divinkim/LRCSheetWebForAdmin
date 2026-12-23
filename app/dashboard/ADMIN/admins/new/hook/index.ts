"use client";

import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { providers, REQUIRED_ADMIN_ROLES } from "@/index";
import { useToast } from "@/components/toast";
import type { AdminAccountDto, AdminAccountResponseDto, Enterprise, EnterprisesResponseDto } from "@/types/global";
import { ADMIN_ROLE_OPTIONS } from "../../hook";

export type AdminFormInputs = {
  firstname: string;
  lastname: string;
  email: string;
  phone: string;
  password: string;
  adminRole: string;
  adminService: string;
  EnterpriseId: number | null;
  MainEnterpriseId: number | null;
};

export const EMPTY_ADMIN_INPUTS: AdminFormInputs = {
  firstname: "",
  lastname: "",
  email: "",
  phone: "",
  password: "",
  adminRole: "ENTERPRISE_ADMIN",
  adminService: "",
  EnterpriseId: null,
  MainEnterpriseId: null,
};

export function useAddAdmin() {
  const { data: session, status } = useSession();
  const toast = useToast();

  const sessionUser = session?.user as { adminRole?: string; EnterpriseId?: number; MainEnterpriseId?: number } | undefined;
  const adminRole = String(sessionUser?.adminRole ?? "");
  const sessionEnterpriseId = Number(sessionUser?.EnterpriseId ?? 0);
  const sessionMainEnterpriseId = Number(sessionUser?.MainEnterpriseId ?? sessionEnterpriseId);

  const canAccess = REQUIRED_ADMIN_ROLES.includes(adminRole);
  const isPlatformAdmin = adminRole === "SUPER_ADMIN_PLATFORM";

  const [enterprises, setEnterprises] = useState<Enterprise[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingEnterprises, setLoadingEnterprises] = useState(true);
  const [inputs, setInputs] = useState<AdminFormInputs>({ ...EMPTY_ADMIN_INPUTS });

  useEffect(() => {
    if (status === "loading") return;
    if (status !== "authenticated" || !session?.user || !canAccess) {
      setLoadingEnterprises(false);
      return;
    }
    (async () => {
      try {
        setLoadingEnterprises(true);
        const res = await providers.API.getAll<EnterprisesResponseDto>(providers.APIUrl, "enterprises", null);
        const all = res.data ?? [];
        const scoped = isPlatformAdmin
          ? all
          : all.filter((e) => e.id === sessionEnterpriseId || e.id === sessionMainEnterpriseId || e.MainEnterpriseId === sessionEnterpriseId || e.MainEnterpriseId === sessionMainEnterpriseId);
        setEnterprises(scoped);

        const defaultEnterpriseId = !isPlatformAdmin ? (sessionEnterpriseId || scoped[0]?.id || null) : (scoped[0]?.id ?? null);
        setInputs((prev) => ({
          ...prev,
          EnterpriseId: prev.EnterpriseId ?? defaultEnterpriseId,
          MainEnterpriseId: prev.MainEnterpriseId ?? (scoped.find((e) => e.id === defaultEnterpriseId)?.MainEnterpriseId ?? sessionMainEnterpriseId ?? defaultEnterpriseId),
          adminRole: isPlatformAdmin ? prev.adminRole : prev.adminRole === "SUPER_ADMIN_PLATFORM" ? "ENTERPRISE_ADMIN" : prev.adminRole,
        }));
      } catch (e) {
        toast.error("Erreur", e instanceof Error ? e.message : "Impossible de charger les entreprises.");
      } finally {
        setLoadingEnterprises(false);
      }
    })();
  }, [status, session, canAccess, isPlatformAdmin, sessionEnterpriseId, sessionMainEnterpriseId, toast]);

  const roleOptions = useMemo(() => {
    const allowed = isPlatformAdmin
      ? ADMIN_ROLE_OPTIONS
      : ADMIN_ROLE_OPTIONS.filter((r) => r.value !== "SUPER_ADMIN_PLATFORM");
    return allowed.map((r) => ({ value: r.value, title: r.label }));
  }, [isPlatformAdmin]);

  const enterpriseOptions = useMemo(() => enterprises.map((e) => ({ value: e.id, title: e.name })), [enterprises]);

  const setField = (key: keyof AdminFormInputs, value: any) => {
    setInputs((prev) => {
      const next = { ...prev, [key]: value };
      if (key === "EnterpriseId") {
        const selected = enterprises.find((e) => e.id === Number(value));
        next.MainEnterpriseId = selected?.MainEnterpriseId ?? Number(value) ?? prev.MainEnterpriseId;
      }
      return next;
    });
  };

  const handleSubmit = async () => {
    if (!canAccess) {
      toast.error("Accès restreint", "Action non autorisée.");
      return false;
    }
    const required: Record<string, any> = {
      "Prénom": inputs.firstname,
      "Nom": inputs.lastname,
      "Email": inputs.email,
      "Mot de passe": inputs.password,
      "Rôle": inputs.adminRole,
      "Entreprise": inputs.EnterpriseId,
    };
    for (const [label, value] of Object.entries(required)) {
      if (!String(value ?? "").trim()) {
        toast.info("Champ obligatoire", `Le champ "${label}" est requis.`);
        return false;
      }
    }
    if (inputs.password.trim().length < 6) {
      toast.info("Mot de passe invalide", "Le mot de passe doit contenir au moins 6 caractères.");
      return false;
    }

    const payload: AdminAccountDto = {
      firstname: inputs.firstname.trim(),
      lastname: inputs.lastname.trim(),
      email: inputs.email.trim(),
      phone: inputs.phone.trim(),
      password: inputs.password,
      adminRole: inputs.adminRole,
      adminService: inputs.adminService.trim(),
      EnterpriseId: inputs.EnterpriseId ? Number(inputs.EnterpriseId) : null,
      MainEnterpriseId: inputs.MainEnterpriseId ? Number(inputs.MainEnterpriseId) : (inputs.EnterpriseId ? Number(inputs.EnterpriseId) : null),
      status: true,
    };

    try {
      setIsLoading(true);
      await providers.API.post<AdminAccountResponseDto>(providers.APIUrl, "admins", null, payload);
      toast.success("Succès", "Compte administrateur créé avec succès.");
      window.location.href = "/dashboard/ADMIN/admins";
      return true;
    } catch (e) {
      toast.error("Erreur", e instanceof Error ? e.message : "Création impossible.");
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  return { status, canAccess, isPlatformAdmin, enterprises, enterpriseOptions, roleOptions, inputs, setField, isLoading, loadingEnterprises, handleSubmit };
}
