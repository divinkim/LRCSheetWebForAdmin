"use client";

import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { providers, REQUIRED_ADMIN_ROLES } from "@/index";
import { useToast } from "@/components/toast";
import type {
  AdminAccountDto,
  AdminAccountResponseDto,
  Enterprise,
  EnterprisesResponseDto,
  ServiceType,
  ServiceTypesResponseDto,
  UploadFileResponseDto,
} from "@/types/global";
import { ADMIN_ROLE_OPTIONS } from "../../hook";

export type AdminFormInputs = {
  fullname: string;
  email: string;
  phone: string;
  password: string;
  photo: string;
  role: string;
  EnterpriseId: number | null;
  ServiceTypeId: number | null;
  status: boolean;
};

export const EMPTY_ADMIN_INPUTS: AdminFormInputs = {
  fullname: "",
  email: "",
  phone: "",
  password: "",
  photo: "",
  role: "ENTERPRISE_ADMIN",
  EnterpriseId: null,
  ServiceTypeId: null,
  status: true,
};

export function useAddAdmin() {
  const { data: session, status } = useSession();
  const toast = useToast();

  const sessionUser = session?.user as
    | { adminRole?: string; role?: string; EnterpriseId?: number; MainEnterpriseId?: number }
    | undefined;
  const adminRole = String(sessionUser?.role ?? sessionUser?.adminRole ?? "");
  const sessionEnterpriseId = Number(sessionUser?.EnterpriseId ?? 0);
  const sessionMainEnterpriseId = Number(sessionUser?.MainEnterpriseId ?? sessionEnterpriseId);

  const canAccess = REQUIRED_ADMIN_ROLES.includes(adminRole);
  const isPlatformAdmin = adminRole === "SUPER_ADMIN_PLATFORM";

  const [enterprises, setEnterprises] = useState<Enterprise[]>([]);
  const [serviceTypes, setServiceTypes] = useState<ServiceType[]>([]);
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
        const [entRes, stRes] = await Promise.allSettled([
          providers.API.getAll<EnterprisesResponseDto>(providers.APIUrl, "enterprises", null),
          providers.API.getAll<ServiceTypesResponseDto>(providers.APIUrl, "service-types", null),
        ]);
        const all = entRes.status === "fulfilled" ? entRes.value.data ?? [] : [];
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

        const rawServiceTypes = stRes.status === "fulfilled" ? stRes.value.data ?? [] : [];
        const allowedIds = new Set(scoped.map((e) => e.id));
        if (!isPlatformAdmin) {
          if (sessionEnterpriseId) allowedIds.add(sessionEnterpriseId);
          if (sessionMainEnterpriseId) allowedIds.add(sessionMainEnterpriseId);
        }
        setServiceTypes(
          isPlatformAdmin ? rawServiceTypes : rawServiceTypes.filter((st) => allowedIds.has(Number(st.EnterpriseId)))
        );

        const defaultEnterpriseId = !isPlatformAdmin
          ? sessionEnterpriseId || scoped[0]?.id || null
          : scoped[0]?.id ?? null;
        setInputs((prev) => ({
          ...prev,
          EnterpriseId: prev.EnterpriseId ?? defaultEnterpriseId,
          role: isPlatformAdmin ? prev.role : prev.role === "SUPER_ADMIN_PLATFORM" ? "ENTERPRISE_ADMIN" : prev.role,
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
  const serviceTypeOptions = useMemo(
    () =>
      serviceTypes
        .filter((st) => inputs.EnterpriseId == null || st.EnterpriseId === Number(inputs.EnterpriseId))
        .map((st) => ({ value: st.id, title: st.name })),
    [serviceTypes, inputs.EnterpriseId]
  );

  const setField = <K extends keyof AdminFormInputs>(key: K, value: AdminFormInputs[K]) => {
    setInputs((prev) => {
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
      toast.success("Photo téléversée", "La photo a été ajoutée au compte.");
    } catch (e) {
      toast.error("Erreur", e instanceof Error ? e.message : "Impossible de téléverser la photo.");
    }
  };

  const handleSubmit = async () => {
    if (!canAccess) {
      toast.error("Accès restreint", "Action non autorisée.");
      return false;
    }
    const required: Record<string, string | number | null | undefined> = {
      "Nom complet": inputs.fullname,
      "Email": inputs.email,
      "Mot de passe": inputs.password,
      "Rôle": inputs.role,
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
      fullname: inputs.fullname.trim(),
      email: inputs.email.trim(),
      phone: inputs.phone.trim(),
      password: inputs.password,
      photo: inputs.photo || null,
      role: inputs.role,
      EnterpriseId: Number(inputs.EnterpriseId),
      ServiceTypeId: inputs.ServiceTypeId ? Number(inputs.ServiceTypeId) : null,
      status: inputs.status,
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

  return {
    status,
    canAccess,
    isPlatformAdmin,
    enterprises,
    serviceTypes,
    enterpriseOptions,
    serviceTypeOptions,
    roleOptions,
    inputs,
    setField,
    uploadPhoto,
    isLoading,
    loadingEnterprises,
    handleSubmit,
  };
}
