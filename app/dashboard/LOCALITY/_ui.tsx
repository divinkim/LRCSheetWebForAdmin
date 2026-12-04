"use client";

import type { ReactNode } from "react";
import { useMemo } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowLeft,
  faCalendarDay,
  faInbox,
  faLayerGroup,
  faPen,
  faPlus,
  faRotate,
  faSave,
  faSearch,
  faSpinner,
  faTrash,
} from "@fortawesome/free-solid-svg-icons";
import { cn } from "@/lib/utils";
import { tablesModal } from "@/components/Tables/tablesModal";
import {
  RH_BTN_GHOST,
  RH_BTN_PRIMARY,
  RH_BTN_SECONDARY,
  RH_CARD,
  RH_CONTAINER,
  RH_FIELD_BASE,
  RH_PAGE,
  RH_SEARCH_BASE,
  RH_SELECT_BASE,
  RH_SKELETON,
  RH_TABLE,
  RH_TABLE_HEAD,
  RH_TABLE_ROW,
  RH_TD,
  RH_TH,
  RHActionButton,
  RHAsideStat,
  RHEmptyState,
  RHField,
  RHFormCard,
  RHHero,
  RHNavLink,
  RHPagination,
  RHPill,
  RHSectionTitle,
  RHStatCard,
} from "@/app/dashboard/RH/_ui";
import type { LocalityColumn, LocalityConfig } from "./_config";
import { useLocalityEdit, useLocalityList } from "./_hooks";
import type { LocalityRecord } from "./_hooks";

