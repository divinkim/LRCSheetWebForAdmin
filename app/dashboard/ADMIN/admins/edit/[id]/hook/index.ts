"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { providers, REQUIRED_ADMIN_ROLES } from "@/index";
import { useToast } from "@/components/toast";
import type {
  AdminAccountDto,
  AdminAccountResponseDto,
  AdminAccountsResponseDto,
  Enterprise,
  EnterprisesResponseDto,
  ServiceType,
  ServiceTypesResponseDto,
  UploadFileResponseDto,
} from "@/types/global";
import { ADMIN_ROLE_OPTIONS } from "../../../hook";
import { EMPTY_ADMIN_INPUTS, type AdminFormInputs } from "../../../new/hook";

export function useEditAdmin() {
  const params = useParams();
  const id = Number((params as { id?: string })?.id);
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

  const [enterprises, setEnterprises] = useState<Enterprise[]>([]);
  const [serviceTypes, setServiceTypes] = useState<ServiceType[]>([]);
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
        const [entRes, stRes, adminsRes] = await Promise.allSettled([
          providers.API.getAll<EnterprisesResponseDto>(providers.APIUrl, "enterprises", null),
          providers.API.getAll<ServiceTypesResponseDto>(providers.APIUrl, "service-types", null),
          providers.API.getAll<AdminAccountsResponseDto>(providers.APIUrl, "admins", null),
        ]);
        if (cancelled) return;

        if (entRes.status === "fulfilled") {
          const all = entRes.value.data ?? [];
          const scoped = isPlatformAdmin
            ? all
            : all.filter(
                (e) =>
                  e.id === sessionEnterpriseId ||
                  e.id === sessionMainEnterpriseId ||
                  e.MainEnterpriseId === sessionEnterpriseId ||
                  e.MainEnterpriseId === sessionMainEnterpriseId
              );
          setEnterprises(scoped);
        }

        const scopedEnterprises = entRes.status === "fulfilled" ? (entRes.value.data ?? []) : [];
        const allowedIds = new Set(scopedEnterprises.map((e) => e.id));
        if (!isPlatformAdmin) {
          if (sessionEnterpriseId) allowedIds.add(sessionEnterpriseId);
          if (sessionMainEnterpriseId) allowedIds.add(sessionMainEnterpriseId);
        }
        if (stRes.status === "fulfilled") {
          const raw = stRes.value.data ?? [];
          setServiceTypes(isPlatformAdmin ? raw : raw.filter((st) => allowedIds.has(Number(st.EnterpriseId))));
        }

        if (adminsRes.status === "fulfilled") {
          const target = (adminsRes.value.data ?? []).find((a) => Number(a.id) === id);
          if (!target) {
            setFound(false);
            return;
          }
          setInputs({
            fullname: String(target.fullname ?? target.firstname ?? ""),
            email: String(target.email ?? ""),
            phone: String(target.phone ?? ""),
            password: "",
            photo: String(target.photo ?? ""),
            role: String(target.role ?? target.adminRole ?? "ENTERPRISE_ADMIN"),
            EnterpriseId: target.EnterpriseId != null ? Number(target.EnterpriseId) : null,
            ServiceTypeId: target.ServiceTypeId != null ? Number(target.ServiceTypeId) : null,
            status: typeof target.status === "boolean" ? target.status : String(target.status ?? "1") === "1",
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
  const serviceTypeOptions = useMemo(
    () =>
      serviceTypes
        .filter((st) => inputs.EnterpriseId == null || st.EnterpriseId === Number(inputs.EnterpriseId))
        .map((st) => ({ value: st.id, title: st.name })),
    [serviceTypes, inputs.EnterpriseId]
  );

  const setField = <K extends keyof AdminFormInputs>(key: K, value: AdminFormInputs[K]) => {
    setInputs((prev: AdminFormInputs) => {
      const next = { ...prev, [key]: value };
      if (key === "EnterpriseId") {
        const currentServiceType = serviceTypes.find((st) => st.id === Number(prev.ServiceTypeId));
        next.ServiceTypeId = currentServiceType && currentServiceType.EnterpriseId === Number(value) ? prev.ServiceTypeId : null;
      }
      return next;
    });
  };

  const uploadPhoto = async (file: File) => {
    try {
      const res = await providers.API.post<UploadFileResponseDto>(providers.APIUrl, "media/upload-single", null, { file });
      setField("photo", res.filename ?? "");
      toast.success("Photo téléversée", "La photo a été mise à jour.");
    } catch (e) {
      toast.error("Erreur", e instanceof Error ? e.message : "Impossible de téléverser la photo.");
    }
  };

  const handleSubmit = async () => {
    if (!canAccess) { toast.error("Accès restreint", "Action non autorisée."); return false; }
    const required: Record<string, string | number | null | undefined> = {
      "Nom complet": inputs.fullname,
      "Email": inputs.email,
      "Rôle": inputs.role,
      "Entreprise": inputs.EnterpriseId,
    };
    for (const [label, value] of Object.entries(required)) {
      if (!String(value ?? "").trim()) { toast.info("Champ obligatoire", `Le champ "${label}" est requis.`); return false; }
    }
    if (inputs.password.trim() && inputs.password.trim().length < 6) {
      toast.info("Mot de passe invalide", "Le mot de passe doit contenir au moins 6 caractères.");
      return false;
    }

    const payload: AdminAccountDto = {
      fullname: inputs.fullname.trim(),
      email: inputs.email.trim(),
      phone: inputs.phone.trim(),
      photo: inputs.photo || null,
      role: inputs.role,
      EnterpriseId: Number(inputs.EnterpriseId),
      ServiceTypeId: inputs.ServiceTypeId ? Number(inputs.ServiceTypeId) : null,
      status: inputs.status,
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

  return {
    id,
    status,
    canAccess,
    isPlatformAdmin,
    enterpriseOptions,
    serviceTypeOptions,
    roleOptions,
    inputs,
    setField,
    uploadPhoto,
    isLoading,
    loading,
    handleSubmit,
    found,
    currentAdminId,
  };
}
