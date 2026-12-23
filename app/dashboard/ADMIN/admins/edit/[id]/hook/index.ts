"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { providers, REQUIRED_ADMIN_ROLES } from "@/index";
import { useToast } from "@/components/toast";
import type { AdminAccountDto, AdminAccountResponseDto, AdminAccountsResponseDto, Enterprise, EnterprisesResponseDto } from "@/types/global";
import { ADMIN_ROLE_OPTIONS } from "../../../hook";
import { EMPTY_ADMIN_INPUTS, type AdminFormInputs } from "../../../new/hook";

export function useEditAdmin() {
  const params = useParams();
  const id = Number((params as any)?.id);
  const { data: session, status } = useSession();
  const toast = useToast();

  const sessionUser = session?.user as { adminRole?: string; EnterpriseId?: number; MainEnterpriseId?: number; id?: string } | undefined;
  const adminRole = String(sessionUser?.adminRole ?? "");
  const sessionEnterpriseId = Number(sessionUser?.EnterpriseId ?? 0);
  const sessionMainEnterpriseId = Number(sessionUser?.MainEnterpriseId ?? sessionEnterpriseId);
  const currentAdminId = Number(sessionUser?.id ?? 0);

  const canAccess = REQUIRED_ADMIN_ROLES.includes(adminRole);
  const isPlatformAdmin = adminRole === "SUPER_ADMIN_PLATFORM";

  const [enterprises, setEnterprises] = useState<Enterprise[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [inputs, setInputs] = useState<AdminFormInputs>({ ...EMPTY_ADMIN_INPUTS });
  const [found, setFound] = useState(true);

  useEffect(() => {
    if (status === "loading") return;
    if (status !== "authenticated" || !session?.user || !canAccess) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const [entRes, adminsRes] = await Promise.allSettled([
          providers.API.getAll<EnterprisesResponseDto>(providers.APIUrl, "enterprises", null),
          providers.API.getAll<AdminAccountsResponseDto>(providers.APIUrl, "admins", null),
        ]);
        if (cancelled) return;

        if (entRes.status === "fulfilled") {
          const all = entRes.value.data ?? [];
          const scoped = isPlatformAdmin
            ? all
            : all.filter((e) => e.id === sessionEnterpriseId || e.id === sessionMainEnterpriseId || e.MainEnterpriseId === sessionEnterpriseId || e.MainEnterpriseId === sessionMainEnterpriseId);
          setEnterprises(scoped);
        }

        if (adminsRes.status === "fulfilled") {
          const target = (adminsRes.value.data ?? []).find((a) => Number(a.id) === id);
          if (!target) {
            setFound(false);
            return;
          }
          setInputs({
            firstname: String(target.firstname ?? ""),
            lastname: String(target.lastname ?? ""),
            email: String(target.email ?? ""),
            phone: String(target.phone ?? ""),
            password: "",
            adminRole: String(target.adminRole ?? target.role ?? "ENTERPRISE_ADMIN"),
            adminService: String(target.adminService ?? ""),
            EnterpriseId: target.EnterpriseId != null ? Number(target.EnterpriseId) : null,
            MainEnterpriseId: target.MainEnterpriseId != null ? Number(target.MainEnterpriseId) : null,
          });
        } else {
          toast.error("Erreur", "Impossible de charger le compte administrateur.");
        }
      } catch (e) {
        toast.error("Erreur", e instanceof Error ? e.message : "Chargement impossible.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [status, session, canAccess, isPlatformAdmin, sessionEnterpriseId, sessionMainEnterpriseId, id, toast]);

  const roleOptions = useMemo(() => {
    const allowed = isPlatformAdmin
      ? ADMIN_ROLE_OPTIONS
      : ADMIN_ROLE_OPTIONS.filter((r) => r.value !== "SUPER_ADMIN_PLATFORM");
    return allowed.map((r) => ({ value: r.value, title: r.label }));
  }, [isPlatformAdmin]);

  const enterpriseOptions = useMemo(() => enterprises.map((e) => ({ value: e.id, title: e.name })), [enterprises]);

  const setField = (key: keyof AdminFormInputs, value: any) => {
    setInputs((prev: AdminFormInputs) => {
      const next = { ...prev, [key]: value };
      if (key === "EnterpriseId") {
        const selected = enterprises.find((e) => e.id === Number(value));
        next.MainEnterpriseId = selected?.MainEnterpriseId ?? Number(value) ?? prev.MainEnterpriseId;
      }
      return next;
    });
  };

  const handleSubmit = async () => {
    if (!canAccess) { toast.error("Accès restreint", "Action non autorisée."); return false; }
    const required: Record<string, any> = { "Prénom": inputs.firstname, "Nom": inputs.lastname, "Email": inputs.email, "Rôle": inputs.adminRole, "Entreprise": inputs.EnterpriseId };
    for (const [label, value] of Object.entries(required)) {
      if (!String(value ?? "").trim()) { toast.info("Champ obligatoire", `Le champ "${label}" est requis.`); return false; }
    }
    if (inputs.password.trim() && inputs.password.trim().length < 6) {
      toast.info("Mot de passe invalide", "Le mot de passe doit contenir au moins 6 caractères.");
      return false;
    }

    const payload: AdminAccountDto = {
      firstname: inputs.firstname.trim(),
      lastname: inputs.lastname.trim(),
      email: inputs.email.trim(),
      phone: inputs.phone.trim(),
      adminRole: inputs.adminRole,
      adminService: inputs.adminService.trim(),
      EnterpriseId: inputs.EnterpriseId ? Number(inputs.EnterpriseId) : null,
      MainEnterpriseId: inputs.MainEnterpriseId ? Number(inputs.MainEnterpriseId) : (inputs.EnterpriseId ? Number(inputs.EnterpriseId) : null),
    };
    if (inputs.password.trim()) payload.password = inputs.password;

    try {
      setIsLoading(true);
      await providers.API.update<AdminAccountResponseDto>(providers.APIUrl, "admins", null, payload, id);
      toast.success("Succès", "Compte administrateur mis à jour.");
      window.location.href = "/dashboard/ADMIN/admins";
      return true;
    } catch (e) {
      toast.error("Erreur", e instanceof Error ? e.message : "Mise à jour impossible.");
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  return { id, status, canAccess, isPlatformAdmin, enterpriseOptions, roleOptions, inputs, setField, isLoading, loading, handleSubmit, found, currentAdminId };
}
