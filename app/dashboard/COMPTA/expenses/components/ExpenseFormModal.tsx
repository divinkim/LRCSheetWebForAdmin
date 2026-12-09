"use client";

import { useMemo, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCalculator,
  faCircleExclamation,
  faFloppyDisk,
  faTimes,
} from "@fortawesome/free-solid-svg-icons";
import { ClipLoader } from "react-spinners";

import { cn } from "@/lib/utils";
import SearchableSelect from "@/components/SearchAbaleSelect";
import {
  RH_BTN_PRIMARY,
  RH_BTN_SECONDARY,
  RH_CARD,
  RH_FIELD_BASE,
  RHField,
} from "@/app/dashboard/ADMIN/_ui";
import type {
  Enterprise,
  Expense,
  ExpenseDto,
  ExpensePaymentMethod,
  ExpenseStatus,
} from "@/types/global";
import {
  EXPENSE_CATEGORIES,
  EXPENSE_PAYMENT_METHODS,
  EXPENSE_STATUSES,
} from "../hook";

type ExpenseFormState = {
  label: string;
  category: string;
  amount: string;
  date: string;
  paymentMethod: ExpensePaymentMethod;
  status: ExpenseStatus;
  supplier: string;
  reference: string;
  note: string;
  EnterpriseId: string;
};

type ExpenseFormModalProps = {
  mode: "create" | "edit";
  entry?: Expense | null;
  enterprises: Enterprise[];
  isPlatformAdmin: boolean;
  isSaving?: boolean;
  defaultEnterpriseId: number | null;
  onClose: () => void;
  onSubmit: (draft: ExpenseDto, expenseId?: number) => void;
};

const buildInitialState = (
  entry: Expense | null | undefined,
  enterprises: Enterprise[],
  defaultEnterpriseId: number | null
): ExpenseFormState => {
  if (entry) {
    return {
      label: entry.label,
      category: entry.category,
      amount: String(entry.amount),
      date: String(entry.date).slice(0, 10),
      paymentMethod: entry.paymentMethod,
      status: entry.status,
      supplier: entry.supplier ?? "",
      reference: entry.reference ?? "",
      note: entry.note ?? "",
      EnterpriseId: String(entry.EnterpriseId),
    };
  }

  const fallbackEnterpriseId = defaultEnterpriseId ?? enterprises[0]?.id ?? null;

  return {
    label: "",
    category: "OTHER",
    amount: "",
    date: new Date().toISOString().slice(0, 10),
    paymentMethod: "CASH",
    status: "PAID",
    supplier: "",
    reference: "",
    note: "",
    EnterpriseId: fallbackEnterpriseId ? String(fallbackEnterpriseId) : "",
  };
};

