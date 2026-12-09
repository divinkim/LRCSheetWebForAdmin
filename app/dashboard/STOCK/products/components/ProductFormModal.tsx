"use client";
import { useMemo, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBoxOpen, faCircleExclamation, faFloppyDisk, faTimes } from "@fortawesome/free-solid-svg-icons";
import { ClipLoader } from "react-spinners";
import { cn } from "@/lib/utils";
import SearchableSelect from "@/components/SearchAbaleSelect";
import { RH_BTN_PRIMARY, RH_BTN_SECONDARY, RH_CARD, RH_FIELD_BASE, RHField } from "@/app/dashboard/ADMIN/_ui";
import type { Enterprise, StockProduct, StockProductDto, StockProductStatus } from "@/types/global";
import { PRODUCT_STATUSES } from "../hook";

type FormState = { name: string; sku: string; category: string; unit: string; purchasePrice: string; salePrice: string; stockQuantity: string; minStockLevel: string; status: StockProductStatus; description: string; EnterpriseId: string; };
const build = (e: StockProduct | null | undefined, enterprises: Enterprise[], def: number | null): FormState => e ? { name: e.name, sku: e.sku ?? "", category: e.category ?? "", unit: e.unit ?? "", purchasePrice: String(e.purchasePrice ?? ""), salePrice: String(e.salePrice ?? ""), stockQuantity: String(e.stockQuantity ?? 0), minStockLevel: String(e.minStockLevel ?? ""), status: e.status, description: e.description ?? "", EnterpriseId: String(e.EnterpriseId) } : { name: "", sku: "", category: "", unit: "", purchasePrice: "", salePrice: "", stockQuantity: "0", minStockLevel: "", status: "ACTIVE", description: "", EnterpriseId: String(def ?? enterprises[0]?.id ?? "") };

