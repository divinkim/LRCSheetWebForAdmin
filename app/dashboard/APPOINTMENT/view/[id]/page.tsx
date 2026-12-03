"use client";

import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCalendarCheck,
  faUser,
  faEnvelope,
  faPhone,
  faClock,
  faCalendarAlt,
  faInfoCircle,
  faArrowLeft,
  faCheckCircle,
  faTimesCircle,
  faHourglassHalf,
  faUserTie,
  faHashtag,
} from "@fortawesome/free-solid-svg-icons";
import type { IconDefinition } from "@fortawesome/free-solid-svg-icons";
import { providers } from "@/index";
import { AppointmentListDto, AppointmentSingleResponseDto } from "@/types/global";
import {
  RHHero,
  RHAsideStat,
  RHSectionTitle,
  RHPill,
  RH_PAGE,
  RH_CONTAINER,
  RH_CARD,
  RH_SKELETON,
  RH_BTN_SECONDARY,
} from "@/app/dashboard/APPOINTMENT/_ui";

export type Appointment = {
  id?: number;
  fullName: string;
  email?: string | null;
  phone: string;
  UserId: number;
  date: string;
  time?: string | null;
  status: string;
  reason: string;
  User?: {
    id: number;
    lastname: string;
    firstname: string;
    photo: string;
  };
};

function InfoItem({
  icon,
  label,
  value,
}: {
  icon: IconDefinition;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">
        {label}
      </p>
      <p className="mt-2 flex min-w-0 items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
        <FontAwesomeIcon icon={icon} className="shrink-0 text-[#359ADE] dark:text-[#8ccfff]" />
        <span className="min-w-0 break-words">{value}</span>
      </p>
    </div>
  );
}

