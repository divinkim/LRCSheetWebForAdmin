"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faChevronLeft,
  faChevronRight,
} from "@fortawesome/free-solid-svg-icons";
import type { IconDefinition } from "@fortawesome/free-solid-svg-icons";
import { cn } from "@/lib/utils";

export const RH_BLUE = "#359ADE";
export const RH_ORANGE = "#FFAB02";
export const RH_NAVY = "#10243E";

export type RHTone = "blue" | "orange" | "emerald" | "rose" | "slate" | "amber";

const TONES: Record<RHTone, { text: string; bg: string; ring: string; dot: string; bar: string }> = {
  blue: {
    text: "text-[#359ADE] dark:text-[#8ccfff]",
    bg: "bg-[#359ADE]/10",
    ring: "ring-[#359ADE]/15 border-[#359ADE]/20",
    dot: "bg-[#359ADE]",
    bar: "bg-[#359ADE]",
  },
  orange: {
    text: "text-[#d18c00] dark:text-[#FFAB02]",
    bg: "bg-[#FFAB02]/10",
    ring: "ring-[#FFAB02]/20 border-[#FFAB02]/25",
    dot: "bg-[#FFAB02]",
    bar: "bg-[#FFAB02]",
  },
  emerald: {
    text: "text-emerald-600 dark:text-emerald-400",
    bg: "bg-emerald-500/10",
    ring: "ring-emerald-500/20 border-emerald-500/20",
    dot: "bg-emerald-500",
    bar: "bg-emerald-500",
  },
  rose: {
    text: "text-rose-600 dark:text-rose-400",
    bg: "bg-rose-500/10",
    ring: "ring-rose-500/20 border-rose-500/20",
    dot: "bg-rose-500",
    bar: "bg-rose-500",
  },
  amber: {
    text: "text-amber-600 dark:text-amber-400",
    bg: "bg-amber-500/10",
    ring: "ring-amber-500/20 border-amber-500/20",
    dot: "bg-amber-500",
    bar: "bg-amber-500",
  },
  slate: {
    text: "text-slate-600 dark:text-slate-300",
    bg: "bg-slate-500/10",
    ring: "ring-slate-500/20 border-slate-500/20",
    dot: "bg-slate-400",
    bar: "bg-slate-400",
  },
};

export const RH_PAGE =
  "relative min-h-screen w-full overflow-x-clip bg-[#f3f6fa] px-3 py-5 text-slate-800 transition-colors duration-300 sm:px-5 sm:py-7 lg:px-8 dark:bg-[#091525] dark:text-slate-100";

export const RH_CONTAINER = "relative mx-auto w-full max-w-[1500px] min-w-0 space-y-7";
export const RH_SECTION = "space-y-4";

export const RH_CARD =
  "min-w-0 rounded-2xl border border-slate-200/80 bg-white shadow-[0_4px_20px_rgba(15,35,60,0.045)] dark:border-white/[0.07] dark:bg-[#101d32]";

export const RH_FIELD_BASE =
  "w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm font-medium text-slate-800 shadow-sm outline-none transition-all placeholder:text-slate-400 hover:border-[#359ADE]/40 focus:border-[#359ADE] focus:bg-white focus:ring-4 focus:ring-[#359ADE]/10 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-100 dark:placeholder:text-slate-500 dark:hover:border-[#359ADE]/30 dark:focus:bg-[#101d32]";

export const RH_FILE_FIELD =
  "cursor-pointer file:mr-4 file:cursor-pointer file:rounded-lg file:border-0 file:bg-[#359ADE]/10 file:px-3 file:py-1 file:text-sm file:font-semibold file:text-[#359ADE] hover:file:bg-[#359ADE]/20 dark:file:bg-[#359ADE]/20 dark:file:text-[#8ccfff]";

export const RH_SEARCH_BASE =
  "h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-10 text-sm text-slate-800 outline-none transition-all placeholder:text-slate-400 hover:border-[#359ADE]/40 focus:border-[#359ADE] focus:bg-white focus:ring-4 focus:ring-[#359ADE]/10 dark:border-white/10 dark:bg-white/[0.03] dark:text-white dark:placeholder:text-slate-500 dark:focus:bg-[#101d32]";

export const RH_SELECT_BASE =
  "h-11 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-8 text-sm font-medium text-slate-700 outline-none transition-all hover:border-[#359ADE]/40 focus:border-[#359ADE] focus:ring-4 focus:ring-[#359ADE]/10 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-200";

