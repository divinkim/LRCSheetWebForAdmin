import { faCity, faGlobe, faHouse, faMapLocationDot } from "@fortawesome/free-solid-svg-icons";
import type { IconDefinition } from "@fortawesome/free-solid-svg-icons";

export type LocalityKey = "country" | "city" | "district" | "quarter";

export type LocalityField = {
  label: string;
  placeholder: string;
  requireField: boolean;
  type: string;
  selectedInput: boolean;
  textarea?: boolean;
  alias: string;
  dynamicOptions?: {
    status: boolean;
  };
};

export type LocalityColumn = {
  title: string;
  alias: string;
  kind?: "text" | "code" | "count" | "date" | "related";
};

export type LocalityConfig = {
  key: LocalityKey;
  endpoint: string;
  singular: string;
  plural: string;
  article: string;
  heroLabel: string;
  heroTitle: string;
  description: string;
  icon: IconDefinition;
  tableKey: string;
  formKey: string;
  storageKey: string;
  newHref: string;
  listHref: string;
  editHref: (id: number | string) => string;
  searchPlaceholder: string;
  nameAlias: string;
  columns: LocalityColumn[];
  related: { alias: string; label: string }[];
};

const country: LocalityConfig = {
  key: "country",
  endpoint: "countries",
  singular: "pays",
  plural: "pays",
  article: "un",
  heroLabel: "Référentiel géographique",
  heroTitle: "Pays enregistrés",
  description:
    "Consultez, filtrez et gérez les pays disponibles dans le référentiel des localités.",
  icon: faGlobe,
  tableKey: "countriesList",
  formKey: "addCountry",
  storageKey: "inputMemoryOfEditCountryPage",
  newHref: "/dashboard/LOCALITY/country/new",
  listHref: "/dashboard/LOCALITY/country/list",
  editHref: (id) => `/dashboard/LOCALITY/country/edit/${id}`,
  searchPlaceholder: "Rechercher un pays ou un code...",
  nameAlias: "name",
  columns: [
    { title: "Nom", alias: "name", kind: "text" },
    { title: "Code", alias: "code", kind: "code" },
    { title: "Villes", alias: "City", kind: "count" },
    { title: "Créé le", alias: "createdAt", kind: "date" },
  ],
  related: [],
};

const city: LocalityConfig = {
  key: "city",
  endpoint: "cities",
  singular: "ville",
  plural: "villes",
  article: "une",
  heroLabel: "Référentiel géographique",
  heroTitle: "Villes enregistrées",
  description:
    "Consultez, filtrez et gérez les villes rattachées aux pays du référentiel.",
  icon: faCity,
  tableKey: "citiesList",
  formKey: "addCity",
  storageKey: "inputMemoryOfEditCityPage",
  newHref: "/dashboard/LOCALITY/city/new",
  listHref: "/dashboard/LOCALITY/city/list",
  editHref: (id) => `/dashboard/LOCALITY/city/edit/${id}`,
  searchPlaceholder: "Rechercher une ville ou un pays...",
  nameAlias: "name",
  columns: [
    { title: "Nom", alias: "name", kind: "text" },
    { title: "Pays", alias: "Country", kind: "related" },
    { title: "Créé le", alias: "createdAt", kind: "date" },
  ],
  related: [{ alias: "Country", label: "Pays" }],
};

const district: LocalityConfig = {
  key: "district",
  endpoint: "districts",
  singular: "arrondissement",
  plural: "arrondissements",
  article: "un",
  heroLabel: "Référentiel géographique",
  heroTitle: "Arrondissements enregistrés",
  description:
    "Consultez, filtrez et gérez les arrondissements rattachés aux villes du référentiel.",
  icon: faMapLocationDot,
  tableKey: "districtsList",
  formKey: "addDistrict",
  storageKey: "inputMemoryOfEditDistrictPage",
  newHref: "/dashboard/LOCALITY/district/new",
  listHref: "/dashboard/LOCALITY/district/list",
  editHref: (id) => `/dashboard/LOCALITY/district/edit/${id}`,
  searchPlaceholder: "Rechercher un arrondissement, une ville ou un pays...",
  nameAlias: "name",
  columns: [
    { title: "Nom", alias: "name", kind: "text" },
    { title: "Pays", alias: "Country", kind: "related" },
    { title: "Ville", alias: "City", kind: "related" },
    { title: "Créé le", alias: "createdAt", kind: "date" },
  ],
  related: [
    { alias: "Country", label: "Pays" },
    { alias: "City", label: "Ville" },
  ],
};

const quarter: LocalityConfig = {
  key: "quarter",
  endpoint: "quarters",
  singular: "quartier",
  plural: "quartiers",
  article: "un",
  heroLabel: "Référentiel géographique",
  heroTitle: "Quartiers enregistrés",
  description:
    "Consultez, filtrez et gérez les quartiers rattachés aux arrondissements du référentiel.",
  icon: faHouse,
  tableKey: "quartersList",
  formKey: "addQuarter",
  storageKey: "inputMemoryOfEditQuarterPage",
  newHref: "/dashboard/LOCALITY/quarter/new",
  listHref: "/dashboard/LOCALITY/quarter/list",
  editHref: (id) => `/dashboard/LOCALITY/quarter/edit/${id}`,
  searchPlaceholder: "Rechercher un quartier, une ville ou un pays...",
  nameAlias: "name",
  columns: [
    { title: "Nom", alias: "name", kind: "text" },
    { title: "Pays", alias: "Country", kind: "related" },
    { title: "Ville", alias: "City", kind: "related" },
    { title: "Arrondissement", alias: "District", kind: "related" },
    { title: "Créé le", alias: "createdAt", kind: "date" },
  ],
  related: [
    { alias: "Country", label: "Pays" },
    { alias: "City", label: "Ville" },
    { alias: "District", label: "Arrondissement" },
  ],
};

export const localityConfigs: Record<LocalityKey, LocalityConfig> = {
  country,
  city,
  district,
  quarter,
};
