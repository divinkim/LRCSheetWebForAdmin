"use client";

import { useToast } from "@/components/toast";
import { providers, REQUIRED_ADMIN_ROLES } from "@/index";
import { ContractTypeResponseDto, EnterprisesResponseDto } from "@/types/global";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";

type InputsValue = {
  EnterpriseId: number | null;
  title: string | null;
  description: string | null;
  [key: string]: string | number | null | any;
};

export default function useEditContractType() {
  const { data: session } = useSession();
  const toast = useToast();

  const [getEnterprises, setEnterprises] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [adminRole, setAdminRole] = useState<string | null>(null);
  const [contractTypeId, setContractTypeId] = useState<number | null>(null);

  const [inputs, setInputs] = useState<InputsValue>({
    EnterpriseId: null,
    title: null,
    description: null,
  });

  useEffect(() => {
    const id = window.location.href.split("/").pop();
    if (!id || id === "edit") return;

    (async () => {
      try {
        const res = await providers.API.getOne<ContractTypeResponseDto>(
          providers.APIUrl,
          "contract-types",
          Number(id)
        );
        setInputs({
          EnterpriseId: res.data.EnterpriseId ?? null,
          title: res.data.title ?? null,
          description: res.data.description ?? null,
        });
        setContractTypeId(Number(id));
      } catch (error) {
        console.error("Erreur chargement type de contrat:", error);
        toast.error("Erreur", "Impossible de charger le type de contrat.");
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    (async () => {
      const AdminRole = (session?.user as any)?.adminRole ?? null;
      const AdminEnterpriseId = (session?.user as any)?.EnterpriseId ?? null;

      try {
        const enterprisesData = await providers.API.getAll<EnterprisesResponseDto>(
          providers.APIUrl,
          "enterprises",
          null
        );

        if (enterprisesData && Array.isArray(enterprisesData.data)) {
          if (AdminRole === REQUIRED_ADMIN_ROLES[0]) {
            setEnterprises(enterprisesData.data);
          } else if (AdminRole === REQUIRED_ADMIN_ROLES[1]) {
            const filterData = enterprisesData.data.filter(e => e.MainEnterpriseId === Number(AdminEnterpriseId))
            setEnterprises(filterData);
          } else {
            const filterData = enterprisesData.data.filter(e => e.EnterpriseId === Number(AdminEnterpriseId));
            setEnterprises(filterData);
          }
        }
      } catch (error) {
        console.error("Erreur lors de la récupération des entreprises :", error);
      }

      setAdminRole(AdminRole);
    })();
  }, [session]);

  const dynamicArrayData = [
    {
      alias: "EnterpriseId",
      arrayData: getEnterprises
        .filter((item) => item.id && item.name)
        .map((item) => ({ value: item.id, title: item.name })),
    },
  ];

  const staticArrayData = [
    {
      alias: "",
      arrayData: [{ title: "", value: "" }],
    },
  ];

  const handleSubmit = async () => {
    try {
      const requireFields = {
        Entreprises: inputs.EnterpriseId,
        Titre: inputs.title,
        Description: inputs.description,
      };

      for (const [key, value] of Object.entries(requireFields)) {
        if (!value) {
          toast.error("Champs invalides", `Veuillez renseigner le champ ${key}`);
          return;
        }
      }

      if (!contractTypeId) {
        toast.error("Erreur", "Identifiant du type de contrat introuvable.");
        return;
      }

      setIsLoading(true);

      await providers.API.update(
        providers.APIUrl,
        "contract-types",
        null,
        inputs,
        contractTypeId
      );
      toast.success("Bravo", "Opération réussie");
    } catch (error) {
      console.error("Erreur lors de la mise à jour du type de contrat :", error);
      toast.error(
        "Erreur",
        error instanceof Error ? error.message : "Erreur serveur lors de la mise à jour"
      );
    } finally {
      setIsLoading(false);
    }
  };

  return {
    dynamicArrayData,
    staticArrayData,
    handleSubmit,
    inputs,
    setInputs,
    isLoading,
    adminRole,
  };
}
