"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Swal from "sweetalert2";
import { providers } from "@/index";
import { useToast } from "@/components/toast";
import { formElements } from "@/components/FormElements/forms";
import type { LocalityConfig, LocalityField } from "./_config";

export type LocalityRecord = Record<string, any>;

export type DynamicOption = {
  alias: string;
  arrayData: { value: string | number; title: string }[];
};

const PAGE_SIZE = 8;

function unwrapList(response: any): LocalityRecord[] {
  if (Array.isArray(response)) return response as LocalityRecord[];
  if (response && Array.isArray(response.data)) return response.data as LocalityRecord[];
  return [];
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Erreur au niveau du serveur";
}

function getRecordName(record: LocalityRecord, config: LocalityConfig) {
  return String(record[config.nameAlias] ?? "cet élément");
}

export function useLocalityList(config: LocalityConfig) {
  const toast = useToast();
  const [records, setRecords] = useState<LocalityRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await providers.API.getAll<any>(
        providers.APIUrl,
        config.endpoint,
        null
      );
      setRecords(unwrapList(response));
    } catch (requestError) {
      setRecords([]);
      setError(errorMessage(requestError));
    } finally {
      setIsLoading(false);
    }
  }, [config.endpoint]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    setPage(1);
  }, [search]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return records;

    return records.filter((record) => {
      const values = [
        record[config.nameAlias],
        record.code,
        ...config.related.map(
          (relation) =>
            record[relation.alias]?.name ??
            record[`${relation.alias}Name`] ??
            record[`${relation.alias}Id`]
        ),
      ];

      return values.some((value) =>
        String(value ?? "").toLowerCase().includes(query)
      );
    });
  }, [config, records, search]);

  const maxPage = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, maxPage);
  const from = filtered.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const to = Math.min(currentPage * PAGE_SIZE, filtered.length);
  const paginated = filtered.slice(from === 0 ? 0 : from - 1, to);

  const handleDelete = async (record: LocalityRecord) => {
    const id = record.id;
    if (id === undefined || id === null) return;

    const result = await Swal.fire({
      title: "Supprimer cet élément ?",
      text: `Voulez-vous vraiment supprimer ${getRecordName(record, config)} ?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Supprimer",
      cancelButtonText: "Annuler",
      confirmButtonColor: "#FFAB02",
      cancelButtonColor: "#64748b",
      reverseButtons: true,
    });

    if (!result.isConfirmed) return;

    try {
      await providers.API.delete(providers.APIUrl, config.endpoint, Number(id));
      toast.success("Supprimé", "L'élément a été supprimé avec succès");
      await refresh();
    } catch (requestError) {
      toast.error("Erreur", errorMessage(requestError));
    }
  };

  return {
    records,
    filtered,
    paginated,
    isLoading,
    error,
    search,
    setSearch,
    page: currentPage,
    setPage,
    maxPage,
    from,
    to,
    total: filtered.length,
    refresh,
    handleDelete,
  };
}

export function useLocalityEdit(config: LocalityConfig) {
  const toast = useToast();
  const router = useRouter();
  const params = useParams<{ id?: string | string[] }>();
  const rawId = params?.id;
  const id = Array.isArray(rawId) ? rawId[0] : rawId;

  const form = (formElements[0] as any)?.[config.formKey] as
    | {
        inputs?: LocalityField[];
        navigationLinks?: { title: string; href: string; icon?: any }[];
        updateTitleForm?: string;
      }
    | undefined;

  const fields = useMemo<LocalityField[]>(
    () => (Array.isArray(form?.inputs) ? form!.inputs! : []),
    [form]
  );

  const [inputs, setInputs] = useState<LocalityRecord>(() => {
    const initial: LocalityRecord = {};
    for (const field of fields) {
      initial[field.alias] = field.type === "number" ? null : "";
    }
    return initial;
  });

  const [countries, setCountries] = useState<LocalityRecord[]>([]);
  const [cities, setCities] = useState<LocalityRecord[]>([]);
  const [districts, setDistricts] = useState<LocalityRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const memory = localStorage.getItem(config.storageKey);
      if (!memory) return;
      const parsed = JSON.parse(memory);
      if (parsed && typeof parsed === "object") {
        setInputs((previous) => ({ ...previous, ...parsed }));
      }
    } catch (storageError) {
      console.error("Erreur de lecture du localStorage :", storageError);
    }
  }, [config.storageKey]);

  useEffect(() => {
    let active = true;

    (async () => {
      const [countriesResponse, citiesResponse, districtsResponse] =
        await Promise.all([
          providers.API.getAll<any>(providers.APIUrl, "countries", null).catch(
            () => null
          ),
          providers.API.getAll<any>(providers.APIUrl, "cities", null).catch(
            () => null
          ),
          providers.API.getAll<any>(providers.APIUrl, "districts", null).catch(
            () => null
          ),
        ]);

      if (!active) return;
      setCountries(unwrapList(countriesResponse));
      setCities(unwrapList(citiesResponse));
      setDistricts(unwrapList(districtsResponse));
    })();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!id) {
      setIsFetching(false);
      setError("Identifiant introuvable");
      return;
    }

    let active = true;

    (async () => {
      setIsFetching(true);
      setError(null);

      try {
        const response = await providers.API.getAll<any>(
          providers.APIUrl,
          config.endpoint,
          null
        );
        const record = unwrapList(response).find(
          (item) => String(item.id) === String(id)
        );

        if (!record) {
          throw new Error("L'élément demandé est introuvable");
        }

        if (!active) return;
        setInputs((previous) => ({ ...previous, ...record }));
      } catch (requestError) {
        if (!active) return;
        setError(errorMessage(requestError));
      } finally {
        if (active) setIsFetching(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [config.endpoint, id]);

  const updateField = (alias: string, value: any) => {
    setInputs((previous) => {
      const next = { ...previous, [alias]: value };

      if (alias === "CountryId") {
        next.CityId = null;
        next.DistrictId = null;
      }

      if (alias === "CityId") {
        next.DistrictId = null;
      }

      try {
        localStorage.setItem(config.storageKey, JSON.stringify(next));
      } catch (storageError) {
        console.error("Erreur d'écriture du localStorage :", storageError);
      }

      return next;
    });
  };

  const dynamicArrayData = useMemo<DynamicOption[]>(() => {
    const countryId = Number(inputs.CountryId);
    const cityId = Number(inputs.CityId);

    return [
      {
        alias: "CountryId",
        arrayData: countries
          .filter((country) => country.id && country.name)
          .map((country) => ({
            value: country.id,
            title: country.name,
          })),
      },
      {
        alias: "CityId",
        arrayData: cities
          .filter((city) => {
            if (!city.id || !city.name) return false;
            if (!countryId) return true;
            const cityCountryId = Number(city.CountryId ?? city.CountriesTypeId);
            return cityCountryId === countryId;
          })
          .map((city) => ({ value: city.id, title: city.name })),
      },
      {
        alias: "DistrictId",
        arrayData: districts
          .filter((district) => {
            if (!district.id || !district.name) return false;
            if (!cityId) return true;
            return Number(district.CityId) === cityId;
          })
          .map((district) => ({ value: district.id, title: district.name })),
      },
    ];
  }, [cities, countries, districts, inputs.CityId, inputs.CountryId]);

  const handleSubmit = async () => {
    if (!id) {
      toast.error("Erreur", "Identifiant manquant");
      return;
    }

    for (const field of fields) {
      if (!field.requireField) continue;
      const value = inputs[field.alias];
      if (value === null || value === undefined || value === "") {
        toast.info("Champs invalides", `Le champ ${field.label} est obligatoire`);
        return;
      }
    }

    const payload: LocalityRecord = {};
    for (const field of fields) {
      const value = inputs[field.alias];
      payload[field.alias] =
        field.type === "number" ? (value === "" || value === null ? null : Number(value)) : value;
    }

    setIsLoading(true);

    try {
      await providers.API.update<any>(
        providers.APIUrl,
        config.endpoint,
        null,
        payload,
        id
      );

      localStorage.removeItem(config.storageKey);
      toast.success("Succès", "Les modifications ont été enregistrées");
      router.push(config.listHref);
      router.refresh();
    } catch (requestError) {
      toast.error("Erreur", errorMessage(requestError));
    } finally {
      setIsLoading(false);
    }
  };

  return {
    id,
    form,
    fields,
    inputs,
    updateField,
    dynamicArrayData,
    isLoading,
    isFetching,
    error,
    handleSubmit,
  };
}