function formatDate(value: unknown) {
  if (!value) return "—";
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function displayValue(record: LocalityRecord, column: LocalityColumn): ReactNode {
  const raw = record[column.alias];

  if (column.kind === "count") {
    const count = Array.isArray(raw) ? raw.length : Number(raw ?? 0);
    return <RHPill tone={count > 0 ? "blue" : "slate"}>{count}</RHPill>;
  }

  if (column.kind === "date") {
    return <span className="text-slate-500 dark:text-slate-400">{formatDate(raw)}</span>;
  }

  if (column.kind === "related") {
    const label =
      raw?.name ??
      record[`${column.alias}Name`] ??
      record[`${column.alias}Id`] ??
      "—";
    return <span className="text-slate-600 dark:text-slate-300">{String(label)}</span>;
  }

  if (column.kind === "code") {
    return (
      <span className="inline-flex rounded-lg bg-[#FFAB02]/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#d18c00] dark:text-[#FFAB02]">
        {String(raw ?? "—")}
      </span>
    );
  }

  return (
    <span className="font-semibold text-slate-800 dark:text-white">
      {String(raw ?? "—")}
    </span>
  );
}

export function LocalityList({ config }: { config: LocalityConfig }) {
  const {
    records,
    filtered,
    paginated,
    isLoading,
    error,
    search,
    setSearch,
    page,
    setPage,
    maxPage,
    from,
    to,
    total,
    refresh,
    handleDelete,
  } = useLocalityList(config);

  const modal = (tablesModal[0] as any)?.[config.tableKey];
  const monthCount = useMemo(() => {
    const now = new Date();
    return records.filter((record) => {
      if (!record.createdAt) return false;
      const date = new Date(String(record.createdAt));
      return (
        date.getFullYear() === now.getFullYear() &&
        date.getMonth() === now.getMonth()
      );
    }).length;
  }, [records]);

  const actionLinks = useMemo(() => {
    const links = [
      {
        title: `Ajouter ${config.article} ${config.singular}`,
        href: config.newHref,
        icon: faPlus,
      },
      ...(Array.isArray(modal?.links) ? modal.links : []),
    ];

    return links.filter(
      (link: any, index: number, list: any[]) =>
        link?.href &&
        list.findIndex((candidate) => candidate?.href === link.href) === index
    );
  }, [config, modal]);

  return (
    <main className={RH_PAGE}>
      <div className={RH_CONTAINER}>
        <RHHero
          label={config.heroLabel}
          title={modal?.pageTitle ?? config.heroTitle}
          description={config.description}
          icon={config.icon}
          chips={[
            { label: "Localités", icon: config.icon, tone: "blue" },
            {
              label: `${records.length} ${config.plural}`,
              tone: "orange",
            },
          ]}
          aside={
            <RHAsideStat
              label={config.plural}
              value={records.length}
              caption="Total enregistré"
              icon={config.icon}
              loading={isLoading}
            />
          }
        />

        <div className="flex flex-wrap items-center gap-3">
          {actionLinks.map((link: any, index: number) => (
            <RHNavLink
              key={`${link.href}-${index}`}
              href={String(link.href)}
              icon={link.icon ?? faPlus}
            >
              {String(link.title ?? "Ajouter")}
            </RHNavLink>
          ))}
          <RHNavLink href={config.listHref} icon={faLayerGroup}>
            Liste des {config.plural}
          </RHNavLink>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <RHStatCard
            label={`Total ${config.plural}`}
            value={records.length}
            icon={config.icon}
            tone="blue"
            loading={isLoading}
            caption="Éléments enregistrés"
          />
          <RHStatCard
            label="Ce mois-ci"
            value={monthCount}
            icon={faCalendarDay}
            tone="orange"
            loading={isLoading}
            caption="Nouvelles localités créées"
          />
          <RHStatCard
            label="Résultats affichés"
            value={total}
            icon={faLayerGroup}
            tone="emerald"
            loading={isLoading}
            caption={search ? `Recherche : ${search}` : "Aucun filtre actif"}
          />
        </div>

        <div
          className={cn(
            RH_CARD,
            "flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between"
          )}
        >
          <div className="relative w-full max-w-md">
            <FontAwesomeIcon
              icon={faSearch}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-slate-400"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={config.searchPlaceholder}
              className={RH_SEARCH_BASE}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <RHPill tone="slate">{total} résultat(s)</RHPill>
            <button
              type="button"
              onClick={() => void refresh()}
              disabled={isLoading}
              className={RH_BTN_SECONDARY}
            >
              <FontAwesomeIcon icon={faRotate} className="text-xs" />
              Rafraîchir
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300">
            {error}
          </div>
        )}

        <div className={cn(RH_CARD, "overflow-hidden")}>
          <div className="hidden overflow-x-auto lg:block">
            <table className={RH_TABLE}>
              <thead className={RH_TABLE_HEAD}>
                <tr>
                  {config.columns.map((column) => (
                    <th key={column.alias} className={RH_TH}>
                      {column.title}
                    </th>
                  ))}
                  <th className={cn(RH_TH, "text-right")}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, rowIndex) => (
                    <tr key={`skeleton-${rowIndex}`} className={RH_TABLE_ROW}>
                      {config.columns.map((column, columnIndex) => (
                        <td key={column.alias} className={RH_TD}>
                          <div
                            className={cn(
                              RH_SKELETON,
                              "h-4",
                              columnIndex === 0 ? "w-36" : "w-20"
                            )}
                          />
                        </td>
                      ))}
                      <td className={cn(RH_TD, "text-right")}>
                        <div className={cn(RH_SKELETON, "ml-auto h-8 w-20")} />
                      </td>
                    </tr>
                  ))
                ) : paginated.length === 0 ? (
                  <RHEmptyState
                    icon={faInbox}
                    title={`Aucun ${config.singular} trouvé`}
                    description={
                      search
                        ? "Aucun résultat ne correspond à votre recherche."
                        : `Commencez par ajouter ${config.article} ${config.singular}.`
                    }
                    colSpan={config.columns.length + 1}
                    action={
                      <RHNavLink href={config.newHref} icon={faPlus}>
                        Ajouter {config.article} {config.singular}
                      </RHNavLink>
                    }
                  />
                ) : (
                  paginated.map((record, index) => (
                    <tr
                      key={String(record.id ?? index)}
                      className={RH_TABLE_ROW}
                    >
                      {config.columns.map((column) => (
                        <td key={column.alias} className={RH_TD}>
                          {displayValue(record, column)}
                        </td>
                      ))}
                      <td className={cn(RH_TD, "text-right")}>
                        <div className="flex items-center justify-end gap-1">
                          <Link
                            href={config.editHref(String(record.id ?? ""))}
                            title="Modifier"
                            aria-label="Modifier"
                            className={cn(
                              RH_BTN_GHOST,
                              "text-[#359ADE] hover:bg-[#359ADE]/10 dark:text-[#8ccfff]"
                            )}
                          >
                            <FontAwesomeIcon icon={faPen} className="text-sm" />
                          </Link>
                          <RHActionButton
                            icon={faTrash}
                            title="Supprimer"
                            tone="rose"
                            onClick={() => void handleDelete(record)}
                          />
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-white/[0.07] lg:hidden">
            {isLoading ? (
              Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="space-y-3 p-4">
                  <div className={cn(RH_SKELETON, "h-5 w-40")} />
                  <div className={cn(RH_SKELETON, "h-4 w-56")} />
                </div>
              ))
            ) : paginated.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#359ADE]/10 text-[#359ADE] ring-1 ring-[#359ADE]/20 dark:text-[#8ccfff]">
                  <FontAwesomeIcon icon={faInbox} className="text-xl" />
                </div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  Aucun {config.singular} trouvé
                </p>
                <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
                  {search
                    ? "Aucun résultat ne correspond à votre recherche."
                    : `Commencez par ajouter ${config.article} ${config.singular}.`}
                </p>
                <div className="mt-5">
                  <RHNavLink href={config.newHref} icon={faPlus}>
                    Ajouter {config.article} {config.singular}
                  </RHNavLink>
                </div>
              </div>
            ) : (
              paginated.map((record, index) => (
                <div
                  key={String(record.id ?? index)}
                  className="space-y-3 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#359ADE]/10 text-[#359ADE] ring-1 ring-[#359ADE]/20 dark:text-[#8ccfff]">
                        <FontAwesomeIcon icon={config.icon} className="text-sm" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                          {String(record[config.nameAlias] ?? "—")}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Réf. #{String(record.id ?? "—")}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <Link
                        href={config.editHref(String(record.id ?? ""))}
                        title="Modifier"
                        aria-label="Modifier"
                        className={cn(
                          RH_BTN_GHOST,
                          "text-[#359ADE] hover:bg-[#359ADE]/10 dark:text-[#8ccfff]"
                        )}
                      >
                        <FontAwesomeIcon icon={faPen} className="text-sm" />
                      </Link>
                      <RHActionButton
                        icon={faTrash}
                        title="Supprimer"
                        tone="rose"
                        onClick={() => void handleDelete(record)}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {config.columns.slice(1).map((column) => (
                      <div key={column.alias} className="min-w-0">
                        <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                          {column.title}
                        </p>
                        <div className="mt-1 truncate text-xs">
                          {displayValue(record, column)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>

          {!isLoading && total > 0 && (
            <RHPagination
              page={page}
              maxPage={maxPage}
              total={total}
              from={from}
              to={to}
              onPageChange={setPage}
            />
          )}
        </div>
      </div>
    </main>
  );
}

export function LocalityEdit({ config }: { config: LocalityConfig }) {
  const {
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
  } = useLocalityEdit(config);

  const optionsFor = (alias: string) =>
    dynamicArrayData.find((item) => item.alias === alias)?.arrayData ?? [];

  return (
    <main className={RH_PAGE}>
      <div className={RH_CONTAINER}>
        <RHHero
          label={`${config.heroLabel} · Modification`}
          title={`Modifier ${config.article} ${config.singular}`}
          description={`Mettez à jour les informations ${config.article === "une" ? "de la" : "du"} ${config.singular} sélectionné.`}
          icon={config.icon}
          chips={[
            { label: config.plural, icon: config.icon, tone: "blue" },
            { label: `Réf. #${id ?? "—"}`, tone: "orange" },
          ]}
          aside={
            <RHAsideStat
              label="Identifiant"
              value={id ?? "—"}
              caption="Référence unique"
              icon={config.icon}
              loading={isFetching}
            />
          }
        />

        <div className="flex flex-wrap items-center gap-3">
          <RHNavLink href={config.listHref} icon={faArrowLeft}>
            Retour à la liste
          </RHNavLink>
          <RHNavLink href={config.newHref} icon={faPlus}>
            Ajouter {config.article} {config.singular}
          </RHNavLink>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300">
            {error}
          </div>
        )}

        <RHFormCard
          title={
            form?.updateTitleForm ??
            `Formulaire de modification d'${config.article === "une" ? "une" : "un"} ${config.singular}`
          }
          icon={config.icon}
          footer={
            <button
              type="button"
              onClick={() => void handleSubmit()}
              disabled={isLoading || isFetching}
              className={RH_BTN_PRIMARY}
            >
              {isLoading ? (
                <>
                  <FontAwesomeIcon icon={faSpinner} spin className="text-sm" />
                  Enregistrement...
                </>
              ) : (
                <>
                  <FontAwesomeIcon icon={faSave} className="text-sm" />
                  Enregistrer les modifications
                </>
              )}
            </button>
          }
        >
          {isFetching ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="space-y-2">
                  <div className={cn(RH_SKELETON, "h-4 w-28")} />
                  <div className={cn(RH_SKELETON, "h-12 w-full")} />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {fields.map((field) => (
                <RHField
                  key={field.alias}
                  label={field.label}
                  required={field.requireField}
                  spanFull={field.type === "textarea"}
                >
                  {field.selectedInput ? (
                    <select
                      value={String(inputs[field.alias] ?? "")}
                      onChange={(event) => {
                        const value = event.target.value;
                        updateField(
                          field.alias,
                          field.type === "number"
                            ? value
                              ? Number(value)
                              : null
                            : value
                        );
                      }}
                      className={RH_SELECT_BASE}
                    >
                      <option value="">{field.placeholder}</option>
                      {optionsFor(field.alias).map((option) => (
                        <option key={String(option.value)} value={option.value}>
                          {option.title}
                        </option>
                      ))}
                    </select>
                  ) : field.type === "textarea" ? (
                    <textarea
                      rows={4}
                      value={String(inputs[field.alias] ?? "")}
                      placeholder={field.placeholder}
                      onChange={(event) =>
                        updateField(field.alias, event.target.value)
                      }
                      className={cn(RH_FIELD_BASE, "resize-y")}
                    />
                  ) : (
                    <input
                      type={field.type}
                      value={String(inputs[field.alias] ?? "")}
                      placeholder={field.placeholder}
                      onChange={(event) =>
                        updateField(field.alias, event.target.value)
                      }
                      className={RH_FIELD_BASE}
                    />
                  )}
                </RHField>
              ))}
            </div>
          )}
        </RHFormCard>

        <RHSectionTitle
          eyebrow="Aide"
          title="Informations de modification"
          subtitle="Les champs marqués d'un astérisque sont obligatoires. Les listes déroulantes se filtrent automatiquement selon le pays et la ville sélectionnés."
        />
      </div>
    </main>
  );
}
