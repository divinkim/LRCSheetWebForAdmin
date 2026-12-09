"use client";
import { useMemo, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCircleExclamation, faFloppyDisk, faReceipt, faTimes } from "@fortawesome/free-solid-svg-icons";
import { ClipLoader } from "react-spinners";
import { cn } from "@/lib/utils";
import SearchableSelect from "@/components/SearchAbaleSelect";
import { RH_BTN_PRIMARY, RH_BTN_SECONDARY, RH_CARD, RH_FIELD_BASE, RHField } from "@/app/dashboard/ADMIN/_ui";
import type { CrmContact, Enterprise, SalesOrder, SalesOrderDto, SalesOrderStatus, SalesOrderType } from "@/types/global";
import { SALES_STATUSES, SALES_TYPES } from "../hook";

type FormState = { reference: string; type: SalesOrderType; status: SalesOrderStatus; clientName: string; CrmContactId: string; issueDate: string; dueDate: string; totalAmount: string; note: string; EnterpriseId: string; };
const build = (e: SalesOrder | null | undefined, enterprises: Enterprise[], def: number | null): FormState => e ? { reference: e.reference ?? "", type: e.type, status: e.status, clientName: e.clientName ?? "", CrmContactId: e.CrmContactId ? String(e.CrmContactId) : "", issueDate: String(e.issueDate ?? "").slice(0, 10), dueDate: String(e.dueDate ?? "").slice(0, 10), totalAmount: String(e.totalAmount ?? ""), note: e.note ?? "", EnterpriseId: String(e.EnterpriseId) } : { reference: "", type: "ORDER", status: "DRAFT", clientName: "", CrmContactId: "", issueDate: new Date().toISOString().slice(0, 10), dueDate: "", totalAmount: "", note: "", EnterpriseId: String(def ?? enterprises[0]?.id ?? "") };

