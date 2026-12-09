"use client";

import { useMemo, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCircleExclamation, faFloppyDisk, faLandmark, faTimes } from "@fortawesome/free-solid-svg-icons";
import { ClipLoader } from "react-spinners";
import { cn } from "@/lib/utils";
import SearchableSelect from "@/components/SearchAbaleSelect";
import { RH_BTN_PRIMARY, RH_BTN_SECONDARY, RH_CARD, RH_FIELD_BASE, RHField } from "@/app/dashboard/ADMIN/_ui";
import type { Enterprise, FiscalDeclarationType, FiscalTax, FiscalTaxDto, FiscalTaxFrequency, FiscalTaxStatus } from "@/types/global";
import { FISCAL_TAX_FREQUENCIES, FISCAL_TAX_STATUSES, FISCAL_TAX_TYPES } from "../hook";

type FormState = { name: string; code: string; type: FiscalDeclarationType; rate: string; frequency: FiscalTaxFrequency; authority: string; description: string; status: FiscalTaxStatus; EnterpriseId: string; };

const build = (entry: FiscalTax | null | undefined, enterprises: Enterprise[], defaultEnterpriseId: number | null): FormState => {
  if (entry) return { name: entry.name ?? "", code: entry.code ?? "", type: entry.type, rate: entry.rate === null || entry.rate === undefined ? "" : String(entry.rate), frequency: entry.frequency, authority: entry.authority ?? "", description: entry.description ?? "", status: entry.status, EnterpriseId: String(entry.EnterpriseId) };
  const fallback = defaultEnterpriseId ?? enterprises[0]?.id ?? null;
  return { name: "", code: "", type: "TVA", rate: "", frequency: "MONTHLY", authority: "", description: "", status: "ACTIVE", EnterpriseId: fallback ? String(fallback) : "" };
};

