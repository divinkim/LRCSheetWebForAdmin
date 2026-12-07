"use client";

import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { providers, REQUIRED_ADMIN_ROLES } from "@/index";
import {
  Contract,
  ContractTypesResponseDto,
  EnterprisesResponseDto,
} from "@/types/global";
import { useToast } from "@/components/toast";

type InputsValue = {
  EnterpriseId: number | null;
  startDate: string | null;
  endDate: string | null;
  delay: string | null;
  ContractTypeId: number | null;
  status: string;
  [key: string]: string | number | boolean | null | any;
};

export default function useEditContract() {
  const { data: session } = useSession();
  const toast = useToast();

  const [inputs, setInputs] = useState<InputsValue>({
    EnterpriseId: null,
    startDate: null,
    endDate: null,
    delay: null,
    ContractTypeId: null,
    status: "ACTIVE",
  });
  const [getEnterprises, setEnterprises] = useState<any[]>([]);
  const [getContractTypes, setContractTypes] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [adminRole, setAdminRole] = useState<string | null>(null);
  const [contractId, setContractId] = useState<number | null>(null);

  useEffect(() => {
    const id = window.location.href.split("/").pop();
    if (!id || id === "edit") return;

    (async () => {
      try {
        const res = await providers.API.getOne<{ message: string; data: Contract }>(
          providers.APIUrl,
          "contracts",
          Number(id)
        );
        const d = res.data;
        setInputs({
          EnterpriseId: d.EnterpriseId ?? null,
          startDate: d.startDate ? String(d.startDate).slice(0, 10) : null,
          endDate: d.endDate ? String(d.endDate).slice(0, 10) : null,
          delay: d.delay ?? null,
          ContractTypeId: d.ContractTypeId ?? null,
          status: d.status ?? "ACTIVE",
        });
        setContractId(Number(id));
      } catch (error) {
        console.error("Erreur chargement contrat:", error);
        toast.error("Erreur", "Impossible de charger le contrat.");
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (session?.user) return;
    const fetchEnterprises = async () => {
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
    };
    fetchEnterprises();
  }, [session?.user]);
  console.log(getEnterprises)
  useEffect(() => {
    if (!inputs.EnterpriseId) {
      setContractTypes([]);
      return;
    }

    const fetchContractTypes = async () => {
      try {
        const allContractTypes = await providers.API.getAll<ContractTypesResponseDto>(
          providers.APIUrl,
          "contract-types",
          null
        );

        if (allContractTypes && Array.isArray(allContractTypes.data)) {
          const filteredTypes = allContractTypes.data.filter(
            (contractType) =>
              contractType.EnterpriseId === Number(inputs.EnterpriseId)
          );
          setContractTypes(filteredTypes);
        }
      } catch (error) {
        console.error("Erreur lors de la récupération des types de contrat :", error);
      }
    };

    fetchContractTypes();
  }, [inputs.EnterpriseId]);

  const dynamicArrayData = [
    {
      alias: "EnterpriseId",
      arrayData: getEnterprises
        .filter((item) => item.id && item.name)
        .map((item) => ({ value: item.id, title: item.name })),
    },
    {
      alias: "ContractTypeId",
      arrayData: getContractTypes
        .filter((item) => item.id && item.title)
        .map((item) => ({ value: item.id, title: item.title })),
    },
  ];

  const staticArrayData = [
    {
      alias: "status",
      arrayData: [
        { title: "ACTIVE", value: "ACTIVE" },
        { title: "INACTIVE", value: "INACTIVE" },
      ],
    },
    {
      alias: "",
      arrayData: [{ title: "", value: "" }],
    },
  ];

  const handleSubmit = async () => {
    const requiredFields = {
      // "Titre du contrat": inputs.,
      "Entreprise": inputs.EnterpriseId,
      "Date de début": inputs.startDate,
      "Date de fin": inputs.endDate,
      "Type de contrat": inputs.ContractTypeId,
    };

    for (const [key, value] of Object.entries(requiredFields)) {
      if (!value) {
        return toast.info("Champs invalides", `Le champ ${key} est obligatoire`);
      }
    }

    if (!contractId) {
      toast.error("Erreur", "Identifiant du contrat introuvable.");
      return;
    }

    setIsLoading(true);

    try {
      await providers.API.update(providers.APIUrl, "contracts", null, inputs, contractId);
      toast.success("Bravo", "Contrat mis à jour avec succès");
    } catch (error) {
      console.error("Erreur lors de la mise à jour du contrat :", error);
      toast.error(
        "Erreur",
        error instanceof Error ? error.message : "Erreur serveur lors de la mise à jour"
      );
    } finally {
      setIsLoading(false);
    }
  };
  console.log(inputs)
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