export function ProductFormModal({ mode, entry, enterprises, isPlatformAdmin, isSaving = false, defaultEnterpriseId, onClose, onSubmit }: { mode: "create" | "edit"; entry?: StockProduct | null; enterprises: Enterprise[]; isPlatformAdmin: boolean; isSaving?: boolean; defaultEnterpriseId: number | null; onClose: () => void; onSubmit: (d: StockProductDto, id?: number) => void; }) {
  const [form, setForm] = useState<FormState>(() => build(entry, enterprises, defaultEnterpriseId)); const [errors, setErrors] = useState<string[]>([]);
  const entOpts = useMemo(() => { const o = enterprises.map((e) => ({ value: e.id, title: e.name })); if (form.EnterpriseId && !enterprises.some((e) => String(e.id) === form.EnterpriseId)) o.unshift({ value: Number(form.EnterpriseId), title: `Entreprise #${form.EnterpriseId}` }); return o; }, [enterprises, form.EnterpriseId]);
  const statusOpts = useMemo(() => PRODUCT_STATUSES.map((s) => ({ value: s.value, title: s.label })), []);
  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm((p) => ({ ...p, [k]: v }));
  const submit = (ev: React.FormEvent) => { ev.preventDefault(); const errs: string[] = []; if (!form.name.trim()) errs.push("Le nom du produit est obligatoire."); if (!form.EnterpriseId) errs.push("L'entreprise est obligatoire."); if (errs.length) { setErrors(errs); return; } setErrors([]); onSubmit({ name: form.name.trim(), sku: form.sku.trim(), category: form.category.trim(), unit: form.unit.trim(), purchasePrice: form.purchasePrice === "" ? 0 : Number(form.purchasePrice), salePrice: form.salePrice === "" ? 0 : Number(form.salePrice), stockQuantity: form.stockQuantity === "" ? 0 : Number(form.stockQuantity), minStockLevel: form.minStockLevel === "" ? 0 : Number(form.minStockLevel), status: form.status, description: form.description.trim(), EnterpriseId: Number(form.EnterpriseId) || null }, mode === "edit" ? entry?.id : undefined); };
  const title = mode === "edit" ? "Modifier le produit" : "Nouveau produit";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-slate-950/50 p-2 backdrop-blur-sm sm:p-4">
      <div className={cn(RH_CARD, "flex max-h-[96dvh] w-full max-w-3xl min-w-0 flex-col overflow-hidden shadow-2xl")} role="dialog" aria-modal="true">
        <div className="flex h-1 w-full shrink-0"><div className="w-1/3 bg-[#359ADE]" /><div className="w-1/3 bg-[#FFAB02]" /><div className="w-1/3 bg-[#359ADE]/40" /></div>
        <div className="shrink-0 bg-[#10243E] px-4 py-4 sm:px-7 sm:py-5"><div className="flex items-center justify-between gap-3"><div className="flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFAB02] text-[#10243E]"><FontAwesomeIcon icon={faBoxOpen} className="text-lg" /></div><div><h2 className="text-base font-bold text-white sm:text-xl">{title}</h2><p className="mt-1 text-xs text-slate-300/75 sm:text-sm">Gérez les produits en stock.</p></div></div><button type="button" onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/10 text-white hover:bg-white/20"><FontAwesomeIcon icon={faTimes} /></button></div></div>
        <form onSubmit={submit} className="min-h-0 flex-1 overflow-y-auto overscroll-contain"><div className="px-4 py-5 sm:px-7">
          {errors.length > 0 && <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300"><p className="mb-1 flex items-center gap-2 font-bold"><FontAwesomeIcon icon={faCircleExclamation} />Veuillez corriger les champs suivants</p><ul className="list-disc space-y-0.5 pl-6">{errors.map((e) => <li key={e}>{e}</li>)}</ul></div>}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <RHField label="Nom du produit" required spanFull><input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Nom du produit" className={RH_FIELD_BASE} autoFocus /></RHField>
            <RHField label="SKU / Référence"><input value={form.sku} onChange={(e) => set("sku", e.target.value)} placeholder="SKU" className={RH_FIELD_BASE} /></RHField>
            <RHField label="Catégorie"><input value={form.category} onChange={(e) => set("category", e.target.value)} placeholder="Catégorie" className={RH_FIELD_BASE} /></RHField>
            <RHField label="Unité"><input value={form.unit} onChange={(e) => set("unit", e.target.value)} placeholder="Ex : pièce, kg, litre" className={RH_FIELD_BASE} /></RHField>
            <RHField label="Statut"><SearchableSelect value={form.status} options={statusOpts} onChange={(v) => set("status", v as StockProductStatus)} placeholder="Statut" searchPlaceholder="Rechercher..." className="h-11 py-0" /></RHField>
            <RHField label="Prix d'achat (XAF)"><input type="number" min="0" step="1" value={form.purchasePrice} onChange={(e) => set("purchasePrice", e.target.value)} placeholder="0" className={RH_FIELD_BASE} /></RHField>
            <RHField label="Prix de vente (XAF)"><input type="number" min="0" step="1" value={form.salePrice} onChange={(e) => set("salePrice", e.target.value)} placeholder="0" className={RH_FIELD_BASE} /></RHField>
            <RHField label="Stock initial / actuel"><input type="number" min="0" step="1" value={form.stockQuantity} onChange={(e) => set("stockQuantity", e.target.value)} placeholder="0" className={RH_FIELD_BASE} /></RHField>
            <RHField label="Seuil minimum"><input type="number" min="0" step="1" value={form.minStockLevel} onChange={(e) => set("minStockLevel", e.target.value)} placeholder="0" className={RH_FIELD_BASE} /></RHField>
            <RHField label="Entreprise" required hint={isPlatformAdmin ? "Sélectionnez l'entreprise." : "Rattaché à votre entreprise."}><SearchableSelect value={form.EnterpriseId} options={entOpts} onChange={(v) => set("EnterpriseId", String(v))} placeholder="Entreprise" searchPlaceholder="Rechercher..." className="h-11 py-0" /></RHField>
            <RHField label="Description" spanFull><textarea rows={3} value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="Description..." className={RH_FIELD_BASE} /></RHField>
          </div>
        </div>
        <div className="sticky bottom-0 flex shrink-0 flex-col-reverse gap-3 border-t border-slate-200 bg-white px-4 py-4 dark:border-white/[0.07] dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-end sm:px-7">
          <button type="button" onClick={onClose} disabled={isSaving} className={cn(RH_BTN_SECONDARY, "w-full justify-center sm:w-auto")}><FontAwesomeIcon icon={faTimes} />Annuler</button>
          <button type="submit" disabled={isSaving} className={cn(RH_BTN_PRIMARY, "w-full justify-center sm:w-auto")}>{isSaving ? <ClipLoader size={15} color="#10243E" /> : <FontAwesomeIcon icon={faFloppyDisk} />}{isSaving ? "Enregistrement..." : mode === "edit" ? "Enregistrer" : "Créer le produit"}</button>
        </div></form>
      </div>
    </div>
  );
}