export function TaxFormModal({ mode, entry, enterprises, isPlatformAdmin, isSaving = false, defaultEnterpriseId, onClose, onSubmit }: {
  mode: "create" | "edit"; entry?: FiscalTax | null; enterprises: Enterprise[]; isPlatformAdmin: boolean; isSaving?: boolean; defaultEnterpriseId: number | null; onClose: () => void; onSubmit: (draft: FiscalTaxDto, id?: number) => void;
}) {
  const [form, setForm] = useState<FormState>(() => build(entry, enterprises, defaultEnterpriseId));
  const [errors, setErrors] = useState<string[]>([]);

  const enterpriseOptions = useMemo(() => { const opts = enterprises.map((e) => ({ value: e.id, title: e.name })); if (form.EnterpriseId && !enterprises.some((e) => String(e.id) === form.EnterpriseId)) opts.unshift({ value: Number(form.EnterpriseId), title: `Entreprise #${form.EnterpriseId}` }); return opts; }, [enterprises, form.EnterpriseId]);
  const typeOptions = useMemo(() => FISCAL_TAX_TYPES.map((t) => ({ value: t.value, title: t.label })), []);
  const freqOptions = useMemo(() => FISCAL_TAX_FREQUENCIES.map((f) => ({ value: f.value, title: f.label })), []);
  const statusOptions = useMemo(() => FISCAL_TAX_STATUSES.map((s) => ({ value: s.value, title: s.label })), []);
  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm((p) => ({ ...p, [k]: v }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: string[] = [];
    if (!form.name.trim()) errs.push("Le nom de la taxe est obligatoire.");
    if (!form.type) errs.push("Le type est obligatoire.");
    if (!form.frequency) errs.push("La fréquence est obligatoire.");
    if (!form.EnterpriseId) errs.push("L'entreprise est obligatoire.");
    if (errs.length) { setErrors(errs); return; }
    setErrors([]);
    onSubmit({ name: form.name.trim(), code: form.code.trim(), type: form.type, rate: form.rate === "" ? "" : Number(form.rate), frequency: form.frequency, authority: form.authority.trim(), description: form.description.trim(), status: form.status, EnterpriseId: Number(form.EnterpriseId) || null }, mode === "edit" ? entry?.id : undefined);
  };

  const title = mode === "edit" ? "Modifier la taxe" : "Nouvelle taxe / obligation";
  const description = mode === "edit" ? "Mettez à jour cette taxe ou obligation fiscale." : "Définissez une taxe ou obligation fiscale applicable à l'entreprise.";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-slate-950/50 p-2 backdrop-blur-sm sm:p-4">
      <div className={cn(RH_CARD, "flex max-h-[96dvh] w-full max-w-3xl min-w-0 flex-col overflow-hidden shadow-2xl")} role="dialog" aria-modal="true" aria-label={title}>
        <div className="flex h-1 w-full shrink-0"><div className="w-1/3 bg-[#359ADE]" /><div className="w-1/3 bg-[#FFAB02]" /><div className="w-1/3 bg-[#359ADE]/40" /></div>
        <div className="shrink-0 bg-[#10243E] px-4 py-4 sm:px-7 sm:py-5">
          <div className="flex min-w-0 items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFAB02] text-[#10243E] shadow-lg shadow-[#FFAB02]/20 sm:h-12 sm:w-12"><FontAwesomeIcon icon={faLandmark} className="text-lg" /></div>
              <div className="min-w-0"><h2 className="break-words text-base font-bold text-white sm:text-xl">{title}</h2><p className="mt-1 text-xs text-slate-300/75 sm:text-sm">{description}</p></div>
            </div>
            <button type="button" onClick={onClose} aria-label="Fermer" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/10 text-white transition hover:bg-white/20 sm:h-10 sm:w-10"><FontAwesomeIcon icon={faTimes} /></button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="px-4 py-5 sm:px-7">
            {errors.length > 0 && (<div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300"><p className="mb-1 flex items-center gap-2 font-bold"><FontAwesomeIcon icon={faCircleExclamation} />Veuillez corriger les champs suivants</p><ul className="list-disc space-y-0.5 pl-6">{errors.map((err) => <li key={err}>{err}</li>)}</ul></div>)}
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <RHField label="Nom de la taxe" required spanFull><input type="text" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Ex : TVA mensuelle" className={RH_FIELD_BASE} autoFocus /></RHField>
              <RHField label="Type" required><SearchableSelect value={form.type} options={typeOptions} onChange={(v) => set("type", v as FiscalDeclarationType)} placeholder="Sélectionner un type" searchPlaceholder="Rechercher un type..." className="h-11 py-0" /></RHField>
              <RHField label="Code / Référence"><input type="text" value={form.code} onChange={(e) => set("code", e.target.value)} placeholder="Ex : TVA-18" className={RH_FIELD_BASE} /></RHField>
              <RHField label="Taux (%)"><input type="number" min="0" step="0.01" inputMode="decimal" value={form.rate} onChange={(e) => set("rate", e.target.value)} placeholder="Ex : 18" className={RH_FIELD_BASE} /></RHField>
              <RHField label="Fréquence" required><SearchableSelect value={form.frequency} options={freqOptions} onChange={(v) => set("frequency", v as FiscalTaxFrequency)} placeholder="Sélectionner une fréquence" searchPlaceholder="Rechercher..." className="h-11 py-0" /></RHField>
              <RHField label="Statut" required><SearchableSelect value={form.status} options={statusOptions} onChange={(v) => set("status", v as FiscalTaxStatus)} placeholder="Sélectionner un statut" searchPlaceholder="Rechercher..." className="h-11 py-0" /></RHField>
              <RHField label="Entreprise" required hint={isPlatformAdmin ? "Sélectionnez l'entreprise concernée." : "Rattachée à votre entreprise."}><SearchableSelect value={form.EnterpriseId} options={enterpriseOptions} onChange={(v) => set("EnterpriseId", String(v))} placeholder="Sélectionner une entreprise" searchPlaceholder="Rechercher une entreprise..." className="h-11 py-0" /></RHField>
              <RHField label="Autorité / Organisme"><input type="text" value={form.authority} onChange={(e) => set("authority", e.target.value)} placeholder="Ex : DGI, CNPS..." className={RH_FIELD_BASE} /></RHField>
              <RHField label="Description" spanFull><textarea rows={3} value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="Description de l'obligation fiscale..." className={RH_FIELD_BASE} /></RHField>
            </div>
          </div>
          <div className="sticky bottom-0 flex shrink-0 flex-col-reverse gap-3 border-t border-slate-200 bg-white px-4 py-4 dark:border-white/[0.07] dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-end sm:px-7">
            <button type="button" onClick={onClose} disabled={isSaving} className={cn(RH_BTN_SECONDARY, "w-full justify-center sm:w-auto")}><FontAwesomeIcon icon={faTimes} />Annuler</button>
            <button type="submit" disabled={isSaving} className={cn(RH_BTN_PRIMARY, "w-full justify-center sm:w-auto")}>{isSaving ? <ClipLoader size={15} color="#10243E" /> : <FontAwesomeIcon icon={faFloppyDisk} />}{isSaving ? "Enregistrement..." : mode === "edit" ? "Enregistrer les modifications" : "Enregistrer la taxe"}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
