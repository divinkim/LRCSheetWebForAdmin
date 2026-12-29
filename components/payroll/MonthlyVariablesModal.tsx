"use client";

import { useMemo, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCalendarCheck,
  faCheckCircle,
  faClock,
  faHistory,
  faLock,
  faPaperPlane,
  faSpinner,
  faSync,
  faTimesCircle,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";

import { RHField, RH_FIELD_BASE, RH_BTN_PRIMARY, RH_BTN_SECONDARY, RH_CARD } from "@/app/dashboard/RH/_ui";
import { useToast } from "@/components/toast";
import { APIUrl, providers } from "@/index";
import { computeAttendanceVariableSnapshot } from "@/lib/payroll-attendance";
import { computePayrollBreakdown } from "@/lib/payroll-calculation";
import PayrollBreakdownPanel from "@/components/payroll/PayrollBreakdownPanel";
import {
  DEFAULT_REMUNERATION,
  PAYROLL_VARIABLE_STATUS_LABELS,
  computePayrollCharges,
  computeVariableImpact,
  createEmptyVariableInput,
  formatPayrollAmount,
  formatVariablePeriod,
  normalizeVariableInput,
  validateVariableInput,
} from "@/lib/payroll";
import type {
  AttendanceListDto,
  AttendancesResponseDto,
  LeaveListDto,
  LeaveListsResponseDto,
  User,
} from "@/types/global";
import type {
  PayrollDossier,
  PayrollMonthVariable,
  PayrollVariableAccess,
  PayrollVariableAction,
  PayrollVariableInput,
  PayrollVariableValues,
} from "@/types/payroll";

type Props = {
  user: User;
  variable: PayrollMonthVariable | null;
  month: number;
  year: number;
  dossier: PayrollDossier | null;
  access: PayrollVariableAccess;
  onClose: () => void;
  onSaved: (value: PayrollMonthVariable) => void;
};

const sectionClass = "space-y-4 rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 dark:border-white/[0.07] dark:bg-white/[0.02]";
const sectionTitle = "flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#359ADE] dark:text-[#8ccfff]";
const errorClass = "mt-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400";
const actionLabels: Record<PayrollVariableAction, string> = {
  CREATED: "Brouillon créé",
  UPDATED: "Variables modifiées",
  SUBMITTED: "Soumis à approbation",
  APPROVED: "Approuvé",
  REJECTED: "Rejeté",
};

const statusClass: Record<string, string> = {
  DRAFT: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  PENDING: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
  APPROVED: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
  REJECTED: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300",
};

export default function MonthlyVariablesModal({
  user,
  variable,
  month,
  year,
  dossier,
  access,
  onClose,
  onSaved,
}: Props) {
  const toast = useToast();
  const [form, setForm] = useState<PayrollVariableInput>(() => {
    if (!variable) return createEmptyVariableInput(user.id, user.EnterpriseId ?? null, month, year);
    return { ...normalizeVariableInput(variable), submit: false };
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [rejectMode, setRejectMode] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [showBreakdown, setShowBreakdown] = useState(false);

  const impact = useMemo(() => computeVariableImpact(form), [form]);
  const remuneration = dossier?.remuneration ?? DEFAULT_REMUNERATION;
  const charges = useMemo(
    () => computePayrollCharges(remuneration, form),
    [remuneration, form]
  );
  const breakdown = useMemo(
    () => computePayrollBreakdown(remuneration, form),
    [remuneration, form]
  );

  const setField = <K extends keyof PayrollVariableInput>(key: K, value: PayrollVariableInput[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key as string]) return prev;
      const next = { ...prev };
      delete next[key as string];
      return next;
    });
  };

  const setNumber = (key: keyof PayrollVariableValues, value: string) => {
    setField(key, Math.max(0, Number(value) || 0));
  };

  const inputProps = (disabled: boolean) => ({
    disabled,
    className: `${RH_FIELD_BASE} ${disabled ? "cursor-not-allowed opacity-70" : ""}`,
  });

  const syncAttendance = async () => {
    setIsSyncing(true);
    try {
      const [attendancesResponse, leavesResponse] = await Promise.all([
        providers.API.getAll<AttendancesResponseDto>(providers.APIUrl, "attendances", null),
        providers.API.getAll<LeaveListsResponseDto>(providers.APIUrl, "leaves", null),
      ]);
      const snapshot = computeAttendanceVariableSnapshot({
        attendances: (attendancesResponse.data ?? []) as AttendanceListDto[],
        leaves: (leavesResponse.data ?? []) as LeaveListDto[],
        UserId: user.id,
        month: form.month,
        year: form.year,
        dailySalary: Number(dossier?.remuneration?.baseSalary ?? 0) / 26,
      });
      setForm((prev) => ({
        ...prev,
        presentDays: snapshot.presentDays,
        absentDays: snapshot.absentDays,
        lateDays: snapshot.lateDays,
        approvedLeaveDays: snapshot.approvedLeaveDays,
        absenceDeduction: access.canEditAmounts ? snapshot.absenceDeduction : prev.absenceDeduction,
      }));
      toast.success("Synchronisé", "Présences, absences et congés importés pour la période.");
    } catch (error) {
      toast.error("Erreur", error instanceof Error ? error.message : "Synchronisation impossible");
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSave = async (submit: boolean) => {
    if (!access.canPropose) return;
    const validationErrors = validateVariableInput(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      toast.info("Attention", "Veuillez corriger les champs signalés.");
      return;
    }

    setIsSaving(true);
    try {
      const res = await providers.API.post<PayrollMonthVariable>(APIUrl, "payroll/variables", null, form);
      toast.success(
        "Enregistré",
        "Brouillon des variables enregistré."
      );
      onSaved(res);
    } catch (error) {
      toast.error("Erreur", error instanceof Error ? error.message : "Erreur inconnue");
    } finally {
      setIsSaving(false);
    }
  };

  const handleStatusAction = async (action: "SUBMIT" | "APPROVE" | "REJECT") => {
    if (!variable || !variable.id) return;
    setIsSaving(true);
    try {
      const res = await providers.API.update<PayrollMonthVariable>(APIUrl, action === "REJECT" ? "payroll/variables/reject" : "payroll/variables/approve", null, { action, reason: action === "REJECT" ? rejectReason : undefined }, `${variable.id}`);
      toast.success("Mis à jour", actionLabels[action === "SUBMIT" ? "SUBMITTED" : action === "APPROVE" ? "APPROVED" : "REJECTED"]);
      setRejectMode(false);
      setRejectReason("");
      onSaved(res);
      window.location.reload()
    } catch (error) {
      toast.error("Erreur", error instanceof Error ? error.message : "Erreur inconnue");
    } finally {
      setIsSaving(false);
    }
  };

  const canEditCounts = access.canPropose;
  const canEditAmounts = access.canEditAmounts;
  const status = variable?.status ?? null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6">
      <div className={`${RH_CARD} my-4 w-full max-w-5xl overflow-hidden`}>
        <div className="flex items-start justify-between gap-4 border-b border-slate-200/80 bg-[#10243E] px-5 py-5 dark:border-white/10 sm:px-7">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#FFAB02]">
              Variables du mois · {formatVariablePeriod(form.month, form.year)}
            </p>
            <h2 className="mt-1 text-lg font-extrabold text-white sm:text-xl">
              {user.firstname} {user.lastname}
            </h2>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {status && (
                <span className={`rounded-md px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${statusClass[status]}`}>
                  {PAYROLL_VARIABLE_STATUS_LABELS[status]}
                </span>
              )}
              <span className="text-xs text-slate-300">
                {user.Post?.title || "Poste non renseigné"}
              </span>
            </div>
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

        {(!canEditCounts || !canEditAmounts) && (
          <div className="mx-5 mt-5 flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300 sm:mx-7">
            <FontAwesomeIcon icon={faLock} />
            {!canEditCounts
              ? "Consultation seule : les montants variables sont restreints aux super-administrateurs."
              : "Les montants (taux horaire, primes, avantages, remboursements) sont réservés aux super-administrateurs."}
          </div>
        )}

        <div className="max-h-[70vh] space-y-5 overflow-y-auto px-5 py-6 sm:px-7">
          <section className={sectionClass}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className={sectionTitle}>
                <FontAwesomeIcon icon={faCalendarCheck} /> 1. Période & présences
              </h3>
              <button
                type="button"
                onClick={syncAttendance}
                disabled={isSyncing || !canEditCounts}
                className={`${RH_BTN_SECONDARY} inline-flex items-center gap-2 text-xs disabled:cursor-not-allowed disabled:opacity-60`}
              >
                <FontAwesomeIcon icon={isSyncing ? faSpinner : faSync} className={isSyncing ? "animate-spin" : ""} />
                Importer les présences
              </button>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              <RHField label="Mois">
                <select
                  value={form.month}
                  onChange={(e) => setField("month", Number(e.target.value))}
                  {...inputProps(!canEditCounts)}
                >
                  {Array.from({ length: 12 }, (_, index) => (
                    <option key={index} value={index + 1}>
                      {formatVariablePeriod(index + 1, form.year)}
                    </option>
                  ))}
                </select>
              </RHField>
              <RHField label="Année">
                <input
                  type="number"
                  min={2000}
                  max={2100}
                  value={form.year}
                  onChange={(e) => setField("year", Number(e.target.value))}
                  {...inputProps(!canEditCounts)}
                />
              </RHField>
              <RHField label="Présences (j)">
                <input
                  type="number"
                  min={0}
                  value={form.presentDays}
                  onChange={(e) => setNumber("presentDays", e.target.value)}
                  {...inputProps(!canEditCounts)}
                />
                {errors.presentDays && <p className={errorClass}>{errors.presentDays}</p>}
              </RHField>
              <RHField label="Absences (j)">
                <input
                  type="number"
                  min={0}
                  value={form.absentDays}
                  onChange={(e) => setNumber("absentDays", e.target.value)}
                  {...inputProps(!canEditCounts)}
                />
              </RHField>
              <RHField label="Retards (j)">
                <input
                  type="number"
                  min={0}
                  value={form.lateDays}
                  onChange={(e) => setNumber("lateDays", e.target.value)}
                  {...inputProps(!canEditCounts)}
                />
              </RHField>
              <RHField label="Congés approuvés (j)">
                <input
                  type="number"
                  min={0}
                  value={form.approvedLeaveDays}
                  onChange={(e) => setNumber("approvedLeaveDays", e.target.value)}
                  {...inputProps(!canEditCounts)}
                />
              </RHField>
            </div>
          </section>

          <section className={sectionClass}>
            <h3 className={sectionTitle}>
              <FontAwesomeIcon icon={faClock} /> 2. Heures supplémentaires & éléments variables
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <RHField label="Heures supplémentaires (h)">
                <input
                  type="number"
                  min={0}
                  step="0.5"
                  value={form.overtimeHours}
                  onChange={(e) => setNumber("overtimeHours", e.target.value)}
                  {...inputProps(!canEditCounts)}
                />
              </RHField>
              <RHField label={`Taux horaire (${form.overtimeHours > 0 ? `${formatPayrollAmount(form.overtimeRate)} / h` : "FCFA"})`}>
                <input
                  type="number"
                  min={0}
                  value={access.canViewSensitive ? form.overtimeRate : ""}
                  placeholder={access.canViewSensitive ? "0" : "Restreint"}
                  onChange={(e) => setNumber("overtimeRate", e.target.value)}
                  {...inputProps(!canEditAmounts)}
                />
              </RHField>
              <RHField label="Prime / commission">
                <input
                  type="number"
                  min={0}
                  value={access.canViewSensitive ? form.primeCommission : ""}
                  placeholder={access.canViewSensitive ? "0" : "Restreint"}
                  onChange={(e) => setNumber("primeCommission", e.target.value)}
                  {...inputProps(!canEditAmounts)}
                />
              </RHField>
              <RHField label="Avantage en nature (imposable)">
                <input
                  type="number"
                  min={0}
                  value={access.canViewSensitive ? form.avantageEnNature : ""}
                  placeholder={access.canViewSensitive ? "0" : "Restreint"}
                  onChange={(e) => setNumber("avantageEnNature", e.target.value)}
                  {...inputProps(!canEditAmounts)}
                />
              </RHField>
              <RHField label="Remboursement (non imposable)">
                <input
                  type="number"
                  min={0}
                  value={access.canViewSensitive ? form.remboursement : ""}
                  placeholder={access.canViewSensitive ? "0" : "Restreint"}
                  onChange={(e) => setNumber("remboursement", e.target.value)}
                  {...inputProps(!canEditAmounts)}
                />
              </RHField>
              <RHField label="Retenue absences / retards">
                <input
                  type="number"
                  min={0}
                  value={access.canViewSensitive ? form.absenceDeduction : ""}
                  placeholder={access.canViewSensitive ? "0" : "Restreint"}
                  onChange={(e) => setNumber("absenceDeduction", e.target.value)}
                  {...inputProps(!canEditAmounts)}
                />
              </RHField>
              <RHField label="Éléments exonérés du brut">
                <input
                  type="number"
                  min={0}
                  value={access.canViewSensitive ? form.exemptElements : ""}
                  placeholder={access.canViewSensitive ? "0" : "Restreint"}
                  onChange={(e) => setNumber("exemptElements", e.target.value)}
                  {...inputProps(!canEditAmounts)}
                />
              </RHField>
              <RHField label="Avances sur salaire (déduites du net)">
                <input
                  type="number"
                  min={0}
                  value={access.canViewSensitive ? form.advances : ""}
                  placeholder={access.canViewSensitive ? "0" : "Restreint"}
                  onChange={(e) => setNumber("advances", e.target.value)}
                  {...inputProps(!canEditAmounts)}
                />
              </RHField>
            </div>
            <RHField label="Commentaire">
              <textarea
                rows={2}
                value={form.notes}
                onChange={(e) => setField("notes", e.target.value)}
                placeholder="Justification, référence de pièce, remarque d'approbation..."
                {...inputProps(!canEditCounts)}
              />
            </RHField>
          </section>

          {access.canViewSensitive && (
            <section className={sectionClass}>
              <h3 className={sectionTitle}>3. Impact estimé sur la paie</h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {[
                  { label: "Heures sup.", value: formatPayrollAmount(impact.overtimePay) },
                  { label: "Base imposable variable", value: formatPayrollAmount(impact.taxableVariable) },
                  { label: "Remboursement", value: formatPayrollAmount(impact.nonTaxableVariable) },
                  { label: "Éléments exonérés", value: formatPayrollAmount(impact.exemptElements) },
                  { label: "Avances", value: `-${formatPayrollAmount(impact.advances)}` },
                  { label: "Retenue absence", value: `-${formatPayrollAmount(impact.absenceDeduction)}` },
                  { label: "Net additionnel", value: formatPayrollAmount(charges.netToPay - computePayrollCharges(remuneration).netToPay) },
                  { label: "Charges patronales", value: formatPayrollAmount(charges.totalEmployerCharges - computePayrollCharges(remuneration).totalEmployerCharges) },
                ].map((item) => (
                  <div key={item.label} className="rounded-lg border border-slate-200/80 bg-white p-3 dark:border-white/10 dark:bg-[#101d32]">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {item.label}
                    </p>
                    <p className="mt-1 text-sm font-extrabold tabular-nums text-[#10243E] dark:text-white">
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setShowBreakdown((previous) => !previous)}
                className="mt-3 text-[11px] font-bold text-[#359ADE] hover:underline dark:text-[#8ccfff]"
              >
                {showBreakdown ? "Masquer le calcul de base détaillé" : "Afficher le calcul de base détaillé"}
              </button>
              {showBreakdown && (
                <div className="mt-3">
                  <PayrollBreakdownPanel breakdown={breakdown} access={access} compact />
                </div>
              )}
            </section>
          )}

          <section className={sectionClass}>
            <h3 className={sectionTitle}>
              <FontAwesomeIcon icon={faHistory} /> 4. Approbation & historique
            </h3>
            {variable && (
              <div className="flex flex-wrap items-center gap-2">
                {status !== "APPROVED" && access.canPropose && (
                  <button
                    type="button"
                    disabled={isSaving || status === "PENDING"}
                    onClick={() => handleStatusAction("SUBMIT")}
                    className={`${RH_BTN_PRIMARY} inline-flex items-center gap-2 text-xs disabled:opacity-50`}
                  >
                    <FontAwesomeIcon icon={faPaperPlane} /> Soumettre
                  </button>
                )}
                {status === "PENDING" && access.canApprove && (
                  <>
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => handleStatusAction("APPROVE")}
                      className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <FontAwesomeIcon icon={faCheckCircle} /> Approuver
                    </button>
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => setRejectMode((prev) => !prev)}
                      className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-rose-700 disabled:opacity-50"
                    >
                      <FontAwesomeIcon icon={faTimesCircle} /> Rejeter
                    </button>
                  </>
                )}
              </div>
            )}
            {rejectMode && (
              <div className="flex flex-wrap items-end gap-3 rounded-lg border border-rose-200 bg-rose-50/60 p-3 dark:border-rose-900/40 dark:bg-rose-950/20">
                <div className="min-w-[220px] flex-1">
                  <RHField label="Motif du rejet">
                    <input
                      type="text"
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder="Précisez la raison du rejet"
                      className={RH_FIELD_BASE}
                    />
                  </RHField>
                </div>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => handleStatusAction("REJECT")}
                  className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
                >
                  Confirmer le rejet
                </button>
              </div>
            )}
            {variable?.history?.length ? (
              <ol className="mt-3 space-y-2">
                {[...variable.history].reverse().map((entry, index) => (
                  <li
                    key={`${entry.at}-${index}`}
                    className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-slate-200/70 bg-white px-3 py-2 text-xs dark:border-white/10 dark:bg-[#101d32]"
                  >
                    <div>
                      <p className="font-bold text-slate-800 dark:text-slate-100">
                        {actionLabels[entry.action]}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {entry.actor} · {entry.actorRole}
                        {entry.note ? ` · ${entry.note}` : ""}
                      </p>
                    </div>
                    <span className="text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                      {new Date(entry.at).toLocaleString("fr-FR")}
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Aucun historique pour cette période.
              </p>
            )}
          </section>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-200/80 bg-slate-50 px-5 py-4 dark:border-white/10 dark:bg-[#0d192b] sm:px-7">
          <button type="button" onClick={onClose} className={RH_BTN_SECONDARY}>
            Fermer
          </button>
          {access.canPropose && status !== "APPROVED" && (
            <>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => handleSave(false)}
                className={RH_BTN_SECONDARY}
              >
                Enregistrer brouillon
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => handleSave(true)}
                className={`${RH_BTN_PRIMARY} inline-flex items-center gap-2`}
              >
                <FontAwesomeIcon icon={faPaperPlane} /> Soumettre à approbation
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