export function OrderFormModal({ mode, entry, enterprises, contacts, isPlatformAdmin, isSaving = false, defaultEnterpriseId, onClose, onSubmit }: { mode: "create" | "edit"; entry?: SalesOrder | null; enterprises: Enterprise[]; contacts: CrmContact[]; isPlatformAdmin: boolean; isSaving?: boolean; defaultEnterpriseId: number | null; onClose: () => void; onSubmit: (d: SalesOrderDto, id?: number) => void; }) {
  const [form, setForm] = useState<FormState>(() => build(entry, enterprises, defaultEnterpriseId));
  const [errors, setErrors] = useState<string[]>([]);
  const entOpts = useMemo(() => { const o = enterprises.map((e) => ({ value: e.id, title: e.name })); if (form.EnterpriseId && !enterprises.some((e) => String(e.id) === form.EnterpriseId)) o.unshift({ value: Number(form.EnterpriseId), title: `Entreprise #${form.EnterpriseId}` }); return o; }, [enterprises, form.EnterpriseId]);
  const contactOpts = useMemo(() => [{ value: "", title: "— Aucun contact —" }, ...contacts.filter((c) => !form.EnterpriseId || c.EnterpriseId === Number(form.EnterpriseId)).map((c) => ({ value: c.id, title: c.name }))], [contacts, form.EnterpriseId]);
  const typeOpts = useMemo(() => SALES_TYPES.map((t) => ({ value: t.value, title: t.label })), []);
  const statusOpts = useMemo(() => SALES_STATUSES.map((s) => ({ value: s.value, title: s.label })), []);
  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm((p) => ({ ...p, [k]: v }));

  const submit = (ev: React.FormEvent) => { ev.preventDefault(); const errs: string[] = []; if (!form.issueDate) errs.push("La date est obligatoire."); if (!Number.isFinite(Number(form.totalAmount)) || Number(form.totalAmount) < 0) errs.push("Le montant doit être valide."); if (!form.EnterpriseId) errs.push("L'entreprise est obligatoire."); if (errs.length) { setErrors(errs); return; } setErrors([]); onSubmit({ reference: form.reference.trim(), type: form.type, status: form.status, clientName: form.clientName.trim(), CrmContactId: form.CrmContactId ? Number(form.CrmContactId) : null, issueDate: form.issueDate, dueDate: form.dueDate || undefined, totalAmount: Number(form.totalAmount || 0), note: form.note.trim(), EnterpriseId: Number(form.EnterpriseId) || null }, mode === "edit" ? entry?.id : undefined); };
  const title = mode === "edit" ? "Modifier le document" : "Nouveau devis / commande";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-slate-950/50 p-2 backdrop-blur-sm sm:p-4">
      <div className={cn(RH_CARD, "flex max-h-[96dvh] w-full max-w-3xl min-w-0 flex-col overflow-hidden shadow-2xl")} role="dialog" aria-modal="true">
        <div className="flex h-1 w-full shrink-0"><div className="w-1/3 bg-[#359ADE]" /><div className="w-1/3 bg-[#FFAB02]" /><div className="w-1/3 bg-[#359ADE]/40" /></div>
        <div className="shrink-0 bg-[#10243E] px-4 py-4 sm:px-7 sm:py-5"><div className="flex items-center justify-between gap-3"><div className="flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFAB02] text-[#10243E]"><FontAwesomeIcon icon={faReceipt} className="text-lg" /></div><div><h2 className="text-base font-bold text-white sm:text-xl">{title}</h2><p className="mt-1 text-xs text-slate-300/75 sm:text-sm">Gérez les devis et commandes.</p></div></div><button type="button" onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/10 text-white hover:bg-white/20"><FontAwesomeIcon icon={faTimes} /></button></div></div>
        <form onSubmit={submit} className="min-h-0 flex-1 overflow-y-auto overscroll-contain"><div className="px-4 py-5 sm:px-7">
          {errors.length > 0 && <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300"><p className="mb-1 flex items-center gap-2 font-bold"><FontAwesomeIcon icon={faCircleExclamation} />Veuillez corriger les champs suivants</p><ul className="list-disc space-y-0.5 pl-6">{errors.map((e) => <li key={e}>{e}</li>)}</ul></div>}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <RHField label="Référence"><input value={form.reference} onChange={(e) => set("reference", e.target.value)} placeholder="Ex : DEV-2026-001" className={RH_FIELD_BASE} /></RHField>
            <RHField label="Type" required><SearchableSelect value={form.type} options={typeOpts} onChange={(v) => set("type", v as SalesOrderType)} placeholder="Type" searchPlaceholder="Rechercher..." className="h-11 py-0" /></RHField>
            <RHField label="Client (contact)"><SearchableSelect value={form.CrmContactId} options={contactOpts} onChange={(v) => set("CrmContactId", String(v))} placeholder="Sélectionner un contact" searchPlaceholder="Rechercher..." className="h-11 py-0" /></RHField>
            <RHField label="Nom client (libre)"><input value={form.clientName} onChange={(e) => set("clientName", e.target.value)} placeholder="Nom client si pas de contact" className={RH_FIELD_BASE} /></RHField>
            <RHField label="Date d'émission" required><input type="date" value={form.issueDate} onChange={(e) => set("issueDate", e.target.value)} className={RH_FIELD_BASE} /></RHField>
            <RHField label="Date d'échéance"><input type="date" value={form.dueDate} onChange={(e) => set("dueDate", e.target.value)} className={RH_FIELD_BASE} /></RHField>
            <RHField label="Montant total (XAF)" required><input type="number" min="0" step="1" value={form.totalAmount} onChange={(e) => set("totalAmount", e.target.value)} placeholder="0" className={RH_FIELD_BASE} /></RHField>
            <RHField label="Statut" required><SearchableSelect value={form.status} options={statusOpts} onChange={(v) => set("status", v as SalesOrderStatus)} placeholder="Statut" searchPlaceholder="Rechercher..." className="h-11 py-0" /></RHField>
            <RHField label="Entreprise" required hint={isPlatformAdmin ? "Sélectionnez l'entreprise." : "Rattaché à votre entreprise."}><SearchableSelect value={form.EnterpriseId} options={entOpts} onChange={(v) => set("EnterpriseId", String(v))} placeholder="Entreprise" searchPlaceholder="Rechercher..." className="h-11 py-0" /></RHField>
            <RHField label="Note" spanFull><textarea rows={3} value={form.note} onChange={(e) => set("note", e.target.value)} placeholder="Note..." className={RH_FIELD_BASE} /></RHField>
          </div>
        </div>
        <div className="sticky bottom-0 flex shrink-0 flex-col-reverse gap-3 border-t border-slate-200 bg-white px-4 py-4 dark:border-white/[0.07] dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-end sm:px-7">
          <button type="button" onClick={onClose} disabled={isSaving} className={cn(RH_BTN_SECONDARY, "w-full justify-center sm:w-auto")}><FontAwesomeIcon icon={faTimes} />Annuler</button>
          <button type="submit" disabled={isSaving} className={cn(RH_BTN_PRIMARY, "w-full justify-center sm:w-auto")}>{isSaving ? <ClipLoader size={15} color="#10243E" /> : <FontAwesomeIcon icon={faFloppyDisk} />}{isSaving ? "Enregistrement..." : mode === "edit" ? "Enregistrer" : "Créer le document"}</button>
        </div></form>
      </div>
    </div>
  );
}