function AppointmentSkeleton() {
  return (
    <main className={`${RH_PAGE} animate-pulse`}>
      <div className={`${RH_CONTAINER} space-y-6`}>
        <div className={`h-44 w-full rounded-[24px] ${RH_SKELETON}`} />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <div className={`${RH_CARD} space-y-6 p-6`}>
              <div className={`h-5 w-48 ${RH_SKELETON}`} />
              <div className="grid grid-cols-1 gap-6 pt-2 sm:grid-cols-2">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="space-y-2">
                    <div className={`h-3 w-20 ${RH_SKELETON}`} />
                    <div className={`h-5 w-36 ${RH_SKELETON}`} />
                  </div>
                ))}
              </div>
            </div>

            <div className={`${RH_CARD} space-y-4 p-6`}>
              <div className={`h-5 w-56 ${RH_SKELETON}`} />
              <div className={`h-16 w-full ${RH_SKELETON}`} />
            </div>
          </div>

          <div className="space-y-6">
            {[...Array(3)].map((_, i) => (
              <div key={i} className={`${RH_CARD} space-y-4 p-6`}>
                <div className={`h-5 w-44 ${RH_SKELETON}`} />
                <div className={`h-14 w-full ${RH_SKELETON}`} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}

// ==========================================
// Composant Principal
// ==========================================
export default function ViewAppointment() {
  const [appointment, setAppointment] = useState<AppointmentListDto>();
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    (async () => {
      try {
        const id = window.location.href.split("/").pop();
        const res = await providers.API.getOne<AppointmentSingleResponseDto>(
          providers.APIUrl,
          "appointments",
          Number(id)
        );

        if (res) {
          setAppointment(res.data);
        }
      } catch (error) {
        console.error("Erreur lors de la récupération du rendez-vous:", error);
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  if (isLoading) {
    return <AppointmentSkeleton />;
  }

  // Rendu conditionnel des badges de statut
  const renderStatusBadge = (status?: string) => {
    switch (status?.toUpperCase()) {
      case "ACCEPTED":
        return (
          <RHPill tone="emerald" dot>
            <FontAwesomeIcon icon={faCheckCircle} /> Accepté
          </RHPill>
        );
      case "REJECTED":
        return (
          <RHPill tone="rose" dot>
            <FontAwesomeIcon icon={faTimesCircle} /> Rejeté
          </RHPill>
        );
      case "PENDING":
      case "PEDDING":
      default:
        return (
          <RHPill tone="amber" dot>
            <FontAwesomeIcon icon={faHourglassHalf} /> En attente
          </RHPill>
        );
    }
  };

  return (
    <main className={RH_PAGE}>
      <div
        aria-hidden
        className="pointer-events-none absolute -right-32 -top-40 h-[420px] w-[420px] rounded-full bg-[#359ADE]/[0.06] blur-[110px]"
      />
      <div className={`${RH_CONTAINER} space-y-6`}>
        <RHHero
          label={`Rendez-vous #${appointment?.id || "N/A"}`}
          title="Détails du rendez-vous"
          description={
            appointment?.fullName
              ? `Demande de rendez-vous de ${appointment.fullName}.`
              : "Consultation d'une demande de rendez-vous."
          }
          icon={faCalendarCheck}
          chips={[
            { label: "Rendez-vous", icon: faCalendarCheck },
            { label: "Consultation", icon: faInfoCircle, tone: "orange" },
          ]}
          aside={
            <RHAsideStat
              label="Référence"
              value={`#${appointment?.id || "N/A"}`}
              caption="Rendez-vous"
              icon={faHashtag}
            />
          }
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <RHSectionTitle
            eyebrow="Dossier"
            title={appointment?.fullName || "Visiteur inconnu"}
            subtitle="Informations et statut de la demande de rendez-vous."
          />
          <button
            type="button"
            onClick={() => window.history.back()}
            className={RH_BTN_SECONDARY}
          >
            <FontAwesomeIcon icon={faArrowLeft} />
            <span>Retour</span>
          </button>
        </div>

        {/* Grille principale */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Colonne Gauche (2/3) */}
          <div className="space-y-6 lg:col-span-2">
            {/* Carte Informations Générales du RDV */}
            <div className={`${RH_CARD} space-y-6 p-6`}>
              <div className="flex items-center gap-2.5 border-b border-slate-200 pb-4 dark:border-white/[0.07]">
                <FontAwesomeIcon
                  icon={faCalendarCheck}
                  className="text-sm text-[#359ADE] dark:text-[#8ccfff]"
                />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Planification du rendez-vous
                </h3>
              </div>

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <InfoItem
                  icon={faCalendarAlt}
                  label="Date prévue"
                  value={appointment?.date || "—"}
                />
                <InfoItem
                  icon={faClock}
                  label="Heure prévue"
                  value={appointment?.time ? appointment.time : "Non spécifiée"}
                />
                <InfoItem
                  icon={faPhone}
                  label="Téléphone de contact"
                  value={appointment?.phone || "—"}
                />
                <InfoItem
                  icon={faEnvelope}
                  label="Email de contact"
                  value={appointment?.email || "—"}
                />
              </div>
            </div>

            {/* Carte Motif & Informations Supplémentaires */}
            <div className={`${RH_CARD} space-y-4 p-6`}>
              <div className="flex items-center gap-2.5 border-b border-slate-200 pb-4 dark:border-white/[0.07]">
                <FontAwesomeIcon
                  icon={faInfoCircle}
                  className="text-sm text-[#359ADE] dark:text-[#8ccfff]"
                />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Motif ou raison
                </h3>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm dark:border-white/[0.07] dark:bg-white/[0.03]">
                <p className="font-medium leading-relaxed text-slate-700 dark:text-slate-300">
                  {appointment?.reason || "Aucun motif spécifié pour ce rendez-vous."}
                </p>
              </div>
            </div>
          </div>

          {/* Colonne Droite (1/3) */}
          <div className="space-y-6">
            {/* Carte Profil */}
            <div className={`${RH_CARD} space-y-5 p-6`}>
              <div className="flex items-center gap-4">
                <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 dark:border-white/10 dark:bg-white/[0.04]">
                  {appointment?.User?.photo ? (
                    <img
                      src={`${providers.ImageUrl}/${appointment.User.photo}`}
                      alt={appointment.fullName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <FontAwesomeIcon
                      icon={faUser}
                      className="text-2xl text-slate-400 dark:text-slate-500"
                    />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                    {appointment?.fullName || "Visiteur inconnu"}
                  </p>
                  <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                    {appointment?.phone || "—"}
                  </p>
                </div>
              </div>
            </div>

            {/* Carte Statut */}
            <div className={`${RH_CARD} space-y-4 p-6`}>
              <div className="flex items-center gap-2.5 border-b border-slate-200 pb-3 dark:border-white/[0.07]">
                <FontAwesomeIcon
                  icon={faCheckCircle}
                  className="text-sm text-[#359ADE] dark:text-[#8ccfff]"
                />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Statut de la demande
                </h3>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-white/[0.07] dark:bg-white/[0.03]">
                <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
                  État
                </span>
                {renderStatusBadge(appointment?.status)}
              </div>
            </div>

            {/* Carte Agent / Utilisateur Concerné */}
            <div className={`${RH_CARD} space-y-4 p-6`}>
              <div className="flex items-center gap-2.5 border-b border-slate-200 pb-3 dark:border-white/[0.07]">
                <FontAwesomeIcon
                  icon={faUserTie}
                  className="text-sm text-[#359ADE] dark:text-[#8ccfff]"
                />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Agent concerné
                </h3>
              </div>

              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm dark:border-white/[0.07] dark:bg-white/[0.03]">
                {appointment?.User ? (
                  <>
                    <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                      {appointment.User.firstname} {appointment.User.lastname}
                    </p>
                    <p className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                      <FontAwesomeIcon icon={faHashtag} /> ID Employé :{" "}
                      {appointment.UserId}
                    </p>
                  </>
                ) : (
                  <p className="italic text-slate-500 dark:text-slate-400">
                    Aucun agent spécifiquement assigné (ID:{" "}
                    {appointment?.UserId || "—"})
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
