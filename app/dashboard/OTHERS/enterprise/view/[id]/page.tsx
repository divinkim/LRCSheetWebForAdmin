"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBuilding,
  faPhone,
  faEnvelope,
  faGlobe,
  faMapMarkerAlt,
  faCity,
  faPen,
  faArrowLeft,
  faCheckCircle,
  faTimesCircle,
  faHourglassHalf,
  faClock,
  faPercentage,
  faFileContract,
  faBriefcase,
  faCompass,
  faCalendarAlt,
  faRepeat,
  faTag,
  faCreditCard,
  faLandmark,
} from "@fortawesome/free-solid-svg-icons";
import type { IconDefinition } from "@fortawesome/free-solid-svg-icons";
import { providers } from "@/index";
import { Enterprise, EnterpriseResponseDto } from "@/types/global";
import {
  RH_PAGE,
  RH_CONTAINER,
  RH_CARD,
  RHPill,
  type RHTone,
} from "@/app/dashboard/RH/_ui";

// ==========================================
// Constantes d'affichage (abonnement)
// ==========================================
const STATUS_CONFIG: Record<
  string,
  { label: string; tone: RHTone; icon: IconDefinition }
> = {
  ACTIVE: { label: "Actif", tone: "emerald", icon: faCheckCircle },
  WAITING: { label: "En attente", tone: "amber", icon: faHourglassHalf },
  INACTIVE: { label: "Inactif", tone: "rose", icon: faTimesCircle },
};

const FREQUENCY_LABELS: Record<string, string> = {
  MONTHLY: "Mensuel",
  QUARTERLY: "Trimestriel",
  SEMI_ANNUAL: "Semestriel",
  ANNUAL: "Annuel",
};

const PAYMENT_MODE_LABELS: Record<string, string> = {
  AUTO: "Automatique",
  MANUAL: "Manuel",
};

type DateInput = Date | string | null | undefined;

const toDate = (value: DateInput): Date | null => {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return isNaN(date.getTime()) ? null : date;
};

const formatDate = (value: DateInput): string => {
  const date = toDate(value);
  if (!date) return "Non définie";
  return date.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
};

// Jours restants avant expiration (négatif si expiré, null si pas de date)
const getDaysLeft = (value: DateInput): number | null => {
  const date = toDate(value);
  if (!date) return null;
  return Math.ceil((date.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
};

const formatPrice = (value: unknown): string => {
  if (!value) return "—";
  const price = Number(value);
  return `${price.toLocaleString("fr-FR")} XAF`;
};

// ==========================================
// Sous-composants
// ==========================================
function SectionTitle({
  icon,
  title,
  description,
}: {
  icon: IconDefinition;
  title: string;
  description?: string;
}) {
  return (
    <div className="flex items-start gap-3 border-b border-slate-200/80 pb-4 dark:border-white/[0.07]">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#359ADE]/10 text-[#359ADE] ring-1 ring-[#359ADE]/20 dark:text-[#8ccfff]">
        <FontAwesomeIcon icon={icon} className="text-sm" />
      </div>
      <div className="min-w-0">
        <h3 className="font-bold text-slate-900 dark:text-white">{title}</h3>
        {description && (
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {description}
          </p>
        )}
      </div>
    </div>
  );
}

function InfoItem({
  label,
  value,
  icon,
  accent = false,
}: {
  label: string;
  value?: string | number | null;
  icon?: IconDefinition;
  accent?: boolean;
}) {
  return (
    <div className="min-w-0 space-y-1.5">
      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
        {label}
      </p>
      <div className="flex min-w-0 items-center gap-2">
        {icon && (
          <FontAwesomeIcon
            icon={icon}
            className="shrink-0 text-xs text-slate-400"
          />
        )}
        <p
          className={`min-w-0 break-words text-sm font-semibold ${
            accent
              ? "text-[#359ADE] dark:text-[#8ccfff]"
              : "text-slate-700 dark:text-slate-200"
          }`}
        >
          {value || "—"}
        </p>
      </div>
    </div>
  );
}

function DetailCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`${RH_CARD} min-w-0 p-5 transition-shadow duration-200 hover:shadow-md sm:p-6 ${className}`}
    >
      {children}
    </section>
  );
}