export const RH_BTN_PRIMARY =
  "inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#359ADE] px-4 text-xs font-bold text-white shadow-md shadow-[#359ADE]/20 transition-all hover:bg-[#2387c8] hover:shadow-lg active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100";

export const RH_BTN_SECONDARY =
  "inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-600 shadow-sm transition-all hover:border-[#359ADE]/40 hover:bg-[#359ADE]/5 hover:text-[#359ADE] disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-[#359ADE]/10";

export const RH_BTN_GHOST =
  "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-all duration-200 hover:bg-[#359ADE]/10 active:scale-95";

export const RH_TH =
  "px-4 py-4 text-[10px] font-bold uppercase tracking-[0.13em] text-slate-500 dark:text-slate-400";

export const RH_TD = "px-4 py-3.5 text-sm";

export const RH_TABLE =
  "w-full min-w-[900px] border-separate border-spacing-0 text-left text-sm text-slate-600 dark:text-slate-300";

export const RH_TABLE_HEAD =
  "sticky top-0 z-10 bg-[#f8fafc] text-[10px] font-bold uppercase tracking-[0.13em] text-slate-500 dark:bg-[#16233a] dark:text-slate-400";

export const RH_TABLE_ROW =
  "transition-colors hover:bg-[#359ADE]/[0.035] dark:hover:bg-white/[0.03]";

export const RH_SKELETON = "animate-pulse rounded-lg bg-slate-200 dark:bg-white/[0.07]";

export function RHHero({
  label,
  title,
  description,
  icon,
  chips,
  aside,
}: {
  label?: string;
  title: string;
  description?: string;
  icon?: IconDefinition;
  chips?: { label: string; icon?: IconDefinition; tone?: RHTone }[];
  aside?: ReactNode;
}) {
  return (
    <section className="relative isolate overflow-hidden rounded-[24px] bg-[#10243E] shadow-[0_20px_55px_-25px_rgba(16,36,62,0.45)]">
      <div aria-hidden className="pointer-events-none absolute -right-20 -top-32 h-[350px] w-[350px] rounded-full border border-white/[0.07]" />
      <div aria-hidden className="pointer-events-none absolute -bottom-36 right-24 h-72 w-72 rounded-full bg-[#359ADE]/20 blur-[90px]" />
      <div aria-hidden className="pointer-events-none absolute -left-24 -bottom-40 h-72 w-72 rounded-full bg-[#FFAB02]/10 blur-[80px]" />

      <div className="relative flex min-w-0 flex-col justify-between gap-6 p-5 sm:p-7 lg:flex-row lg:items-center lg:p-9">
        <div className="min-w-0">
          {chips && chips.length > 0 && (
            <div className="mb-5 flex flex-wrap items-center gap-2">
              {chips.map((chip, index) => {
                const tone = chip.tone ?? (index === 0 ? "blue" : "orange");
                const style = TONES[tone];
                return (
                  <span
                    key={`${chip.label}-${index}`}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider",
                      tone === "blue"
                        ? "border-[#359ADE]/30 bg-[#359ADE]/10 text-[#8ccfff]"
                        : tone === "orange"
                          ? "border-[#FFAB02]/25 bg-[#FFAB02]/10 text-[#FFD27A]"
                          : cn(style.ring, style.bg, style.text)
                    )}
                  >
                    {chip.icon && <FontAwesomeIcon icon={chip.icon} />}
                    {chip.label}
                  </span>
                );
              })}
            </div>
          )}

          {label && (
            <p className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.22em] text-[#FFAB02]">
              {icon && <FontAwesomeIcon icon={icon} />}
              {label}
            </p>
          )}

          <h1 className="break-words text-2xl font-bold tracking-tight text-white sm:text-3xl lg:text-4xl">
            {title}
            <span className="text-[#FFAB02]">.</span>
          </h1>

          {description && (
            <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-300/75">
              {description}
            </p>
          )}
        </div>

        {aside && (
          <div className="flex shrink-0 items-stretch gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-md sm:min-w-[210px]">
            {aside}
          </div>
        )}
      </div>

      <div className="flex h-1 w-full">
        <div className="w-1/3 bg-[#359ADE]" />
        <div className="w-1/3 bg-[#FFAB02]" />
        <div className="w-1/3 bg-[#359ADE]/40" />
      </div>
    </section>
  );
}

