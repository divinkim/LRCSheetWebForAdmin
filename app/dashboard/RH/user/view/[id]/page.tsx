'use client';

import {
  faBuilding,
  faCalendarAlt,
  faCity,
  faCoins,
  faEnvelope,
  faGlobe,
  faHeart,
  faMapMarkerAlt,
  faMoneyBill1Wave,
  faPen,
  faPhone,
  faUser,
  faBriefcase,
  faWallet,
  faArrowLeft,
  faCheckCircle,
  faUserCircle,
  faCalendarCheck,
  faUsers,
  faLock,
  faIdCard,
  faCreditCard,
  faFilePen,
  faFileInvoiceDollar,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { dateFormat, providers } from "@/index";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { User, UserResponseDto, LeaveListDto } from "@/types/global";
import type {
  PayrollDossier,
  PayrollMonthVariable,
  PayrollVariablesResponse,
} from "@/types/payroll";
import { getPayrollAccess, maskPayrollValue } from "@/lib/payroll-access";
import {
  PAYROLL_CLASSIFICATION_OPTIONS,
  PAYROLL_CONTRACT_KIND_OPTIONS,
  PAYROLL_PAYMENT_METHOD_OPTIONS,
  PAYROLL_RESIDENCE_STATUS_OPTIONS,
  PAYROLL_TAX_SITUATION_OPTIONS,
  computePayrollCharges,
  formatPayrollAmount,
  getPayrollOptionLabel,
} from "@/lib/payroll";
import { RH_PAGE, RH_CONTAINER, RH_CARD } from "@/app/dashboard/RH/_ui";

const formatAmount = (value: number | string | null | undefined) => {
  if (value === null || value === undefined || value === "") return "—";

  const amount = Number(value);

  if (!Number.isFinite(amount)) return `${value} XAF`;

  return `${amount.toLocaleString("fr-FR")} XAF`;
};

const safeDate = (value?: string | null) => {
  if (!value) return "—";

  try {
    return dateFormat(String(value)) || "—";
  } catch {
    return "—";
  }
};

function SectionTitle({
  icon,
  title,
  description,
}: {
  icon: typeof faUser;
  title: string;
  description?: string;
}) {
  return (
    <div className="flex items-start gap-3 border-b border-slate-200/80 pb-4 dark:border-white/[0.07]">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#359ADE]/10 text-[#359ADE] ring-1 ring-[#359ADE]/20 dark:text-[#8ccfff]">
        <FontAwesomeIcon icon={icon} className="text-sm" />
      </div>

      <div className="min-w-0">
        <h3 className="font-bold text-slate-900 dark:text-white">
          {title}
        </h3>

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
  icon?: typeof faUser;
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

export default function GetUserProfile() {
  const { data: session } = useSession();
  const access = useMemo(() => getPayrollAccess((session?.user as any)?.adminRole), [session]);
  const [user, setUser] = useState<User>();
  const [leave, setLeave] = useState<LeaveListDto | null>(null);
  const [payroll, setPayroll] = useState<PayrollDossier | null>(null);
  const [monthVariable, setMonthVariable] = useState<PayrollMonthVariable | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let mounted = true;

    const fetchUserProfile = async () => {
      try {
        const userId = Number(window.location.pathname.split("/").filter(Boolean).pop());

        if (!userId || Number.isNaN(userId)) {
          if (mounted) setNotFound(true);
          return;
        }

        const [userResponse, leavesResponse, payrollResponse, variablesResponse] = await Promise.all([
          providers.API.getOne<UserResponseDto>(
            providers.APIUrl,
            "users",
            userId
          ),
          providers.API.getAll<LeaveListDto>(
            providers.APIUrl,
            "leaves",
            null
          ),
          fetch(`/api/payroll/${userId}`).catch(() => null),
          fetch(
            `/api/payroll/variables?UserId=${userId}&month=${new Date().getMonth() + 1}&year=${new Date().getFullYear()}`
          ).catch(() => null),
        ]);

        if (!mounted) return;

        const currentUser = userResponse.data;
        setUser(currentUser);

        if (payrollResponse && payrollResponse.ok) {
          const payrollPayload = await payrollResponse.json();
          if (mounted) setPayroll(payrollPayload.data as PayrollDossier);
        }

        if (variablesResponse && variablesResponse.ok) {
          const variablesPayload = (await variablesResponse.json()) as PayrollVariablesResponse;
          if (mounted) {
            setMonthVariable(
              variablesPayload.data?.find((variable) => variable.status === "APPROVED") ?? null
            );
          }
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const toLocalDate = (value: string): Date | null => {
          if (!value) return null;

          const [year, month, day] = value
            .slice(0, 10)
            .split("-")
            .map(Number);

          if (!year || !month || !day) return null;

          return new Date(year, month - 1, day);
        };

        const currentLeave =
          (leavesResponse.data || [])
            .filter((item: any) => {
              if (
                item.UserId !== userId ||
                item.status !== "APPROVED"
              ) {
                return false;
              }

              const startDate = toLocalDate(item.startDate);
              const endDate = toLocalDate(item.endDate);

              if (!startDate || !endDate) return false;

              return (
                today.getTime() >= startDate.getTime() &&
                today.getTime() <= endDate.getTime()
              );
            })
            .sort((a: any, b: any) => {
              const dateA = toLocalDate(a.startDate)?.getTime() ?? 0;
              const dateB = toLocalDate(b.startDate)?.getTime() ?? 0;

              return dateB - dateA;
            })[0] ?? null;

        setLeave(currentLeave);
      } catch (error) {
        console.error(
          "Erreur lors du chargement du profil utilisateur :",
          error
        );

        if (mounted) setNotFound(true);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchUserProfile();

    return () => {
      mounted = false;
    };
  }, []);

  if (loading) {
    return (
      <main className={`${RH_PAGE} flex min-h-screen items-center justify-center`}>
        <div className="flex flex-col items-center gap-4">
          <div className="relative flex h-14 w-14 items-center justify-center">
            <div className="absolute inset-0 animate-spin rounded-full border-[3px] border-slate-200 border-t-[#359ADE] dark:border-white/10 dark:border-t-[#359ADE]" />
            <FontAwesomeIcon
              icon={faUser}
              className="text-lg text-[#359ADE]"
            />
          </div>

          <div className="text-center">
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
              Chargement du profil
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Veuillez patienter...
            </p>
          </div>
        </div>
      </main>
    );
  }

  if (notFound || !user) {
    return (
      <main className={`${RH_PAGE} flex min-h-[70vh] items-center justify-center`}>
        <div className={`${RH_CARD} w-full max-w-md p-8 text-center`}>
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#359ADE]/10 text-[#359ADE] ring-1 ring-[#359ADE]/20 dark:text-[#8ccfff]">
            <FontAwesomeIcon icon={faUserCircle} className="text-3xl" />
          </div>

          <h2 className="mt-5 text-lg font-bold text-slate-800 dark:text-white">
            Profil introuvable
          </h2>

          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Impossible de récupérer les informations de cet utilisateur.
          </p>

          <button
            type="button"
            onClick={() => window.history.back()}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#359ADE] px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-[#359ADE]/20 transition hover:bg-[#2387c8]"
          >
            <FontAwesomeIcon icon={faArrowLeft} />
            Retour
          </button>
        </div>
      </main>
    );
  }

  const fullName = `${user.firstname || ""} ${user.lastname || ""}`.trim();
  const photo = user.photo
    ? `${providers.ImageUrl}/${user.photo}`
    : "/images/clientProfile.png";

  const isActive = Boolean((user as any).isActive ?? (user as any).active ?? true);

  return (
    <main className={RH_PAGE}>
      <div
        aria-hidden
        className="pointer-events-none absolute -right-32 -top-40 h-[420px] w-[420px] rounded-full bg-[#359ADE]/[0.06] blur-[110px]"
      />
      <div className={RH_CONTAINER}>
        <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="mb-1 flex items-center gap-2 text-xs font-semibold text-slate-400">
              <span>Ressources humaines</span>
              <span>/</span>
              <span className="text-[#359ADE] dark:text-[#8ccfff]">Collaborateurs</span>
              <span>/</span>
              <span className="text-slate-500 dark:text-slate-400">Profil</span>
            </div>

            <p className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#359ADE] dark:text-[#8ccfff]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#359ADE]" />
              Gestion RH
            </p>

            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
              Fiche collaborateur<span className="text-[#FFAB02]">.</span>
            </h1>

            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Consultez les informations personnelles et professionnelles.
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

        <section className="relative isolate min-w-0 overflow-hidden rounded-[24px] bg-[#10243E] shadow-[0_20px_55px_-25px_rgba(16,36,62,0.45)]">
          <div aria-hidden className="pointer-events-none absolute -right-20 -top-32 h-[350px] w-[350px] rounded-full border border-white/[0.07]" />
          <div aria-hidden className="pointer-events-none absolute -bottom-36 right-24 h-72 w-72 rounded-full bg-[#359ADE]/20 blur-[90px]" />
          <div aria-hidden className="pointer-events-none absolute -left-24 -bottom-40 h-72 w-72 rounded-full bg-[#FFAB02]/10 blur-[80px]" />

          <div className="relative flex min-w-0 flex-col gap-6 p-5 sm:p-7 lg:flex-row lg:items-center lg:justify-between lg:p-8">
            <div className="flex min-w-0 flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-5">
              <div className="relative h-20 w-20 shrink-0 rounded-2xl border-2 border-white/20 bg-white/10 p-1 shadow-xl sm:h-24 sm:w-24">
                <img
                  src={photo}
                  alt={fullName || "Collaborateur"}
                  className="h-full w-full rounded-xl object-cover"
                  onError={(event) => {
                    event.currentTarget.src = "/images/clientProfile.png";
                  }}
                />

                <span
                  className={`absolute -bottom-1 -right-1 h-5 w-5 rounded-full border-[3px] border-[#10243E] ${
                    isActive ? "bg-emerald-400" : "bg-slate-400"
                  }`}
                  title={isActive ? "Compte actif" : "Compte inactif"}
                />
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="break-words text-xl font-extrabold tracking-tight text-white sm:text-2xl lg:text-3xl">
                    {fullName || "Collaborateur"}
                  </h2>

                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold ${
                      isActive
                        ? "border-emerald-300/20 bg-emerald-400/15 text-emerald-300"
                        : "border-slate-300/20 bg-slate-400/15 text-slate-300"
                    }`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${isActive ? "bg-emerald-400" : "bg-slate-400"}`} />
                    {isActive ? "Actif" : "Inactif"}
                  </span>
                </div>

                <p className="mt-1 text-sm font-medium text-slate-300">
                  {user.Post?.title || "Poste non spécifié"}
                </p>

                <div className="mt-3 flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 text-xs font-semibold text-slate-300">
                  <span className="flex min-w-0 items-center gap-2">
                    <FontAwesomeIcon icon={faBuilding} className="text-[#FFAB02]" />
                    <span className="break-words">
                      {user.Enterprise?.name || "Entreprise non assignée"}
                    </span>
                  </span>

                  {user.email && (
                    <span className="flex min-w-0 items-center gap-2">
                      <FontAwesomeIcon icon={faEnvelope} className="text-[#8ccfff]" />
                      <span className="break-all">{user.email}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <Link
                href={`/dashboard/RH/user/edit/${user.id}`}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FFAB02] px-5 py-3 text-sm font-extrabold text-[#10243E] shadow-lg shadow-black/10 transition hover:bg-[#ffc044] active:scale-[0.98]"
              >
                <FontAwesomeIcon icon={faPen} />
                Modifier le profil
              </Link>
            </div>
          </div>
          <div className="flex h-1 w-full">
            <div className="w-1/3 bg-[#359ADE]" />
            <div className="w-1/3 bg-[#FFAB02]" />
            <div className="w-1/3 bg-[#359ADE]/40" />
          </div>
        </section>

        <div className="grid min-w-0 grid-cols-1 items-start gap-5 xl:grid-cols-3">
          <div className="min-w-0 space-y-5 xl:col-span-2">
            <DetailCard>
              <SectionTitle
                icon={faUser}
                title="Informations personnelles"
                description="Identité et coordonnées du collaborateur"
              />

              <div className="grid min-w-0 grid-cols-1 gap-x-8 gap-y-6 pt-5 sm:grid-cols-2">
                <InfoItem label="Prénom" value={user.firstname} />
                <InfoItem label="Nom" value={user.lastname} />
                <InfoItem label="Téléphone" value={user.phone} icon={faPhone} accent />
                <InfoItem label="Adresse e-mail" value={user.email} icon={faEnvelope} accent />
                <InfoItem
                  label="Situation matrimoniale"
                  value={user.marialStatus || "Non précisée"}
                  icon={faHeart}
                />
              </div>
            </DetailCard>

            <DetailCard>
              <SectionTitle
                icon={faBriefcase}
                title="Poste & contrat"
                description="Affectation professionnelle et informations contractuelles"
              />

              <div className="space-y-5 pt-5">
                <div className="rounded-xl border border-[#359ADE]/15 bg-[#359ADE]/[0.045] p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#359ADE] dark:text-[#8ccfff]">
                    Fonction occupée
                  </p>

                  <p className="mt-1.5 text-lg font-extrabold text-slate-800 dark:text-white">
                    {user.Post?.title || "Poste non spécifié"}
                  </p>

                  {user.Post?.description && (
                    <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      {user.Post.description}
                    </p>
                  )}
                </div>

                <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="min-w-0 rounded-xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-white/[0.07] dark:bg-white/[0.03]">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Type de contrat
                    </p>
                    <p className="mt-2 break-words text-sm font-bold text-slate-800 dark:text-slate-200">
                      {user.ContractType?.title || "Non renseigné"}
                    </p>

                    {user.ContractType?.description && (
                      <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                        {user.ContractType.description}
                      </p>
                    )}
                  </div>

                  <div className="min-w-0 rounded-xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-white/[0.07] dark:bg-white/[0.03]">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Période contractuelle
                    </p>

                    {user.Contract?.startDate || user.Contract?.endDate ? (
                      <div className="mt-2 space-y-2">
                        <p className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                          <FontAwesomeIcon icon={faCalendarAlt} className="text-[#359ADE]" />
                          {safeDate(user.Contract?.startDate)}
                        </p>

                        <p className="pl-5 text-xs text-slate-400">
                          au {safeDate(user.Contract?.endDate)}
                        </p>
                      </div>
                    ) : (
                      <p className="mt-2 text-sm font-semibold text-slate-500">
                        Dates non renseignées
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </DetailCard>

            <DetailCard>
              <SectionTitle
                icon={faFilePen}
                title="Dossier paie & charges sociales"
                description="Matricule, classification, résidence, fiscalité et affectation"
              />

              <div className="flex flex-wrap items-center justify-between gap-2 pt-5">
                <InfoItem
                  label="Matricule"
                  value={payroll?.matricule || "Non renseigné"}
                  icon={faIdCard}
                  accent
                />
                {access.canEdit && (
                  <Link
                    href="/dashboard/COMPTA/payroll"
                    className="inline-flex items-center gap-2 rounded-lg border border-[#359ADE]/25 bg-[#359ADE]/10 px-3 py-1.5 text-[11px] font-bold text-[#359ADE] transition hover:bg-[#359ADE]/20 dark:text-[#8ccfff]"
                  >
                    <FontAwesomeIcon icon={faFilePen} />
                    Gérer le dossier
                  </Link>
                )}
              </div>

              {payroll ? (
                <div className="mt-5 grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
                  <InfoItem
                    label="Numéro CNSS"
                    value={
                      access.canViewSensitive
                        ? payroll.cnssNumber
                        : maskPayrollValue(payroll.cnssNumber, "text")
                    }
                    icon={access.canViewSensitive ? faIdCard : faLock}
                  />
                  <InfoItem
                    label="Contrat paie"
                    value={getPayrollOptionLabel(PAYROLL_CONTRACT_KIND_OPTIONS, payroll.contractKind)}
                    icon={faBriefcase}
                  />
                  <InfoItem
                    label="Référence contrat"
                    value={payroll.contractReference}
                  />
                  <InfoItem
                    label="Classification"
                    value={`${getPayrollOptionLabel(PAYROLL_CLASSIFICATION_OPTIONS, payroll.classification)}${payroll.classificationGrade ? ` · ${payroll.classificationGrade}` : ""}`}
                  />
                  <InfoItem label="Date d'entrée" value={safeDate(payroll.hireDate)} icon={faCalendarAlt} />
                  <InfoItem label="Date de sortie" value={safeDate(payroll.exitDate)} />
                  <InfoItem
                    label="Résidence"
                    value={
                      access.canViewSensitive
                        ? [payroll.residenceAddress, payroll.residenceCity, payroll.residenceCountry]
                            .filter(Boolean)
                            .join(", ")
                        : payroll.residenceCity || "Adresse restreinte"
                    }
                    icon={faMapMarkerAlt}
                  />
                  <InfoItem
                    label="Statut d'occupation"
                    value={getPayrollOptionLabel(PAYROLL_RESIDENCE_STATUS_OPTIONS, payroll.residenceStatus)}
                  />
                  <InfoItem
                    label="Situation fiscale"
                    value={
                      access.canViewSensitive
                        ? `${getPayrollOptionLabel(PAYROLL_TAX_SITUATION_OPTIONS, payroll.taxSituation)}${payroll.taxId ? ` · ${payroll.taxId}` : ""}`
                        : "Donnée sensible restreinte"
                    }
                    icon={access.canViewSensitive ? faFileInvoiceDollar : faLock}
                  />
                  <InfoItem
                    label="Centre de coût"
                    value={`${payroll.costCenterCode}${payroll.costCenterLabel ? ` · ${payroll.costCenterLabel}` : ""}`}
                    icon={faBuilding}
                  />
                  <InfoItem
                    label="Mode de paiement"
                    value={getPayrollOptionLabel(PAYROLL_PAYMENT_METHOD_OPTIONS, payroll.paymentMethod)}
                    icon={faCreditCard}
                  />
                  <InfoItem
                    label="Net à payer (estimé)"
                    value={
                      access.canViewSensitive
                        ? formatPayrollAmount(
                            computePayrollCharges(payroll.remuneration, monthVariable ?? undefined).netToPay
                          )
                        : maskPayrollValue(
                            computePayrollCharges(payroll.remuneration, monthVariable ?? undefined).netToPay,
                            "amount"
                          )
                    }
                    icon={faWallet}
                    accent
                  />
                  <InfoItem
                    label="Variables du mois"
                    value={
                      monthVariable
                        ? `${monthVariable.presentDays} j présence · ${monthVariable.absentDays} j absence · ${monthVariable.overtimeHours} h sup. · ${monthVariable.advances} avances`
                        : "Aucune variable approuvée"
                    }
                  />
                </div>
              ) : (
                <p className="mt-4 rounded-xl border border-dashed border-slate-200 p-4 text-xs text-slate-400 dark:border-white/10">
                  Aucun dossier paie renseigné pour ce collaborateur.
                </p>
              )}
            </DetailCard>

            <DetailCard>
              <SectionTitle
                icon={faMapMarkerAlt}
                title="Localisation"
                description="Situation géographique du collaborateur"
              />

              <div className="grid min-w-0 grid-cols-1 gap-3 pt-5 sm:grid-cols-3">
                {[
                  {
                    label: "Pays",
                    value: user.Country?.name,
                    icon: faGlobe,
                  },
                  {
                    label: "Ville",
                    value: user.City?.name,
                    icon: faCity,
                  },
                  {
                    label: "Arrondissement",
                    value: user.District?.name,
                    icon: faBuilding,
                  },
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

                    <p className="mt-1 break-words text-sm font-bold text-slate-800 dark:text-slate-200">
                      {item.value || "Non renseigné"}
                    </p>
                  </div>
                ))}
              </div>
            </DetailCard>
          </div>

          <aside className="min-w-0 space-y-5">
            <DetailCard>
              <SectionTitle
                icon={faCheckCircle}
                title="Statut du compte"
                description="État actuel du collaborateur"
              />

              <div className="pt-5">
                <div className={`flex items-center justify-between gap-3 rounded-xl border p-4 ${
                  isActive
                    ? "border-emerald-200 bg-emerald-50 dark:border-emerald-900/50 dark:bg-emerald-950/20"
                    : "border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-white/[0.03]"
                }`}>
                  <div className="flex min-w-0 items-center gap-3">
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      isActive
                        ? "bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-400"
                        : "bg-slate-200 text-slate-500 dark:bg-white/10 dark:text-slate-400"
                    }`}>
                      <FontAwesomeIcon icon={faCheckCircle} />
                    </div>

                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                        {isActive ? "Compte actif" : "Compte inactif"}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Statut du collaborateur
                      </p>
                    </div>
                  </div>

                  <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                    isActive ? "bg-emerald-500" : "bg-slate-400"
                  }`} />
                </div>
              </div>
            </DetailCard>

            <DetailCard>
              <div className="flex min-w-0 items-start justify-between gap-2">
                <SectionTitle
                  icon={faCalendarCheck}
                  title="Congé en cours"
                  description="Situation actuelle des absences"
                />

                {leave && (
                  <span className="shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-extrabold text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-400">
                    Approuvé
                  </span>
                )}
              </div>

              {leave ? (
                <div className="space-y-4 pt-5">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Type de congé
                    </p>
                    <p className="mt-1.5 text-base font-extrabold text-slate-800 dark:text-white">
                      {leave.LeaveType?.title || "Congé"}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="min-w-0 rounded-xl border border-slate-200/80 bg-slate-50 p-3 dark:border-white/[0.07] dark:bg-white/[0.03]">
                      <p className="text-[10px] font-semibold text-slate-400">
                        Début
                      </p>
                      <p className="mt-1 break-words text-xs font-bold text-slate-700 dark:text-slate-200">
                        {safeDate(leave.startDate)}
                      </p>
                    </div>

                    <div className="min-w-0 rounded-xl border border-slate-200/80 bg-slate-50 p-3 dark:border-white/[0.07] dark:bg-white/[0.03]">
                      <p className="text-[10px] font-semibold text-slate-400">
                        Fin
                      </p>
                      <p className="mt-1 break-words text-xs font-bold text-slate-700 dark:text-slate-200">
                        {safeDate(leave.endDate)}
                      </p>
                    </div>
                  </div>

                  {leave.reason && (
                    <div className="rounded-xl border border-[#359ADE]/15 bg-[#359ADE]/[0.045] p-3.5">
                      <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-[#359ADE] dark:text-[#8ccfff]">
                        Motif du congé
                      </p>
                      <p className="break-words text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                        {leave.reason}
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center px-3 py-7 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#359ADE]/10 text-[#359ADE] ring-1 ring-[#359ADE]/20 dark:text-[#8ccfff]">
                    <FontAwesomeIcon icon={faCalendarAlt} className="text-xl" />
                  </div>

                  <p className="mt-3 text-sm font-bold text-slate-700 dark:text-slate-200">
                    Aucun congé en cours
                  </p>
                  <p className="mt-1 max-w-[230px] text-xs leading-relaxed text-slate-400">
                    Ce collaborateur n'est actuellement pas en congé.
                  </p>
                </div>
              )}
            </DetailCard>

            {!access.canViewSensitive ? (
              <DetailCard>
                <SectionTitle
                  icon={faLock}
                  title="Rémunération"
                  description="Données confidentielles"
                />
                <div className="mt-5 flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs font-semibold text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
                  <FontAwesomeIcon icon={faLock} />
                  La rémunération et les charges sociales sont restreintes aux super-administrateurs.
                </div>
              </DetailCard>
            ) : (
            <DetailCard>
              <SectionTitle
                icon={faWallet}
                title="Rémunération"
                description="Détails de la rémunération"
              />

              <div className="space-y-3 pt-5">
                <div className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5 dark:border-white/[0.07] dark:bg-white/[0.03]">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#359ADE]/10 text-[#359ADE] ring-1 ring-[#359ADE]/20 dark:text-[#8ccfff]">
                      <FontAwesomeIcon icon={faCoins} />
                    </div>
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Salaire brut
                    </span>
                  </div>

                  <span className="shrink-0 text-right text-xs font-extrabold text-slate-800 dark:text-white">
                    {formatAmount(user.Salary?.netSalary)}
                  </span>
                </div>

                <div className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5 dark:border-white/[0.07] dark:bg-white/[0.03]">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#359ADE]/10 text-[#359ADE] ring-1 ring-[#359ADE]/20 dark:text-[#8ccfff]">
                      <FontAwesomeIcon icon={faMoneyBill1Wave} />
                    </div>
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Salaire journalier
                    </span>
                  </div>

                  <span className="shrink-0 text-right text-xs font-extrabold text-slate-800 dark:text-white">
                    {formatAmount(user.Salary?.dailySalary)}
                  </span>
                </div>

                <div className="relative overflow-hidden rounded-xl border border-[#FFAB02]/25 bg-[#FFAB02]/10 p-4">
                  <div className="absolute -right-5 -top-5 h-20 w-20 rounded-full bg-[#FFAB02]/10" />

                  <div className="relative flex min-w-0 items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <FontAwesomeIcon icon={faWallet} className="text-[#d18c00] dark:text-[#FFAB02]" />
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                        Salaire final
                      </span>
                    </div>

                    <span className="shrink-0 text-right text-sm font-black text-[#b87900] dark:text-[#FFAB02]">
                      {formatAmount(user.Salary?.netSalary)}
                    </span>
                  </div>
                </div>
              </div>
            </DetailCard>
            )}

            <DetailCard>
              <SectionTitle
                icon={faBuilding}
                title="Entreprise associée"
                description="Structure de rattachement"
              />

              <div className="pt-5">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#359ADE]/10 text-[#359ADE] ring-1 ring-[#359ADE]/20 dark:text-[#8ccfff]">
                    <FontAwesomeIcon icon={faBuilding} />
                  </div>

                  <p className="min-w-0 break-words text-sm font-extrabold text-slate-800 dark:text-white">
                    {user.Enterprise?.name || "Non renseignée"}
                  </p>
                </div>

                {user.Enterprise?.description && (
                  <p className="mt-4 border-t border-slate-200/80 pt-3 text-xs leading-relaxed text-slate-500 dark:border-white/[0.07] dark:text-slate-400">
                    {user.Enterprise.description}
                  </p>
                )}
              </div>
            </DetailCard>
          </aside>
        </div>

        <div className="flex flex-col items-center justify-between gap-2 border-t border-slate-200/80 py-4 text-center dark:border-white/[0.07] sm:flex-row sm:text-left">
          <p className="text-xs text-slate-400">
            Fiche collaborateur · Ressources humaines
          </p>

          <p className="text-xs font-semibold text-slate-400">
            LRCSheet
            <span className="mx-1.5 text-[#FFAB02]">•</span>
            Gestion RH
          </p>
        </div>
      </div>
    </main>
  );
}