// ==========================================
// Composant Principal
// ==========================================
export default function ViewEnterprise() {
  const [enterprise, setEnterprise] = useState<Enterprise>();
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    (async () => {
      try {
        const id = window.location.href.split("/").pop();
        if (id && !isNaN(Number(id))) {
          const res = await providers.API.getOne<EnterpriseResponseDto>(
            providers.APIUrl,
            "enterprises",
            Number(id)
          );
          if (res) {
            setEnterprise(res.data);
          }
        }
      } catch (error) {
        console.error("Erreur lors de la récupération de l'entreprise:", error);
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  if (isLoading) {
    return (
      <main className={`${RH_PAGE} flex min-h-screen items-center justify-center`}>
        <div className="flex flex-col items-center gap-4">
          <div className="relative flex h-14 w-14 items-center justify-center">
            <div className="absolute inset-0 animate-spin rounded-full border-[3px] border-slate-200 border-t-[#359ADE] dark:border-white/10 dark:border-t-[#359ADE]" />
            <FontAwesomeIcon icon={faBuilding} className="text-lg text-[#359ADE]" />
          </div>
          <div className="text-center">
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
              Chargement de la fiche
            </p>
            <p className="mt-1 text-xs text-slate-400">Veuillez patienter...</p>
          </div>
        </div>
      </main>
    );
  }

  // --- Données d'abonnement calculées ---
  const subscription = enterprise?.SubscriptionType;

  const statusKey = enterprise?.subscriptionStatus?.toUpperCase() ?? "";
  const statusCfg = STATUS_CONFIG[statusKey] ?? STATUS_CONFIG.INACTIVE;

  const planLabel = subscription?.title || "Non définie";
  const priceLabel = formatPrice(subscription?.price);

  const frequencyKey = enterprise?.paymentFrequency?.toUpperCase() ?? "";
  const frequencyLabel =
    FREQUENCY_LABELS[frequencyKey] ?? enterprise?.paymentFrequency ?? "Non définie";

  const paymentModeLabel = enterprise?.paymentMode
    ? PAYMENT_MODE_LABELS[enterprise.paymentMode] ?? enterprise.paymentMode
    : "Non défini";

  const daysLeft = getDaysLeft(enterprise?.subscriptionExpiresAt);
  const isExpired = daysLeft !== null && daysLeft < 0;
  const isExpiringSoon = daysLeft !== null && daysLeft >= 0 && daysLeft <= 7;

  const expirationClasses = isExpired
    ? "border-rose-500/20 bg-rose-500/10 text-rose-600 dark:text-rose-400"
    : isExpiringSoon
      ? "border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400"
      : "border-slate-200 bg-slate-50/80 text-slate-800 dark:border-white/[0.07] dark:bg-white/[0.03] dark:text-slate-200";

  const logo = enterprise?.logo
    ? `${providers.ImageUrl}/${enterprise.logo}`
    : null;

  return (
    <main className={RH_PAGE}>
      <div
        aria-hidden
        className="pointer-events-none absolute -right-32 -top-40 h-[420px] w-[420px] rounded-full bg-[#359ADE]/[0.06] blur-[110px]"
      />
      <div className={RH_CONTAINER}>
        {/* Fil d'Ariane + titre */}
        <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="mb-1 flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-400">
              <span>Section OTHERS</span>
              <span>/</span>
              <span className="text-[#359ADE] dark:text-[#8ccfff]">Entreprises</span>
              <span>/</span>
              <span className="text-slate-500 dark:text-slate-400">Fiche</span>
            </div>
            <p className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#359ADE] dark:text-[#8ccfff]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#359ADE]" />
              Gestion des entreprises
            </p>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
              Fiche de l'entreprise<span className="text-[#FFAB02]">.</span>
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Consultez les informations générales, l'abonnement et les coordonnées.
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.history.back()}
            className="inline-flex w-fit shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-600 shadow-sm transition hover:border-[#359ADE]/40 hover:bg-[#359ADE]/5 hover:text-[#359ADE] dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-[#359ADE]/10 dark:hover:text-[#8ccfff]"
          >
            <FontAwesomeIcon icon={faArrowLeft} />
            Retour
          </button>
        </div>

        {/* Bannière profil */}
        <section className="relative isolate min-w-0 overflow-hidden rounded-[24px] bg-[#10243E] shadow-[0_20px_55px_-25px_rgba(16,36,62,0.45)]">
          <div aria-hidden className="pointer-events-none absolute -right-20 -top-32 h-[350px] w-[350px] rounded-full border border-white/[0.07]" />
          <div aria-hidden className="pointer-events-none absolute -bottom-36 right-24 h-72 w-72 rounded-full bg-[#359ADE]/20 blur-[90px]" />
          <div aria-hidden className="pointer-events-none absolute -left-24 -bottom-40 h-72 w-72 rounded-full bg-[#FFAB02]/10 blur-[80px]" />

          <div className="relative flex min-w-0 flex-col gap-6 p-5 sm:p-7 lg:flex-row lg:items-center lg:justify-between lg:p-8">
            <div className="flex min-w-0 flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-5">
              <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-white/20 bg-white/10 p-1 shadow-xl sm:h-24 sm:w-24">
                {logo ? (
                  <img
                    src={logo}
                    alt={enterprise?.name || "Logo"}
                    className="h-full w-full rounded-xl bg-white object-contain p-1.5"
                  />
                ) : (
                  <FontAwesomeIcon
                    icon={faBuilding}
                    className="text-3xl text-white/70"
                  />
                )}
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="break-words text-xl font-extrabold tracking-tight text-white sm:text-2xl lg:text-3xl">
                    {enterprise?.name || "Nom non spécifié"}
                  </h2>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold ${
                      statusKey === "ACTIVE"
                        ? "border-emerald-300/20 bg-emerald-400/15 text-emerald-300"
                        : statusKey === "WAITING"
                          ? "border-amber-300/20 bg-amber-400/15 text-amber-300"
                          : "border-rose-300/20 bg-rose-400/15 text-rose-300"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        statusKey === "ACTIVE"
                          ? "bg-emerald-400"
                          : statusKey === "WAITING"
                            ? "bg-amber-400"
                            : "bg-rose-400"
                      }`}
                    />
                    {statusCfg.label}
                  </span>
                </div>

                <p className="mt-1 flex items-center gap-2 text-sm font-medium text-slate-300">
                  <FontAwesomeIcon icon={faBriefcase} className="text-[#FFAB02]" />
                  {enterprise?.activityDomain || "Secteur d'activité non renseigné"}
                </p>

                <div className="mt-3 flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 text-xs font-semibold text-slate-300">
                  <span className="flex min-w-0 items-center gap-2">
                    <FontAwesomeIcon icon={faFileContract} className="text-[#8ccfff]" />
                    <span className="break-words">
                      {enterprise?.legalForm || "Forme juridique non précisée"}
                    </span>
                  </span>
                  {enterprise?.email && (
                    <span className="flex min-w-0 items-center gap-2">
                      <FontAwesomeIcon icon={faEnvelope} className="text-[#8ccfff]" />
                      <span className="break-all">{enterprise.email}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <Link
                href={`/dashboard/OTHERS/enterprise/edit/${enterprise?.id}`}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FFAB02] px-5 py-3 text-sm font-extrabold text-[#10243E] shadow-lg shadow-black/10 transition hover:bg-[#ffc044] active:scale-[0.98]"
              >
                <FontAwesomeIcon icon={faPen} />
                Modifier
              </Link>
            </div>
          </div>
          <div className="flex h-1 w-full">
            <div className="w-1/3 bg-[#359ADE]" />
            <div className="w-1/3 bg-[#FFAB02]" />
            <div className="w-1/3 bg-[#359ADE]/40" />
          </div>
        </section>

        {/* Grille principale */}
        <div className="grid min-w-0 grid-cols-1 items-start gap-5 xl:grid-cols-3">
          {/* Colonne gauche */}
          <div className="min-w-0 space-y-5 xl:col-span-2">
            <DetailCard>
              <SectionTitle
                icon={faBuilding}
                title="Informations générales"
                description="Présentation et coordonnées de l'entreprise"
              />

              <div className="space-y-5 pt-5">
                <div className="rounded-xl border border-[#359ADE]/15 bg-[#359ADE]/[0.045] p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#359ADE] dark:text-[#8ccfff]">
                    Description
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {enterprise?.description ||
                      "Aucune description renseignée pour cette entreprise."}
                  </p>
                </div>

                <div className="grid min-w-0 grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2">
                  <InfoItem
                    label="Téléphone"
                    value={enterprise?.phone}
                    icon={faPhone}
                    accent
                  />
                  <InfoItem
                    label="Adresse e-mail"
                    value={enterprise?.email}
                    icon={faEnvelope}
                    accent
                  />
                  <div className="min-w-0 space-y-1.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      Site web
                    </p>
                    {enterprise?.website ? (
                      <a
                        href={
                          enterprise.website.startsWith("http")
                            ? enterprise.website
                            : `https://${enterprise.website}`
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="flex min-w-0 items-center gap-2 break-all text-sm font-semibold text-[#359ADE] hover:underline dark:text-[#8ccfff]"
                      >
                        <FontAwesomeIcon icon={faGlobe} className="shrink-0 text-xs text-slate-400" />
                        {enterprise.website}
                      </a>
                    ) : (
                      <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                        —
                      </p>
                    )}
                  </div>
                  <InfoItem
                    label="Adresse"
                    value={enterprise?.address || "Non communiquée"}
                    icon={faMapMarkerAlt}
                  />
                </div>
              </div>
            </DetailCard>

            <DetailCard>
              <SectionTitle
                icon={faClock}
                title="Tolérances & retenues horaires"
                description="Règles de retard et déductions applicables"
              />

              <div className="grid min-w-0 grid-cols-1 gap-4 pt-5 sm:grid-cols-2">
                <div className="min-w-0 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-white/[0.07] dark:bg-white/[0.03]">
                  <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-[#359ADE]/10 text-[#359ADE] ring-1 ring-[#359ADE]/20 dark:text-[#8ccfff]">
                    <FontAwesomeIcon icon={faClock} />
                  </div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Temps de tolérance
                  </p>
                  <p className="mt-1 text-lg font-extrabold text-slate-800 dark:text-white">
                    {enterprise?.toleranceTime ? `${enterprise.toleranceTime} min` : "0 min"}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Max :{" "}
                    {enterprise?.maxToleranceTime
                      ? `${enterprise.maxToleranceTime} min`
                      : "Non défini"}
                  </p>
                </div>

                <div className="min-w-0 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-white/[0.07] dark:bg-white/[0.03]">
                  <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-[#359ADE]/10 text-[#359ADE] ring-1 ring-[#359ADE]/20 dark:text-[#8ccfff]">
                    <FontAwesomeIcon icon={faPercentage} />
                  </div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Déduction horaire
                  </p>
                  <p className="mt-1 text-lg font-extrabold text-slate-800 dark:text-white">
                    {enterprise?.pourcentageOfHourlyDeduction
                      ? `${enterprise.pourcentageOfHourlyDeduction} %`
                      : "0 %"}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Max :{" "}
                    {enterprise?.maxPourcentageOfHourlyDeduction
                      ? `${enterprise.maxPourcentageOfHourlyDeduction} %`
                      : "Non défini"}
                  </p>
                </div>
              </div>
            </DetailCard>

            <DetailCard>
              <SectionTitle
                icon={faMapMarkerAlt}
                title="Localisation & coordonnées GPS"
                description="Situation géographique de l'entreprise"
              />

              <div className="grid min-w-0 grid-cols-1 gap-3 pt-5 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: "Pays", value: enterprise?.Country?.name, icon: faGlobe },
                  { label: "Ville", value: enterprise?.City?.name, icon: faCity },
                  { label: "Latitude", value: enterprise?.latitude, icon: faCompass },
                  { label: "Longitude", value: enterprise?.longitude, icon: faCompass },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="min-w-0 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 transition hover:border-[#359ADE]/30 dark:border-white/[0.07] dark:bg-white/[0.03]"
                  >
                    <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-[#359ADE]/10 text-[#359ADE] ring-1 ring-[#359ADE]/20 dark:text-[#8ccfff]">
                      <FontAwesomeIcon icon={item.icon} />
                    </div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {item.label}
                    </p>
                    <p className="mt-1 break-all text-sm font-bold text-slate-800 dark:text-slate-200">
                      {item.value || "Non renseigné"}
                    </p>
                  </div>
                ))}
              </div>
            </DetailCard>
          </div>

          {/* Colonne droite */}
          <aside className="min-w-0 space-y-5">
            <DetailCard>
              <SectionTitle
                icon={faLandmark}
                title="Statut de l'abonnement"
                description="Formule et échéances de paiement"
              />

              <div className="space-y-3 pt-5">
                <div className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5 dark:border-white/[0.07] dark:bg-white/[0.03]">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Statut
                  </span>
                  <RHPill tone={statusCfg.tone} dot>
                    {statusCfg.label}
                  </RHPill>
                </div>

                <div className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-[#359ADE]/20 bg-[#359ADE]/[0.06] p-3.5">
                  <span className="text-xs font-semibold text-[#359ADE] dark:text-[#8ccfff]">
                    Formule
                  </span>
                  <span className="min-w-0 break-words text-right text-sm font-extrabold text-[#359ADE] dark:text-[#8ccfff]">
                    {planLabel}
                  </span>
                </div>

                <div className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5 dark:border-white/[0.07] dark:bg-white/[0.03]">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#359ADE]/10 text-[#359ADE] ring-1 ring-[#359ADE]/20 dark:text-[#8ccfff]">
                      <FontAwesomeIcon icon={faTag} />
                    </div>
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Prix
                    </span>
                  </div>
                  <span className="shrink-0 text-right text-xs font-extrabold text-slate-800 dark:text-white">
                    {priceLabel}
                  </span>
                </div>

                <div className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5 dark:border-white/[0.07] dark:bg-white/[0.03]">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#359ADE]/10 text-[#359ADE] ring-1 ring-[#359ADE]/20 dark:text-[#8ccfff]">
                      <FontAwesomeIcon icon={faRepeat} />
                    </div>
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Fréquence
                    </span>
                  </div>
                  <span className="text-right text-xs font-extrabold text-slate-800 dark:text-white">
                    {frequencyLabel}
                  </span>
                </div>

                <div className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5 dark:border-white/[0.07] dark:bg-white/[0.03]">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#359ADE]/10 text-[#359ADE] ring-1 ring-[#359ADE]/20 dark:text-[#8ccfff]">
                      <FontAwesomeIcon icon={faCreditCard} />
                    </div>
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Mode de paiement
                    </span>
                  </div>
                  <span className="text-right text-xs font-extrabold text-slate-800 dark:text-white">
                    {paymentModeLabel}
                  </span>
                </div>

                <div className={`rounded-xl border p-3.5 ${expirationClasses}`}>
                  <div className="flex min-w-0 items-center justify-between gap-3">
                    <span className="flex items-center gap-2 text-xs font-semibold opacity-80">
                      <FontAwesomeIcon icon={faCalendarAlt} className="text-xs" />
                      Date d'expiration
                    </span>
                    <span className="text-right text-xs font-extrabold">
                      {formatDate(enterprise?.subscriptionExpiresAt)}
                    </span>
                  </div>
                  {daysLeft !== null && (
                    <p className="mt-1.5 text-right text-[11px] opacity-80">
                      {isExpired
                        ? `Expiré depuis ${Math.abs(daysLeft)} jour(s)`
                        : daysLeft === 0
                          ? "Expire aujourd'hui"
                          : `Expire dans ${daysLeft} jour(s)`}
                    </p>
                  )}
                </div>
              </div>
            </DetailCard>

            <DetailCard>
              <SectionTitle
                icon={faFileContract}
                title="Registre & fiscalité"
                description="Identifiants légaux et administratifs"
              />

              <div className="space-y-3 pt-5">
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-white/[0.07] dark:bg-white/[0.03]">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    N° RCCM
                  </p>
                  <p className="mt-1 break-all text-sm font-bold text-slate-800 dark:text-slate-200">
                    {enterprise?.rccm || "Non renseigné"}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-white/[0.07] dark:bg-white/[0.03]">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    N° NUI
                  </p>
                  <p className="mt-1 break-all text-sm font-bold text-slate-800 dark:text-slate-200">
                    {enterprise?.nui || "Non renseigné"}
                  </p>
                </div>
              </div>
            </DetailCard>
          </aside>
        </div>

        {/* Pied de page */}
        <div className="flex flex-col items-center justify-between gap-2 border-t border-slate-200/80 py-4 text-center dark:border-white/[0.07] sm:flex-row sm:text-left">
          <p className="text-xs text-slate-400">Fiche entreprise · Section OTHERS</p>
          <p className="text-xs font-semibold text-slate-400">
            LRCSheet
            <span className="mx-1.5 text-[#FFAB02]">•</span>
            Gestion des entreprises
          </p>
        </div>
      </div>
    </main>
  );
}