export function ExpenseFormModal({
  mode,
  entry,
  enterprises,
  isPlatformAdmin,
  isSaving = false,
  defaultEnterpriseId,
  onClose,
  onSubmit,
}: ExpenseFormModalProps) {
  const [form, setForm] = useState<ExpenseFormState>(() =>
    buildInitialState(entry, enterprises, defaultEnterpriseId)
  );
  const [errors, setErrors] = useState<string[]>([]);

  const enterpriseOptions = useMemo(() => {
    const options = enterprises.map((enterprise) => ({
      value: enterprise.id,
      title: enterprise.name,
    }));

    if (
      form.EnterpriseId &&
      !enterprises.some((enterprise) => String(enterprise.id) === form.EnterpriseId)
    ) {
      options.unshift({
        value: Number(form.EnterpriseId),
        title: `Entreprise #${form.EnterpriseId}`,
      });
    }

    return options;
  }, [enterprises, form.EnterpriseId]);

  const categoryOptions = useMemo(
    () => EXPENSE_CATEGORIES.map((category) => ({ value: category.value, title: category.label })),
    []
  );
  const paymentMethodOptions = useMemo(
    () => EXPENSE_PAYMENT_METHODS.map((method) => ({ value: method.value, title: method.label })),
    []
  );
  const statusOptions = useMemo(
    () => EXPENSE_STATUSES.map((status) => ({ value: status.value, title: status.label })),
    []
  );

  const updateField = <K extends keyof ExpenseFormState>(
    key: K,
    value: ExpenseFormState[K]
  ) => {
    setForm((previous) => ({ ...previous, [key]: value }));
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const validationErrors: string[] = [];
    if (!form.label.trim()) validationErrors.push("Le libellé de la dépense est obligatoire.");
    if (!form.category) validationErrors.push("La catégorie est obligatoire.");
    if (!form.date) validationErrors.push("La date de la dépense est obligatoire.");
    if (!Number.isFinite(Number(form.amount)) || Number(form.amount) <= 0) {
      validationErrors.push("Le montant doit être supérieur à zéro.");
    }
    if (!form.EnterpriseId) validationErrors.push("L'entreprise est obligatoire.");

    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors([]);
    onSubmit(
      {
        label: form.label.trim(),
        category: form.category,
        amount: Number(form.amount),
        date: form.date,
        paymentMethod: form.paymentMethod,
        status: form.status,
        supplier: form.supplier.trim(),
        reference: form.reference.trim(),
        note: form.note.trim(),
        EnterpriseId: Number(form.EnterpriseId) || null,
      },
      mode === "edit" ? entry?.id : undefined
    );
  };

  const title = mode === "edit" ? "Modifier la dépense" : "Nouvelle dépense";
  const description =
    mode === "edit"
      ? "Mettez à jour les informations de cette écriture."
      : "Enregistrez une nouvelle écriture dans le journal des dépenses.";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-slate-950/50 p-2 backdrop-blur-sm sm:p-4">
      <div
        className={cn(
          RH_CARD,
          "flex max-h-[96dvh] w-full max-w-3xl min-w-0 flex-col overflow-hidden shadow-2xl"
        )}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="flex h-1 w-full shrink-0">
          <div className="w-1/3 bg-[#359ADE]" />
          <div className="w-1/3 bg-[#FFAB02]" />
          <div className="w-1/3 bg-[#359ADE]/40" />
        </div>

        <div className="shrink-0 bg-[#10243E] px-4 py-4 sm:px-7 sm:py-5">
          <div className="flex min-w-0 items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFAB02] text-[#10243E] shadow-lg shadow-[#FFAB02]/20 sm:h-12 sm:w-12">
                <FontAwesomeIcon icon={faCalculator} className="text-lg" />
              </div>
              <div className="min-w-0">
                <h2 className="break-words text-base font-bold text-white sm:text-xl">{title}</h2>
                <p className="mt-1 text-xs text-slate-300/75 sm:text-sm">{description}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer la fenêtre"
              title="Fermer"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/10 text-white transition hover:bg-white/20 sm:h-10 sm:w-10"
            >
              <FontAwesomeIcon icon={faTimes} />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="px-4 py-5 sm:px-7">
            {errors.length > 0 && (
              <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300">
                <p className="mb-1 flex items-center gap-2 font-bold">
                  <FontAwesomeIcon icon={faCircleExclamation} />
                  Veuillez corriger les champs suivants
                </p>
                <ul className="list-disc space-y-0.5 pl-6">
                  {errors.map((error) => (
                    <li key={error}>{error}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <RHField label="Libellé de la dépense" required spanFull>
                <input
                  type="text"
                  value={form.label}
                  onChange={(event) => updateField("label", event.target.value)}
                  placeholder="Ex : Achat de fournitures de bureau"
                  className={RH_FIELD_BASE}
                  autoFocus
                />
              </RHField>

              <RHField label="Catégorie" required>
                <SearchableSelect
                  value={form.category}
                  options={categoryOptions}
                  onChange={(value) => updateField("category", String(value))}
                  placeholder="Sélectionner une catégorie"
                  searchPlaceholder="Rechercher une catégorie..."
                  className="h-11 py-0"
                />
              </RHField>

              <RHField label="Montant" required>
                <input
                  type="number"
                  min="0"
                  step="1"
                  inputMode="decimal"
                  value={form.amount}
                  onChange={(event) => updateField("amount", event.target.value)}
                  placeholder="0"
                  className={RH_FIELD_BASE}
                />
              </RHField>

              <RHField label="Date de la dépense" required>
                <input
                  type="date"
                  value={form.date}
                  onChange={(event) => updateField("date", event.target.value)}
                  className={RH_FIELD_BASE}
                />
              </RHField>

              <RHField label="Mode de paiement" required>
                <SearchableSelect
                  value={form.paymentMethod}
                  options={paymentMethodOptions}
                  onChange={(value) => updateField("paymentMethod", value as ExpensePaymentMethod)}
                  placeholder="Sélectionner un mode de paiement"
                  searchPlaceholder="Rechercher un mode..."
                  className="h-11 py-0"
                />
              </RHField>

              <RHField label="Statut" required>
                <SearchableSelect
                  value={form.status}
                  options={statusOptions}
                  onChange={(value) => updateField("status", value as ExpenseStatus)}
                  placeholder="Sélectionner un statut"
                  searchPlaceholder="Rechercher un statut..."
                  className="h-11 py-0"
                />
              </RHField>

              <RHField
                label="Entreprise"
                required
                hint={
                  isPlatformAdmin
                    ? "Sélectionnez l'entreprise à laquelle rattacher la dépense."
                    : "La dépense est rattachée à votre entreprise."
                }
              >
                <SearchableSelect
                  value={form.EnterpriseId}
                  options={enterpriseOptions}
                  onChange={(value) => updateField("EnterpriseId", String(value))}
                  placeholder="Sélectionner une entreprise"
                  searchPlaceholder="Rechercher une entreprise..."
                  className="h-11 py-0"
                />
              </RHField>

              <RHField label="Fournisseur / Bénéficiaire">
                <input
                  type="text"
                  value={form.supplier}
                  onChange={(event) => updateField("supplier", event.target.value)}
                  placeholder="Nom du fournisseur ou du bénéficiaire"
                  className={RH_FIELD_BASE}
                />
              </RHField>

              <RHField label="N° de pièce / Référence">
                <input
                  type="text"
                  value={form.reference}
                  onChange={(event) => updateField("reference", event.target.value)}
                  placeholder="Ex : FACT-2026-001"
                  className={RH_FIELD_BASE}
                />
              </RHField>

              <RHField label="Observation" spanFull>
                <textarea
                  rows={3}
                  value={form.note}
                  onChange={(event) => updateField("note", event.target.value)}
                  placeholder="Précisions complémentaires sur la dépense..."
                  className={RH_FIELD_BASE}
                />
              </RHField>
            </div>
          </div>

          <div className="sticky bottom-0 flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 bg-white/95 px-4 py-4 backdrop-blur sm:px-7 dark:border-white/[0.07] dark:bg-[#101d32]/95">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className={RH_BTN_SECONDARY}
            >
              <FontAwesomeIcon icon={faTimes} />
              Annuler
            </button>
            <button type="submit" disabled={isSaving} className={RH_BTN_PRIMARY}>
              {isSaving ? (
                <ClipLoader color="#ffffff" size={16} />
              ) : (
                <FontAwesomeIcon icon={faFloppyDisk} />
              )}
              {mode === "edit" ? "Enregistrer les modifications" : "Enregistrer la dépense"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
