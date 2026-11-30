
"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faSpinner,
  faArrowUpRightFromSquare,
  faChartPie,
  faCalendarDays,
  faArrowRight,
  faChartLine,
  faBuilding,
  faShieldHalved,
  faGaugeHigh,
} from "@fortawesome/free-solid-svg-icons";

import HomeComponent from "./hook";
import GetAnnualGain from "../dashboard/STATS/page";
import SubscriptionEpiredComponent from "@/components/subscriptionExpiredComponent/page";

const REQUIRED_ADMIN_ROLES = [
  "SUPER_ADMIN_PLATFORM",
  "SUPER_ADMIN_ENTERPRISE",
  "ENTERPRISE_ADMIN",
] as const;

interface UserSession {
  name?: string | null;
  adminRole?: string | null;
}

const COLORS = {
  blue: "#359ADE",
  orange: "#FFAB02",
  navy: "#10243E",
};

const CARD =
  "rounded-2xl border border-slate-200/80 bg-white shadow-[0_5px_24px_rgba(15,35,60,0.045)] transition-all duration-300 dark:border-white/[0.07] dark:bg-[#101d32]";

export default function HomePage() {
  const { data: session } = useSession();
  const { cardComponent, enterprise, loader } = HomeComponent();

  const adminRole = String(
    (session?.user as UserSession | undefined)?.adminRole ?? ""
  );

  const hasAdminAccess = useMemo(
    () =>
      REQUIRED_ADMIN_ROLES.includes(
        adminRole as (typeof REQUIRED_ADMIN_ROLES)[number]
      ),
    [adminRole]
  );

  const getAdminRole = (value: string): string => {
    if (!value) return "Administrateur";
    if (value === "SUPER_ADMIN_PLATFORM")
      return "Super Administrateur LRCSheet";
    if (value === "SUPER_ADMIN_ENTERPRISE")
      return "Super Administrateur";
    return "Administrateur";
  };

  const currencyFormatter = useMemo(
    () =>
      new Intl.NumberFormat("fr-FR", {
        style: "currency",
        currency: "XAF",
        maximumFractionDigits: 0,
      }),
    []
  );

  const numberFormatter = useMemo(
    () => new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }),
    []
  );

  const formatCardValue = (title: string, value: number) => {
    const t = title.toLowerCase();

    const isCurrency =
      t.includes("gain") ||
      t.includes("solde") ||
      t.includes("revenu") ||
      t.includes("paiement") ||
      t.includes("montant") ||
      t.includes("déduction") ||
      t.includes("deduction");

    return isCurrency
      ? currencyFormatter.format(value)
      : numberFormatter.format(value);
  };

  const today = new Date();

  const todayLabel = today.toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  if (loader) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-[#0c1b30] text-white">
        <div className="relative flex h-20 w-20 items-center justify-center">
          <div className="absolute inset-0 animate-ping rounded-3xl bg-[#359ADE]/15" />
          <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-[#359ADE]/30 bg-[#142b47] shadow-xl">
            <FontAwesomeIcon
              icon={faSpinner}
              className="animate-spin text-2xl text-[#FFAB02]"
            />
          </div>
        </div>

        <div className="text-center">
          <p className="text-lg font-bold tracking-tight">
            LRCSheet Management
          </p>
          <p className="mt-2 text-xs text-slate-400">
            Préparation de votre espace de travail...
          </p>
        </div>
      </div>
    );
  }

  return (
    <main className="relative min-h-screen w-full overflow-x-clip bg-[#f3f6fa] px-3 py-5 text-slate-800 transition-colors duration-300 sm:px-5 sm:py-7 lg:px-8 dark:bg-[#091525] dark:text-slate-100">
      {/* Décoration générale */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 right-0 h-[420px] w-[420px] rounded-full bg-[#359ADE]/[0.07] blur-[110px]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute left-0 top-[700px] h-[350px] w-[350px] rounded-full bg-[#FFAB02]/[0.035] blur-[100px]"
      />

      <div className="relative mx-auto w-full max-w-[1500px] min-w-0 space-y-8">

        {/* EN-TÊTE */}
        <section className="relative isolate overflow-hidden rounded-[26px] bg-[#10243E] shadow-[0_24px_60px_-25px_rgba(16,36,62,0.45)]">
          {/* Décorations */}
          <div
            aria-hidden
            className="pointer-events-none absolute -right-24 -top-36 h-[430px] w-[430px] rounded-full border border-white/[0.07]"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -right-5 -top-20 h-[300px] w-[300px] rounded-full border border-white/[0.07]"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-40 right-20 h-[350px] w-[350px] rounded-full bg-[#359ADE]/20 blur-[100px]"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-36 -left-24 h-[300px] w-[300px] rounded-full bg-[#FFAB02]/10 blur-[90px]"
          />

          <div className="relative grid min-w-0 gap-8 p-5 sm:p-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:p-10">

            {/* Présentation */}
            <div className="min-w-0">
              <div className="mb-6 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-full border border-[#359ADE]/30 bg-[#359ADE]/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#83caff]">
                  <FontAwesomeIcon icon={faGaugeHigh} />
                  Tableau de bord
                </span>

                {hasAdminAccess && (
                  <span className="inline-flex max-w-full items-center gap-2 rounded-full border border-[#FFAB02]/25 bg-[#FFAB02]/10 px-3 py-1.5 text-[10px] font-semibold text-[#FFD27A]">
                    <FontAwesomeIcon icon={faShieldHalved} />
                    <span className="truncate">
                      {getAdminRole(adminRole)}
                    </span>
                  </span>
                )}
              </div>

              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#FFAB02]">
                Bienvenue sur votre espace
              </p>

              <h1 className="max-w-3xl break-words text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl lg:text-[42px]">
                Bonjour,
                <span className="mt-1 block text-[#75c5fa]">
                  {getAdminRole(adminRole)}
                  <span className="text-[#FFAB02]">.</span>
                </span>
              </h1>

              <p className="mt-5 max-w-2xl text-sm leading-7 text-slate-300/80 sm:text-base">
                Retrouvez en un seul endroit les informations essentielles,
                les indicateurs et les performances de votre entreprise.
                Pilotez votre activité en toute simplicité.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.6)]" />
                  <span className="text-[11px] font-medium text-slate-300">
                    Espace opérationnel
                  </span>
                </div>

                <span className="h-1 w-1 rounded-full bg-white/30" />

                <span className="text-[11px] font-medium text-slate-400">
                  LRCSheet Management System
                </span>
              </div>
            </div>

            {/* Date */}
            <div className="flex min-w-0 items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-md sm:min-w-[270px] sm:p-5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FFAB02] text-[#10243E] shadow-lg shadow-black/10">
                <FontAwesomeIcon icon={faCalendarDays} className="text-lg" />
              </div>

              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                  Aujourd'hui
                </p>
                <p className="mt-1 break-words text-sm font-bold capitalize leading-relaxed text-white">
                  {todayLabel}
                </p>
              </div>
            </div>
          </div>

          {/* Barre inférieure */}
          <div className="flex h-[4px] w-full">
            <div className="w-1/3 bg-[#359ADE]" />
            <div className="w-1/3 bg-[#FFAB02]" />
            <div className="w-1/3 bg-[#359ADE]/40" />
          </div>
        </section>

        {/* ABONNEMENT EXPIRÉ */}
        {enterprise?.subscriptionStatus === "expired" && (
          <div className="overflow-hidden rounded-2xl border border-rose-200 bg-rose-50 p-4 shadow-sm dark:border-rose-500/20 dark:bg-rose-500/[0.07] sm:p-5">
            <SubscriptionEpiredComponent />
          </div>
        )}

        {/* INDICATEURS CLÉS */}
        <section className="min-w-0 space-y-5">
          <div className="flex min-w-0 flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="min-w-0">
              <div className="mb-2 flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#FFAB02]" />
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#d18c00] dark:text-[#FFAB02]">
                  Vue d'ensemble
                </span>
              </div>

              <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                Indicateurs clés
              </h2>

              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
                Les données essentielles de votre activité.
              </p>
            </div>

            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/[0.08] dark:text-emerald-400">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
              Données disponibles
            </div>
          </div>

          {/* Cartes */}
          <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {cardComponent.map((card, index) => (
              <Link
                key={card.title || index}
                href={card.path}
                className={`${CARD} group relative flex min-h-[205px] min-w-0 flex-col justify-between overflow-hidden p-5 sm:p-6 hover:-translate-y-1 hover:border-[#359ADE]/40 hover:shadow-[0_18px_40px_-18px_rgba(53,154,222,0.25)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#359ADE]`}
              >
                {/* Décoration */}
                <div
                  aria-hidden
                  className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full opacity-[0.07] transition-transform duration-500 group-hover:scale-125"
                  style={{ backgroundColor: card.backgroundColor }}
                />

                <div className="relative flex items-start justify-between gap-3">
                  <div
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white shadow-lg transition-transform duration-300 group-hover:scale-105"
                    style={{
                      backgroundColor: card.backgroundColor,
                      boxShadow: `0 8px 22px ${card.backgroundColor}35`,
                    }}
                  >
                    <FontAwesomeIcon icon={card.icon} className="text-lg" />
                  </div>

                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-400 transition-all duration-300 group-hover:border-[#359ADE] group-hover:bg-[#359ADE] group-hover:text-white dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-400">
                    <FontAwesomeIcon
                      icon={faArrowUpRightFromSquare}
                      className="text-xs"
                    />
                  </div>
                </div>

                <div className="relative mt-7 min-w-0">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {card.title}
                  </p>

                  <h3 className="mt-2 break-words text-2xl font-extrabold leading-tight tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                    {formatCardValue(card.title, card.value)}
                  </h3>
                </div>

                <div className="relative mt-5 flex min-w-0 items-center justify-between gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.07]">
                  <span className="truncate text-[11px] font-semibold text-slate-400 transition-colors group-hover:text-[#359ADE]">
                    Consulter les détails
                  </span>

                  <FontAwesomeIcon
                    icon={faArrowRight}
                    className="shrink-0 text-xs text-[#FFAB02] transition-transform duration-300 group-hover:translate-x-1"
                  />
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* ANALYSE ANNUELLE */}
        {hasAdminAccess && (
          <section className="min-w-0 space-y-5">

            {/* En-tête de la section */}
            <div className={`${CARD} relative min-w-0 overflow-hidden p-5 sm:p-6`}>
              <div
                aria-hidden
                className="pointer-events-none absolute -right-12 -top-20 h-48 w-48 rounded-full bg-[#359ADE]/[0.07] blur-2xl"
              />

              <div className="relative flex min-w-0 flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#359ADE]/10 text-[#359ADE] ring-1 ring-[#359ADE]/15">
                    <FontAwesomeIcon icon={faChartPie} className="text-lg" />
                  </div>

                  <div className="min-w-0">
                    <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#359ADE]">
                      Performance financière
                    </p>

                    <h2 className="break-words text-lg font-bold tracking-tight text-slate-900 dark:text-white sm:text-xl">
                      Analyse des gains & performances
                    </h2>

                    <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400 sm:text-sm">
                      Rapports financiers, métriques de rendement et tendances
                      annuelles.
                    </p>
                  </div>
                </div>

                <div className="flex w-fit shrink-0 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-white/10 dark:bg-white/[0.03]">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FFAB02]/15 text-[#d18c00] dark:text-[#FFAB02]">
                    <FontAwesomeIcon icon={faCalendarDays} />
                  </div>

                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                      Exercice en cours
                    </p>
                    <p className="text-sm font-extrabold text-slate-800 dark:text-white">
                      {today.getFullYear()}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Composant existant conservé sans modification */}
            <GetAnnualGain />
          </section>
        )}

        {/* PIED DE PAGE */}
        <footer className="flex min-w-0 flex-col items-center justify-between gap-3 border-t border-slate-200/80 py-6 text-[10px] text-slate-400 sm:flex-row dark:border-white/[0.07]">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#359ADE]" />
            <span className="font-semibold tracking-wide">
              LRCSheet Management System
            </span>
          </div>

          <span className="text-center">
            Tableau de bord · {today.getFullYear()}
          </span>
        </footer>
      </div>
    </main>
  );
}