export function RHAsideStat({
  label,
  value,
  caption,
  icon,
  loading,
}: {
  label: string;
  value: number | string;
  caption?: string;
  icon: IconDefinition;
  loading?: boolean;
}) {
  const displayValue =
    typeof value === "number" ? new Intl.NumberFormat("fr-FR").format(value) : value;

  return (
    <>
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FFAB02] text-[#10243E]">
        <FontAwesomeIcon icon={icon} className="text-lg" />
      </div>
      <div>
        <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
        <p className="mt-1 text-2xl font-extrabold text-white">{loading ? "..." : displayValue}</p>
        {caption && <p className="text-[10px] text-slate-400">{caption}</p>}
      </div>
    </>
  );
}

export function RHSectionTitle({
  eyebrow,
  title,
  subtitle,
  aside,
  tone = "blue",
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  aside?: ReactNode;
  tone?: RHTone;
}) {
  const style = TONES[tone];
  return (
    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
      <div className="min-w-0">
        {eyebrow && (
          <p className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#359ADE] dark:text-[#8ccfff]">
            <span className={cn("h-1.5 w-1.5 rounded-full", style.dot)} />
            {eyebrow}
          </p>
        )}
        <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
        )}
      </div>
      {aside}
    </div>
  );
}

export function RHStatCard({
  label,
  value,
  icon,
  tone = "blue",
  loading,
  caption,
}: {
  label: string;
  value: number;
  icon: IconDefinition;
  tone?: RHTone;
  loading?: boolean;
  caption?: string;
}) {
  const style = TONES[tone];
  return (
    <div className={cn(RH_CARD, "group relative min-w-0 overflow-hidden p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg")}>
      <div className={cn("absolute left-0 top-0 h-full w-[3px]", style.bar)} />
      <div className="flex min-w-0 items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">
            {label}
          </p>
          {loading ? (
            <div className={cn("mt-3 h-8 w-16", RH_SKELETON)} />
          ) : (
            <p className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {value.toLocaleString("fr-FR")}
            </p>
          )}
          {caption && <p className="mt-2 text-[11px] text-slate-400">{caption}</p>}
        </div>
        <div className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border ring-1 transition-transform duration-300 group-hover:scale-110", style.bg, style.text, style.ring)}>
          <FontAwesomeIcon icon={icon} className="text-lg" />
        </div>
      </div>
    </div>
  );
}

export function RHPill({
  tone = "blue",
  dot = false,
  children,
  className,
}: {
  tone?: RHTone;
  dot?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const style = TONES[tone];
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-[10px] font-bold", style.bg, style.text, style.ring, className)}>
      {dot && <span className={cn("h-1.5 w-1.5 rounded-full", style.dot)} />}
      {children}
    </span>
  );
}

export function RHField({
  label,
  required,
  hint,
  children,
  className,
  spanFull,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  children: ReactNode;
  className?: string;
  spanFull?: boolean;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-2", spanFull && "md:col-span-2", className)}>
      <label className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
        {required && <span className="mr-1 font-bold text-[#d18c00] dark:text-[#FFAB02]">*</span>}
        {label}
      </label>
      {children}
      {hint && <p className="text-[11px] text-slate-400">{hint}</p>}
    </div>
  );
}

export function RHEmptyState({
  icon,
  title,
  description,
  action,
  colSpan = 7,
}: {
  icon: IconDefinition;
  title: string;
  description?: string;
  action?: ReactNode;
  colSpan?: number;
}) {
  return (
    <tr>
      <td colSpan={colSpan}>
        <div className="flex flex-col items-center justify-center px-4 py-14 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#359ADE]/10 text-[#359ADE] ring-1 ring-[#359ADE]/20 dark:text-[#8ccfff]">
            <FontAwesomeIcon icon={icon} className="text-xl" />
          </div>
          <p className="text-sm font-bold text-slate-900 dark:text-white">{title}</p>
          {description && <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">{description}</p>}
          {action && <div className="mt-5">{action}</div>}
        </div>
      </td>
    </tr>
  );
}

export function RHActionButton({
  icon,
  title,
  onClick,
  tone = "blue",
  disabled = false,
}: {
  icon: IconDefinition;
  title: string;
  onClick: () => void;
  tone?: RHTone;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        RH_BTN_GHOST,
        TONES[tone].text,
        "hover:bg-slate-100 dark:hover:bg-white/10",
        disabled && "pointer-events-none opacity-40"
      )}
    >
      <FontAwesomeIcon icon={icon} className="text-sm" />
    </button>
  );
}

