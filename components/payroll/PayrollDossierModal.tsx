"use client";

import { useMemo, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBalanceScale,
  faCalculator,
  faCircleExclamation,
  faLock,
  faPlus,
  faSpinner,
  faTrash,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";

import { RHField, RH_FIELD_BASE, RH_BTN_PRIMARY, RH_BTN_SECONDARY, RH_CARD } from "@/app/dashboard/RH/_ui";
import { useToast } from "@/components/toast";
import PayrollBreakdownPanel from "@/components/payroll/PayrollBreakdownPanel";
import { computePayrollBreakdown } from "@/lib/payroll-calculation";
import { PAYROLL_EXCEPTION_LABELS, PAYROLL_ROUNDING_LABELS } from "@/lib/payroll-regulatory";
import {
  PAYROLL_CLASSIFICATION_OPTIONS,
  PAYROLL_CONTRACT_KIND_OPTIONS,
  PAYROLL_PAYMENT_METHOD_OPTIONS,
  PAYROLL_RESIDENCE_STATUS_OPTIONS,
  PAYROLL_TAX_SITUATION_OPTIONS,
  computePayrollCharges,
  createEmptyPayrollInput,
  formatPayrollAmount,
  normalizePayrollInput,
  validatePayrollInput,
} from "@/lib/payroll";
import type { User } from "@/types/global";
import type {
  PayrollAccess,
  PayrollAdjustment,
  PayrollDossier,
  PayrollDossierInput,
  PayrollException,
  PayrollExceptionCode,
  PayrollMonthVariable,
  PayrollRemuneration,
} from "@/types/payroll";
import { Api, APIUrl, providers } from "@/index";

type Props = {
  user: User;
  dossier: PayrollDossier | null;
  access: PayrollAccess;
  approvedVariables?: PayrollMonthVariable[];
  onClose: () => void;
  onSaved: (dossier: PayrollDossier) => void;
};

const sectionClass = "space-y-4 rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 dark:border-white/[0.07] dark:bg-white/[0.02]";
const sectionTitle = "flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#359ADE] dark:text-[#8ccfff]";
const errorClass = "mt-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400";

export default function PayrollDossierModal({ user, dossier, access, approvedVariables, onClose, onSaved }: Props) {
  const toast = useToast();
  const [form, setForm] = useState<PayrollDossierInput>(() => {
    const empty = createEmptyPayrollInput(user.id, user.EnterpriseId ?? null);
    if (!dossier) {
      return {
        ...empty,
        residenceCity: user.City?.name ?? "",
        residenceCountry: user.Country?.name ?? "",
        remuneration: {
          ...empty.remuneration,
          baseSalary: Number(user.Salary?.grossSalary ?? user.Salary?.netSalary ?? 0) || 0,
        },
      };
    }
    return normalizePayrollInput(dossier);
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [showBreakdown, setShowBreakdown] = useState(false);

  const readOnly = !access.canEdit;
  const activeVariables = useMemo(
    () => approvedVariables?.find((variable) => variable.UserId === user.id) ?? null,
    [approvedVariables, user.id]
  );
  const charges = useMemo(
    () => computePayrollCharges(form.remuneration, activeVariables),
    [form.remuneration, activeVariables]
  );
  const breakdown = useMemo(
    () => computePayrollBreakdown(form.remuneration, activeVariables),
    [form.remuneration, activeVariables]
  );

  const setField = <K extends keyof PayrollDossierInput>(key: K, value: PayrollDossierInput[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key as string]) return prev;
      const next = { ...prev };
      delete next[key as string];
      return next;
    });
  };

  const setRemuneration = <K extends keyof PayrollRemuneration>(key: K, value: number) => {
    setForm((prev) => ({
      ...prev,
      remuneration: { ...prev.remuneration, [key]: value },
    }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const setRemunerationText = <K extends keyof PayrollRemuneration>(key: K, value: string) => {
    setForm((prev) => ({ ...prev, remuneration: { ...prev.remuneration, [key]: value } }));
  };

  const updateAdjustment = (id: string, patch: Partial<PayrollAdjustment>) => {
    setForm((prev) => ({
      ...prev,
      remuneration: {
        ...prev.remuneration,
        adjustments: prev.remuneration.adjustments.map((item) =>
          item.id === id ? { ...item, ...patch } : item
        ),
      },
    }));
  };

  const addAdjustment = () => {
    const id = `ADJ-${Date.now()}`;
    setForm((prev) => ({
      ...prev,
      remuneration: {
        ...prev.remuneration,
        adjustments: [
          ...prev.remuneration.adjustments,
          { id, label: "Régularisation", side: "EMPLOYEE", amount: 0, reason: "" },
        ],
      },
    }));
  };

  const removeAdjustment = (id: string) => {
    setForm((prev) => ({
      ...prev,
      remuneration: {
        ...prev.remuneration,
        adjustments: prev.remuneration.adjustments.filter((item) => item.id !== id),
      },
    }));
  };

  const toggleException = (code: PayrollExceptionCode) => {
    setForm((prev) => {
      const existing = prev.remuneration.exceptions.find((item) => item.code === code);
      const exceptions: PayrollException[] = existing
        ? prev.remuneration.exceptions.map((item) =>
          item.code === code ? { ...item, active: !item.active } : item
        )
        : [...prev.remuneration.exceptions, { code, reason: "", active: true }];
      return { ...prev, remuneration: { ...prev.remuneration, exceptions } };
    });
  };

  const updateException = (code: PayrollExceptionCode, patch: Partial<PayrollException>) => {
    setForm((prev) => ({
      ...prev,
      remuneration: {
        ...prev.remuneration,
        exceptions: prev.remuneration.exceptions.map((item) =>
          item.code === code ? { ...item, ...patch } : item
        ),
      },
    }));
  };

  const handleSubmit = async () => {
    if (readOnly) return;

    const validationErrors = validatePayrollInput(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      toast.info("Attention", "Veuillez corriger les champs signalés avant d'enregistrer.");
      return;
    }

    setIsSaving(true);
    try {
      // const url = dossier ? `/api/payroll/${user.id}` : "/api/payroll";
      // const response = await fetch(url, {
      //   method: dossier ? "PUT" : "POST",
      //   headers: { "Content-Type": "application/json" },
      //   body: JSON.stringify(form),
      // });
      // const result = await response.json();
      // if (!response.ok) {
      //   if (result?.errors) setErrors(result.errors);
      //   throw new Error(result.message ?? "Erreur lors de l'enregistrement");
      // }

      const res = dossier ? await providers.API.update<PayrollDossier>(APIUrl,
        `payroll/dossiers`, null, form, `${user.id}`) : await providers.API.post<PayrollDossier>(APIUrl,
          `payroll/dossiers`, null,
          form
        )
      
      toast.success("Enregistré", "Le dossier paie & charges sociales a été mis à jour.");
      onSaved(res);
      window.location.reload();
    } catch (error) {
      toast.error("Erreur", error instanceof Error ? error.message : "Erreur inconnue");
    } finally {
      setIsSaving(false);
    }
  };

  const inputProps = (disabled = readOnly) => ({
    disabled,
    className: `${RH_FIELD_BASE} ${disabled ? "cursor-not-allowed opacity-70" : ""}`,
  });

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6">
      <div className={`${RH_CARD} my-4 w-full max-w-5xl overflow-hidden`}>
        <div className="flex items-start justify-between gap-4 border-b border-slate-200/80 bg-[#10243E] px-5 py-5 dark:border-white/10 sm:px-7">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#FFAB02]">
              Dossier confidentiel · Paie & charges sociales
            </p>
            <h2 className="mt-1 text-lg font-extrabold text-white sm:text-xl">
              {user.firstname} {user.lastname}
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              {user.Post?.title || "Poste non renseigné"} · {user.Enterprise?.name || "Entreprise non renseignée"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20"
          >
            <FontAwesomeIcon icon={faXmark} />
          </button>
        </div>

        {readOnly && (
          <div className="mx-5 mt-5 flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300 sm:mx-7">
            <FontAwesomeIcon icon={faLock} />
            Consultation seule : les données sensibles (CNSS, rémunération, fiscalité, coordonnées bancaires) sont restreintes aux administrateurs habilités.
          </div>
        )}

        <div className="max-h-[70vh] space-y-5 overflow-y-auto px-5 py-6 sm:px-7">
          <section className={sectionClass}>
            <h3 className={sectionTitle}>1. Identification & contrat</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <RHField label="Matricule" required>
                <input
                  type="text"
                  value={form.matricule}
                  onChange={(e) => setField("matricule", e.target.value)}
                  placeholder="EX-2026-001"
                  {...inputProps()}
                />
                {errors.matricule && <p className={errorClass}>{errors.matricule}</p>}
              </RHField>

              <RHField label="Numéro CNSS" required hint="Donnée sensible">
                <input
                  type="text"
                  value={form.cnssNumber}
                  onChange={(e) => setField("cnssNumber", e.target.value)}
                  placeholder="N° d'immatriculation CNSS"
                  {...inputProps()}
                />
                {errors.cnssNumber && <p className={errorClass}>{errors.cnssNumber}</p>}
              </RHField>

              <RHField label="Type de contrat" required>
                <select
                  value={form.contractKind}
                  onChange={(e) => setField("contractKind", e.target.value as PayrollDossierInput["contractKind"])}
                  {...inputProps()}
                >
                  {PAYROLL_CONTRACT_KIND_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
                {user.ContractType?.title && (
                  <p className="text-[11px] text-slate-400">Contrat applicatif : {user.ContractType.title}</p>
                )}
              </RHField>

              <RHField label="Référence du contrat" required>
                <input
                  type="text"
                  value={form.contractReference}
                  onChange={(e) => setField("contractReference", e.target.value)}
                  placeholder="N° / référence"
                  {...inputProps()}
                />
                {errors.contractReference && <p className={errorClass}>{errors.contractReference}</p>}
              </RHField>

              <RHField label="Classification" required>
                <select
                  value={form.classification}
                  onChange={(e) => setField("classification", e.target.value as PayrollDossierInput["classification"])}
                  {...inputProps()}
                >
                  {PAYROLL_CLASSIFICATION_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </RHField>

              <RHField label="Échelon / indice">
                <input
                  type="text"
                  value={form.classificationGrade}
                  onChange={(e) => setField("classificationGrade", e.target.value)}
                  placeholder="Ex. Échelon 3"
                  {...inputProps()}
                />
              </RHField>

              <RHField label="Date d'entrée" required>
                <input
                  type="date"
                  value={form.hireDate}
                  onChange={(e) => setField("hireDate", e.target.value)}
                  {...inputProps()}
                />
                {errors.hireDate && <p className={errorClass}>{errors.hireDate}</p>}
              </RHField>

              <RHField label="Date de sortie">
                <input
                  type="date"
                  value={form.exitDate ?? ""}
                  min={form.hireDate || undefined}
                  onChange={(e) => setField("exitDate", e.target.value || null)}
                  {...inputProps()}
                />
                {errors.exitDate && <p className={errorClass}>{errors.exitDate}</p>}
              </RHField>
            </div>
          </section>

          <section className={sectionClass}>
            <h3 className={sectionTitle}>2. Résidence & situation fiscale</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <RHField label="Adresse de résidence" required spanFull hint="Donnée sensible">
                <input
                  type="text"
                  value={form.residenceAddress}
                  onChange={(e) => setField("residenceAddress", e.target.value)}
                  placeholder="Quartier, rue, numéro"
                  {...inputProps()}
                />
                {errors.residenceAddress && <p className={errorClass}>{errors.residenceAddress}</p>}
              </RHField>

              <RHField label="Ville de résidence" required>
                <input
                  type="text"
                  value={form.residenceCity}
                  onChange={(e) => setField("residenceCity", e.target.value)}
                  {...inputProps()}
                />
              </RHField>

              <RHField label="Pays de résidence">
                <input
                  type="text"
                  value={form.residenceCountry}
                  onChange={(e) => setField("residenceCountry", e.target.value)}
                  {...inputProps()}
                />
              </RHField>

              <RHField label="Statut d'occupation">
                <select
                  value={form.residenceStatus}
                  onChange={(e) => setField("residenceStatus", e.target.value as PayrollDossierInput["residenceStatus"])}
                  {...inputProps()}
                >
                  {PAYROLL_RESIDENCE_STATUS_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </RHField>

              <RHField label="Numéro fiscal / NIF" hint="Donnée sensible">
                <input
                  type="text"
                  value={form.taxId}
                  onChange={(e) => setField("taxId", e.target.value)}
                  placeholder="NIF / identifiant fiscal"
                  {...inputProps()}
                />
              </RHField>

              <RHField label="Situation fiscale" hint="Donnée sensible">
                <select
                  value={form.taxSituation}
                  onChange={(e) => setField("taxSituation", e.target.value as PayrollDossierInput["taxSituation"])}
                  {...inputProps()}
                >
                  {PAYROLL_TAX_SITUATION_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </RHField>

              <RHField label="Personnes à charge" hint="Donnée sensible">
                <input
                  type="number"
                  min={0}
                  value={form.dependentsCount}
                  onChange={(e) => setField("dependentsCount", Number(e.target.value) || 0)}
                  {...inputProps()}
                />
                {errors.dependentsCount && <p className={errorClass}>{errors.dependentsCount}</p>}
              </RHField>
            </div>
          </section>

          <section className={sectionClass}>
            <h3 className={sectionTitle}>3. Rémunération & charges sociales</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <RHField label="Salaire de base (FCFA)" required>
                <input
                  type="number"
                  min={0}
                  value={form.remuneration.baseSalary}
                  onChange={(e) => setRemuneration("baseSalary", Number(e.target.value) || 0)}
                  {...inputProps()}
                />
                {errors.baseSalary && <p className={errorClass}>{errors.baseSalary}</p>}
              </RHField>

              <RHField label="Indemnité de résidence">
                <input
                  type="number"
                  min={0}
                  value={form.remuneration.housingAllowance}
                  onChange={(e) => setRemuneration("housingAllowance", Number(e.target.value) || 0)}
                  {...inputProps()}
                />
              </RHField>

              <RHField label="Indemnité de transport">
                <input
                  type="number"
                  min={0}
                  value={form.remuneration.transportAllowance}
                  onChange={(e) => setRemuneration("transportAllowance", Number(e.target.value) || 0)}
                  {...inputProps()}
                />
              </RHField>

              <RHField label="Autres indemnités">
                <input
                  type="number"
                  min={0}
                  value={form.remuneration.otherAllowances}
                  onChange={(e) => setRemuneration("otherAllowances", Number(e.target.value) || 0)}
                  {...inputProps()}
                />
              </RHField>

              <RHField label="Primes / bonus">
                <input
                  type="number"
                  min={0}
                  value={form.remuneration.bonuses}
                  onChange={(e) => setRemuneration("bonuses", Number(e.target.value) || 0)}
                  {...inputProps()}
                />
              </RHField>

              <RHField label="CNSS part salariale (%)">
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={form.remuneration.cnssEmployeeRate}
                  onChange={(e) => setRemuneration("cnssEmployeeRate", Number(e.target.value) || 0)}
                  {...inputProps()}
                />
              </RHField>

              <RHField label="CNSS part patronale (%)">
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={form.remuneration.cnssEmployerRate}
                  onChange={(e) => setRemuneration("cnssEmployerRate", Number(e.target.value) || 0)}
                  {...inputProps()}
                />
              </RHField>

              <RHField label="CFP (%)">
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={form.remuneration.cfpRate}
                  onChange={(e) => setRemuneration("cfpRate", Number(e.target.value) || 0)}
                  {...inputProps()}
                />
              </RHField>

              <RHField label="IRPP / retenue (%)">
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={form.remuneration.irppRate}
                  onChange={(e) => setRemuneration("irppRate", Number(e.target.value) || 0)}
                  {...inputProps()}
                />
              </RHField>

              <RHField label="Autres retenues (FCFA)">
                <input
                  type="number"
                  min={0}
                  value={form.remuneration.otherDeductions}
                  onChange={(e) => setRemuneration("otherDeductions", Number(e.target.value) || 0)}
                  {...inputProps()}
                />
              </RHField>

              <RHField label="Plafond CNSS (0 = sans plafond)">
                <input
                  type="number"
                  min={0}
                  value={form.remuneration.cnssCeiling}
                  onChange={(e) => setRemuneration("cnssCeiling", Number(e.target.value) || 0)}
                  {...inputProps()}
                />
              </RHField>

              <RHField label="Plafond CFP (0 = sans plafond)">
                <input
                  type="number"
                  min={0}
                  value={form.remuneration.cfpCeiling}
                  onChange={(e) => setRemuneration("cfpCeiling", Number(e.target.value) || 0)}
                  {...inputProps()}
                />
              </RHField>

              <RHField label="Éléments exonérés du brut (FCFA)">
                <input
                  type="number"
                  min={0}
                  value={form.remuneration.exemptAllowance}
                  onChange={(e) => setRemuneration("exemptAllowance", Number(e.target.value) || 0)}
                  {...inputProps()}
                />
              </RHField>
            </div>

            <div className="rounded-xl border border-[#359ADE]/20 bg-[#359ADE]/[0.05] p-4">
              <p className="mb-3 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#359ADE] dark:text-[#8ccfff]">
                <FontAwesomeIcon icon={faCalculator} />
                Simulation des charges sociales
              </p>
              <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3 lg:grid-cols-6">
                {[
                  { label: "Brut total", value: charges.grossSalary },
                  { label: "Base imposable", value: charges.taxableBase },
                  { label: "CNSS salariale", value: charges.employeeCnss },
                  { label: "CNSS patronale", value: charges.employerCnss },
                  { label: "CFP + IRPP", value: charges.cfp + charges.irpp },
                  { label: "Net à payer", value: charges.netToPay },
                  { label: "Coût employeur", value: charges.totalEmployerCost },
                ].map((item) => (
                  <div key={item.label} className="rounded-lg bg-white/70 p-3 dark:bg-white/[0.04]">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{item.label}</p>
                    <p className="mt-1 font-extrabold text-slate-800 dark:text-white">
                      {access.canViewSensitive ? formatPayrollAmount(item.value) : "•••••"}
                    </p>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setShowBreakdown((previous) => !previous)}
                className="mt-3 text-[11px] font-bold text-[#359ADE] hover:underline dark:text-[#8ccfff]"
              >
                {showBreakdown ? "Masquer le détail du calcul de base" : "Afficher le détail du calcul de base"}
              </button>
              {showBreakdown && (
                <div className="mt-3">
                  <PayrollBreakdownPanel breakdown={breakdown} access={access} compact />
                </div>
              )}
            </div>
          </section>

          <section className={sectionClass}>
            <h3 className={sectionTitle}>4. Centre de coût & mode de paiement</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <RHField label="Code centre de coût" required>
                <input
                  type="text"
                  value={form.costCenterCode}
                  onChange={(e) => setField("costCenterCode", e.target.value)}
                  placeholder="Ex. CC-ADM-01"
                  {...inputProps()}
                />
                {errors.costCenterCode && <p className={errorClass}>{errors.costCenterCode}</p>}
              </RHField>

              <RHField label="Libellé centre de coût">
                <input
                  type="text"
                  value={form.costCenterLabel}
                  onChange={(e) => setField("costCenterLabel", e.target.value)}
                  placeholder="Ex. Direction administrative"
                  {...inputProps()}
                />
              </RHField>

              <RHField label="Mode de paiement" required>
                <select
                  value={form.paymentMethod}
                  onChange={(e) => setField("paymentMethod", e.target.value as PayrollDossierInput["paymentMethod"])}
                  {...inputProps()}
                >
                  {PAYROLL_PAYMENT_METHOD_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </RHField>

              <RHField label="Bénéficiaire" required hint="Donnée sensible">
                <input
                  type="text"
                  value={form.paymentBeneficiary}
                  onChange={(e) => setField("paymentBeneficiary", e.target.value)}
                  placeholder="Nom du titulaire"
                  {...inputProps()}
                />
                {errors.paymentBeneficiary && <p className={errorClass}>{errors.paymentBeneficiary}</p>}
              </RHField>

              {form.paymentMethod === "BANK_TRANSFER" && (
                <>
                  <RHField label="Banque" required hint="Donnée sensible">
                    <input
                      type="text"
                      value={form.bankName}
                      onChange={(e) => setField("bankName", e.target.value)}
                      placeholder="Nom de la banque"
                      {...inputProps()}
                    />
                  </RHField>

                  <RHField label="Numéro de compte / IBAN" required hint="Donnée sensible">
                    <input
                      type="text"
                      value={form.bankAccount}
                      onChange={(e) => setField("bankAccount", e.target.value)}
                      placeholder="RIB / IBAN"
                      {...inputProps()}
                    />
                    {errors.bankAccount && <p className={errorClass}>{errors.bankAccount}</p>}
                  </RHField>
                </>
              )}

              <RHField label="Notes internes" spanFull>
                <textarea
                  rows={2}
                  value={form.notes ?? ""}
                  onChange={(e) => setField("notes", e.target.value)}
                  placeholder="Observations confidentielles"
                  {...inputProps()}
                />
              </RHField>
            </div>
          </section>

          <section className={sectionClass}>
            <h3 className={sectionTitle}>
              <FontAwesomeIcon icon={faBalanceScale} /> 5. Calcul réglementaire, arrondis & exceptions
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <RHField label="CFP part salariale (%)">
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={form.remuneration.cfpEmployeeRate}
                  onChange={(e) => setRemuneration("cfpEmployeeRate", Number(e.target.value) || 0)}
                  {...inputProps()}
                />
              </RHField>

              <RHField label="Abattement ITS (FCFA)">
                <input
                  type="number"
                  min={0}
                  value={form.remuneration.itsAbattement}
                  onChange={(e) => setRemuneration("itsAbattement", Number(e.target.value) || 0)}
                  {...inputProps()}
                />
              </RHField>

              <RHField label="Taux ITS forfaitaire (%)" hint="0 = barème progressif">
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={form.remuneration.irppRate}
                  onChange={(e) => setRemuneration("irppRate", Number(e.target.value) || 0)}
                  {...inputProps()}
                />
              </RHField>

              <RHField label="RPP / prévoyance (%)">
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={form.remuneration.rppRate}
                  onChange={(e) => setRemuneration("rppRate", Number(e.target.value) || 0)}
                  {...inputProps()}
                />
              </RHField>

              <RHField label="RPP / prévoyance (montant fixe)">
                <input
                  type="number"
                  min={0}
                  value={form.remuneration.rppFixedAmount}
                  onChange={(e) => setRemuneration("rppFixedAmount", Number(e.target.value) || 0)}
                  {...inputProps()}
                />
              </RHField>

              <RHField label="Autre retenue légale (FCFA)">
                <input
                  type="number"
                  min={0}
                  value={form.remuneration.legalDeduction}
                  onChange={(e) => setRemuneration("legalDeduction", Number(e.target.value) || 0)}
                  {...inputProps()}
                />
              </RHField>

              <RHField label="Contribution employeur (%)">
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={form.remuneration.employerContributionRate}
                  onChange={(e) => setRemuneration("employerContributionRate", Number(e.target.value) || 0)}
                  {...inputProps()}
                />
              </RHField>

              <RHField label="Libellé contribution employeur">
                <input
                  type="text"
                  value={form.remuneration.employerContributionLabel}
                  onChange={(e) => setRemunerationText("employerContributionLabel", e.target.value)}
                  placeholder="Ex. Mutuelle, accident du travail"
                  {...inputProps()}
                />
              </RHField>

              <RHField label="Mode d'arrondi">
                <select
                  value={form.remuneration.roundingMode}
                  onChange={(e) =>
                    setRemunerationText("roundingMode", e.target.value as PayrollRemuneration["roundingMode"])
                  }
                  {...inputProps()}
                >
                  {(Object.keys(PAYROLL_ROUNDING_LABELS) as PayrollRemuneration["roundingMode"][]).map((mode) => (
                    <option key={mode} value={mode}>{PAYROLL_ROUNDING_LABELS[mode]}</option>
                  ))}
                </select>
              </RHField>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-white/70 p-3 dark:border-white/10 dark:bg-white/[0.02]">
              <p className="mb-2 text-[10px] font-extrabold uppercase tracking-wider text-[#359ADE] dark:text-[#8ccfff]">
                Barème ITS progressif (tranches mensuelles, plafond supérieur)
              </p>
              <div className="space-y-1.5">
                {form.remuneration.itsBrackets.map((bracket, index) => (
                  <div key={index} className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="w-24 text-slate-500">Tranche {index + 1}</span>
                    <label className="flex items-center gap-1">
                      Jusqu'à
                      <input
                        type="number"
                        min={0}
                        value={bracket.limit}
                        disabled={readOnly}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            remuneration: {
                              ...prev.remuneration,
                              itsBrackets: prev.remuneration.itsBrackets.map((item, i) =>
                                i === index ? { ...item, limit: Number(e.target.value) || 0 } : item
                              ),
                            },
                          }))
                        }
                        className="w-28 rounded-lg border border-slate-200 bg-white px-2 py-1 text-right dark:border-white/10 dark:bg-[#101d32]"
                      />
                      <span className="text-[10px] text-slate-400">(0 = illimité)</span>
                    </label>
                    <label className="flex items-center gap-1">
                      Taux
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        value={bracket.rate}
                        disabled={readOnly}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            remuneration: {
                              ...prev.remuneration,
                              itsBrackets: prev.remuneration.itsBrackets.map((item, i) =>
                                i === index ? { ...item, rate: Number(e.target.value) || 0 } : item
                              ),
                            },
                          }))
                        }
                        className="w-20 rounded-lg border border-slate-200 bg-white px-2 py-1 text-right dark:border-white/10 dark:bg-[#101d32]"
                      />
                      %
                    </label>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-white/70 p-3 dark:border-white/10 dark:bg-white/[0.02]">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#359ADE] dark:text-[#8ccfff]">
                  Régularisations (positif = retenue, négatif = ajustement)
                </p>
                {!readOnly && (
                  <button
                    type="button"
                    onClick={addAdjustment}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#359ADE] hover:underline dark:text-[#8ccfff]"
                  >
                    <FontAwesomeIcon icon={faPlus} /> Ajouter
                  </button>
                )}
              </div>
              {form.remuneration.adjustments.length === 0 ? (
                <p className="text-xs text-slate-400">Aucune régularisation enregistrée.</p>
              ) : (
                <div className="space-y-2">
                  {form.remuneration.adjustments.map((adjustment) => (
                    <div key={adjustment.id} className="grid grid-cols-1 gap-2 rounded-lg border border-slate-200/70 p-2 sm:grid-cols-5 dark:border-white/10">
                      <input
                        type="text"
                        value={adjustment.label}
                        disabled={readOnly}
                        placeholder="Libellé"
                        onChange={(e) => updateAdjustment(adjustment.id, { label: e.target.value })}
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs dark:border-white/10 dark:bg-[#101d32]"
                      />
                      <select
                        value={adjustment.side}
                        disabled={readOnly}
                        onChange={(e) =>
                          updateAdjustment(adjustment.id, {
                            side: e.target.value as PayrollAdjustment["side"],
                          })
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs dark:border-white/10 dark:bg-[#101d32]"
                      >
                        <option value="EMPLOYEE">Part salariale</option>
                        <option value="EMPLOYER">Part patronale</option>
                      </select>
                      <input
                        type="number"
                        value={adjustment.amount}
                        disabled={readOnly}
                        onChange={(e) => updateAdjustment(adjustment.id, { amount: Number(e.target.value) || 0 })}
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-right text-xs dark:border-white/10 dark:bg-[#101d32]"
                      />
                      <input
                        type="text"
                        value={adjustment.reason}
                        disabled={readOnly}
                        placeholder="Motif / période"
                        onChange={(e) => updateAdjustment(adjustment.id, { reason: e.target.value })}
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs dark:border-white/10 dark:bg-[#101d32]"
                      />
                      {!readOnly && (
                        <button
                          type="button"
                          onClick={() => removeAdjustment(adjustment.id)}
                          className="inline-flex items-center justify-center rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                        >
                          <FontAwesomeIcon icon={faTrash} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-white/70 p-3 dark:border-white/10 dark:bg-white/[0.02]">
              <p className="mb-2 text-[10px] font-extrabold uppercase tracking-wider text-[#359ADE] dark:text-[#8ccfff]">
                Exceptions réglementaires
              </p>
              <div className="space-y-2">
                {(Object.keys(PAYROLL_EXCEPTION_LABELS) as PayrollExceptionCode[]).map((code) => {
                  const exception = form.remuneration.exceptions.find((item) => item.code === code);
                  const active = Boolean(exception?.active);
                  return (
                    <div key={code} className="rounded-lg border border-slate-200/70 p-2 dark:border-white/10">
                      <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                        <input
                          type="checkbox"
                          checked={active}
                          disabled={readOnly}
                          onChange={() => toggleException(code)}
                        />
                        {PAYROLL_EXCEPTION_LABELS[code]}
                      </label>
                      {active && (
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <input
                            type="text"
                            value={exception?.reason ?? ""}
                            disabled={readOnly}
                            placeholder="Motif / référence de l'exception"
                            onChange={(e) => updateException(code, { reason: e.target.value })}
                            className="min-w-[200px] flex-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs dark:border-white/10 dark:bg-[#101d32]"
                          />
                          {code === "CUSTOM_CNSS_CEILING" && (
                            <input
                              type="number"
                              min={0}
                              value={exception?.ceiling ?? ""}
                              disabled={readOnly}
                              placeholder="Plafond CNSS"
                              onChange={(e) => updateException(code, { ceiling: Number(e.target.value) || 0 })}
                              className="w-32 rounded-lg border border-slate-200 bg-white px-2 py-1 text-right text-xs dark:border-white/10 dark:bg-[#101d32]"
                            />
                          )}
                          {code === "CUSTOM_ITS_RATE" && (
                            <input
                              type="number"
                              min={0}
                              step="0.01"
                              value={exception?.rate ?? ""}
                              disabled={readOnly}
                              placeholder="Taux ITS %"
                              onChange={(e) => updateException(code, { rate: Number(e.target.value) || 0 })}
                              className="w-28 rounded-lg border border-slate-200 bg-white px-2 py-1 text-right text-xs dark:border-white/10 dark:bg-[#101d32]"
                            />
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 bg-slate-50/70 px-5 py-4 dark:border-white/[0.07] dark:bg-white/[0.02] sm:px-7">
          <p className="flex items-center gap-2 text-[11px] text-slate-400">
            <FontAwesomeIcon icon={faCircleExclamation} />
            {readOnly ? "Modification réservée aux super-administrateurs" : "Les données sensibles ne sont jamais stockées dans le navigateur"}
          </p>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} className={RH_BTN_SECONDARY}>
              Fermer
            </button>
            {!readOnly && (
              <button type="button" onClick={handleSubmit} disabled={isSaving} className={RH_BTN_PRIMARY}>
                {isSaving ? <FontAwesomeIcon icon={faSpinner} className="animate-spin" /> : null}
                Enregistrer le dossier
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
