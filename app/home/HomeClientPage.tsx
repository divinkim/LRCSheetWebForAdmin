
"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faSpinner,
  faChartPie,
  faCalendarDays,
  faArrowRight,
  faCircleCheck,
  faTriangleExclamation,
  faCoins,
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

const CARD =
  "rounded-2xl border border-slate-200/80 bg-white shadow-[0_5px_24px_rgba(15,35,60,0.045)] transition-all duration-300 dark:border-white/[0.07] dark:bg-[#101d32]";

function Sparkline({ data, color }: { data: number[]; color: string }) {
  const values = data && data.length ? data : [0, 0, 0, 0, 0, 0];
  const max = Math.max(...values, 1);
  const w = 120;
  const h = 36;
  const points = values
    .map((v, i) => {
      const x = (i / (values.length - 1 || 1)) * w;
      const y = h - (v / max) * (h - 6) - 3;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  const area = `0,${h} ${points} ${w},${h}`;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-9 w-full max-w-[140px]" preserveAspectRatio="none" aria-hidden>
      <polygon points={area} fill={color} fillOpacity="0.12" />
      <polyline points={points} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function HomePage() {
  const { data: session } = useSession();
  const { cardComponent, enterprise, loader, quickStats, gains, monthAttendancesCount } = HomeComponent();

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
      t.includes("deduction") ||
      t.includes("vente");

    return isCurrency ? currencyFormatter.format(value) : numberFormatter.format(value);
  };

  const today = new Date();
  const todayLabel = today.toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const monthLabel = today.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });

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
    <main className="relative min-h-screen w-full overflow-x-clip bg-[#F5F7FA] px-3 py-5 text-slate-800 transition-colors duration-300 sm:px-5 sm:py-7 lg:px-8 dark:bg-[#091525] dark:text-slate-100">
      <div className="relative mx-auto w-full max-w-[1500px] min-w-0 space-y-6">

        {/* EN-TÊTE */}
        <section className={`${CARD} relative overflow-hidden px-5 py-4 sm:px-6`}>
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 flex h-1">
            <div className="w-1/3 bg-[#359ADE]" />
            <div className="w-1/3 bg-[#FFAB02]" />
            <div className="w-1/3 bg-[#359ADE]/35" />
          </div>
          <div className="flex min-w-0 flex-col gap-4 pt-1 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-full bg-[#359ADE]/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#1f7ec0] dark:text-[#7dc8ff]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#359ADE]" />
                  Tableau de bord
                </span>
                <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[10px] font-semibold text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/[0.08] dark:text-emerald-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Opérationnel
                </span>
              </div>
              <h1 className="mt-3 text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
                Vue d&apos;ensemble de l&apos;activité
              </h1>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Statistiques clés et suivi des performances.
              </p>
            </div>

            <div className="flex w-fit shrink-0 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-white/10 dark:bg-white/[0.03]">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#FFAB02]/15 text-[#c98500] dark:text-[#FFAB02]">
                <FontAwesomeIcon icon={faCalendarDays} />
              </div>
              <div>
                <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Aujourd&apos;hui</p>
                <p className="text-sm font-bold capitalize text-slate-800 dark:text-white">{todayLabel}</p>
              </div>
            </div>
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
          <div className="flex min-w-0 flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div className="min-w-0">
              <div className="mb-2 flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#FFAB02]" />
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#d18c00] dark:text-[#FFAB02]">
                  Vue d&apos;ensemble
                </span>
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">Indicateurs clés</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Les données essentielles de votre activité.</p>
            </div>
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/[0.08] dark:text-emerald-400">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
              Données synchronisées
            </div>
          </div>

          <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {cardComponent.map((card, index) => (
              <Link
                key={card.title || index}
                href={card.path}
                className={`${CARD} group relative flex min-w-0 flex-col overflow-hidden p-4 hover:-translate-y-0.5 hover:border-[#359ADE]/35 hover:shadow-[0_14px_30px_-18px_rgba(53,154,222,0.28)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#359ADE]`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-semibold text-slate-500 dark:text-slate-400">{card.title}</p>
                    <p className="mt-2 text-xl font-extrabold leading-tight tracking-tight text-slate-900 dark:text-white sm:text-[22px]">
                      {formatCardValue(card.title, card.value)}
                    </p>
                    {card.hint && <p className="mt-1 text-[10px] font-medium text-slate-400 dark:text-slate-500">{card.hint}</p>}
                  </div>
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
                    style={{ backgroundColor: card.backgroundColor, boxShadow: `0 8px 18px ${card.backgroundColor}30` }}
                  >
                    <FontAwesomeIcon icon={card.icon} className="text-sm" />
                  </div>
                </div>

                <div className="mt-4 flex items-end justify-between gap-3">
                  <Sparkline data={card.series || []} color={card.backgroundColor} />
                  <span className="shrink-0 text-[10px] font-semibold text-slate-400 transition-colors group-hover:text-[#359ADE]">
                    6 mois
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* RÉSUMÉ OPÉRATIONNEL */}
        <section className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-3">
          <div className={`${CARD} p-5`}>
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Présences aujourd&apos;hui</p>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <FontAwesomeIcon icon={faCircleCheck} />
              </span>
            </div>
            <p className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {numberFormatter.format(quickStats?.todayPresencesCount ?? 0)}
            </p>
            <p className="mt-1.5 text-[11px] text-slate-400">Collaborateurs pointés (à temps / en retard)</p>
          </div>

          <div className={`${CARD} p-5`}>
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Déductions du mois</p>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                <FontAwesomeIcon icon={faCoins} />
              </span>
            </div>
            <p className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              {currencyFormatter.format(gains ?? 0)}
            </p>
            <p className="mt-1.5 text-[11px] capitalize text-slate-400">{monthLabel} · {monthAttendancesCount ?? 0} pointage(s)</p>
          </div>

          <div className={`${CARD} p-5`}>
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Alertes stock</p>
              <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${(quickStats?.lowStockCount ?? 0) > 0 ? "bg-rose-500/10 text-rose-600 dark:text-rose-400" : "bg-slate-100 text-slate-500 dark:bg-white/[0.06] dark:text-slate-400"}`}>
                <FontAwesomeIcon icon={faTriangleExclamation} />
              </span>
            </div>
            <p className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {numberFormatter.format(quickStats?.lowStockCount ?? 0)}
            </p>
            <p className="mt-1.5 text-[11px] text-slate-400">
              {(quickStats?.lowStockCount ?? 0) > 0 ? "Produit(s) sous le seuil minimum" : "Aucune alerte de réapprovisionnement"}
            </p>
          </div>
        </section>

        {/* ACCÈS RAPIDES */}
        <section className={`${CARD} p-5 sm:p-6`}>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#359ADE]">Accès rapides</p>
              <h2 className="mt-1 text-lg font-bold tracking-tight text-slate-900 dark:text-white">Actions fréquentes</h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Accédez directement aux modules les plus utilisés.</p>
            </div>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: "Présences", href: "/dashboard/RH/presences", color: "#1D6FF2" },
              { label: "Collaborateurs", href: "/dashboard/RH/users", color: "#534AB7" },
              { label: "Congés", href: "/dashboard/RH/leave/list", color: "#059669" },
              { label: "Ventes", href: "/dashboard/SALES/orders", color: "#D97706" },
              { label: "Stock", href: "/dashboard/STOCK/products", color: "#0F6E56" },
              { label: "Clients", href: "/dashboard/CRM/clients", color: "#2563EB" },
            ].map((item) => (
              <Link
                key={item.href + item.label}
                href={item.href}
                className="group flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-3 text-left transition-all hover:-translate-y-0.5 hover:border-[#359ADE]/30 hover:bg-white hover:shadow-sm dark:border-white/[0.07] dark:bg-white/[0.02] dark:hover:bg-white/[0.05]"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="truncate text-xs font-semibold text-slate-700 dark:text-slate-200">{item.label}</span>
                </span>
                <FontAwesomeIcon icon={faArrowRight} className="shrink-0 text-[10px] text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-[#359ADE] dark:text-slate-500" />
              </Link>
            ))}
          </div>
        </section>

        {/* ANALYSE ANNUELLE */}
        {hasAdminAccess && (
          <section className="min-w-0 space-y-5">
            <div className={`${CARD} relative min-w-0 overflow-hidden p-5 sm:p-6`}>
              <div aria-hidden className="pointer-events-none absolute -right-12 -top-20 h-48 w-48 rounded-full bg-[#359ADE]/[0.07] blur-2xl" />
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
                      Rapports financiers, métriques de rendement et tendances annuelles.
                    </p>
                  </div>
                </div>
                <div className="flex w-fit shrink-0 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-white/10 dark:bg-white/[0.03]">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FFAB02]/15 text-[#d18c00] dark:text-[#FFAB02]">
                    <FontAwesomeIcon icon={faCalendarDays} />
                  </div>
                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Exercice en cours</p>
                    <p className="text-sm font-extrabold text-slate-800 dark:text-white">{today.getFullYear()}</p>
                  </div>
                </div>
              </div>
            </div>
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