export function RHNavLink({
  href,
  icon,
  children,
  hidden,
}: {
  href: string;
  icon: IconDefinition;
  children: ReactNode;
  hidden?: boolean;
}) {
  if (hidden) return null;
  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition-all duration-200 hover:border-[#359ADE]/40 hover:bg-[#359ADE]/5 hover:text-[#359ADE] active:scale-95 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-200 dark:hover:bg-[#359ADE]/10 dark:hover:text-white"
    >
      <FontAwesomeIcon icon={icon} className="text-sm text-[#359ADE] dark:text-[#8ccfff]" />
      <span>{children}</span>
    </Link>
  );
}

export function RHFormCard({
  title,
  icon,
  children,
  footer,
  requiredHint = true,
  className,
}: {
  title: string;
  icon?: IconDefinition;
  children: ReactNode;
  footer?: ReactNode;
  requiredHint?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("overflow-visible rounded-2xl border border-slate-200/80 bg-white shadow-[0_4px_20px_rgba(15,35,60,0.045)] transition-all dark:border-white/[0.07] dark:bg-[#101d32]", className)}>
      <div className="h-0.5 bg-gradient-to-r from-[#359ADE] via-[#359ADE]/70 to-[#FFAB02]" />
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-5 dark:border-white/[0.07]">
        <div className="flex items-center gap-2.5">
          {icon && (
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#359ADE]/10 text-[#359ADE] ring-1 ring-inset ring-[#359ADE]/20 dark:text-[#8ccfff]">
              <FontAwesomeIcon icon={icon} className="text-sm" />
            </div>
          )}
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h2>
        </div>
        {requiredHint && (
          <p className="flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-500 dark:bg-white/[0.05] dark:text-slate-400">
            <span className="font-bold text-[#d18c00] dark:text-[#FFAB02]">*</span> Champs obligatoires
          </p>
        )}
      </div>
      <div className="p-6 sm:p-8">
        {children}
        {footer && (
          <div className="mt-8 flex justify-end border-t border-slate-200 pt-6 dark:border-white/[0.07]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function RHPagination({
  page,
  maxPage,
  total,
  from,
  to,
  onPageChange,
}: {
  page: number;
  maxPage: number;
  total: number;
  from?: number;
  to?: number;
  onPageChange: (page: number) => void;
}) {
  const start = from ?? (total === 0 ? 0 : (page - 1) * Math.max(1, to ? to - (from ?? 1) + 1 : 10) + 1);
  const end = to ?? Math.min(page * 10, total);
  return (
    <div className="flex shrink-0 flex-col gap-3 border-t border-slate-200/80 bg-[#f8fafc]/60 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-white/[0.07] dark:bg-white/[0.02]">
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Affichage de <span className="font-bold text-slate-900 dark:text-white">{start}</span> à{" "}
        <span className="font-bold text-slate-900 dark:text-white">{end}</span> sur{" "}
        <span className="font-bold text-slate-900 dark:text-white">{total}</span> élément(s)
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page === 1}
          className={RH_BTN_SECONDARY}
        >
          <FontAwesomeIcon icon={faChevronLeft} className="text-xs" />
          Précédent
        </button>
        <span className="inline-flex h-11 min-w-11 items-center justify-center rounded-xl bg-[#359ADE] px-3 text-xs font-bold text-white shadow-md shadow-[#359ADE]/20">
          {page} / {maxPage}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(Math.min(maxPage, page + 1))}
          disabled={page === maxPage}
          className={RH_BTN_SECONDARY}
        >
          Suivant
          <FontAwesomeIcon icon={faChevronRight} className="text-xs" />
        </button>
      </div>
    </div>
  );
}


export function RHPageLoading({ label = "Chargement..." }: { label?: string }) {
  return (
    <main className={RH_PAGE}>
      <div className="mx-auto flex min-h-[50vh] w-full max-w-[1500px] items-center justify-center">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-[#359ADE]/20 border-t-[#359ADE]" />
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
        </div>
      </div>
    </main>
  );
}
