"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, XCircle, X, Loader2 } from "lucide-react";
import { RH_FIELD_BASE, RH_BTN_SECONDARY } from "@/app/dashboard/COM/_ui";

export type DecisionAction = "ACCEPTED" | "DENIED";

interface DecisionDialogProps {
    open: boolean;
    action: DecisionAction;
    notificationTitle: string;
    submitting: boolean;
    error: string | null;
    onConfirm: (comment: string) => void;
    onClose: () => void;
}

export default function DecisionDialog({
    open,
    action,
    notificationTitle,
    submitting,
    error,
    onConfirm,
    onClose,
}: DecisionDialogProps) {
    const [comment, setComment] = useState("");
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const isAccept = action === "ACCEPTED";
    // Commentaire facultatif pour une acceptation, obligatoire pour un refus
    const commentRequired = !isAccept;
    const canSubmit = !submitting && (!commentRequired || comment.trim().length > 0);

    // Réinitialise le champ à chaque ouverture + focus
    useEffect(() => {
        if (open) {
            setComment("");
            setTimeout(() => textareaRef.current?.focus(), 0);
        }
    }, [open, action]);

    // Fermeture avec Échap
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape" && !submitting) onClose();
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [open, submitting, onClose]);

    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="decision-dialog-title"
        >
            <div
                className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
                onClick={() => !submitting && onClose()}
            />

            <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl dark:border-white/[0.07] dark:bg-[#101d32]">
                <div className="h-0.5 bg-gradient-to-r from-[#359ADE] via-[#359ADE]/70 to-[#FFAB02]" />

                <div className="p-6">
                    <button
                        onClick={onClose}
                        disabled={submitting}
                        aria-label="Fermer"
                        className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
                    >
                        <X className="h-4 w-4" />
                    </button>

                    <div className="flex items-start gap-4">
                        <div
                            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ${
                                isAccept
                                    ? "bg-emerald-500/10 text-emerald-600 ring-emerald-500/20 dark:text-emerald-400"
                                    : "bg-rose-500/10 text-rose-600 ring-rose-500/20 dark:text-rose-400"
                            }`}
                        >
                            {isAccept ? <CheckCircle2 className="h-5 w-5" /> : <XCircle className="h-5 w-5" />}
                        </div>
                        <div className="min-w-0">
                            <h2
                                id="decision-dialog-title"
                                className="text-lg font-bold text-slate-900 dark:text-white"
                            >
                                {isAccept ? "Accepter la demande" : "Refuser la demande"}
                            </h2>
                            <p className="mt-0.5 truncate text-sm text-slate-500 dark:text-slate-400">
                                {notificationTitle || "Notification sans titre"}
                            </p>
                        </div>
                    </div>

                    <label
                        htmlFor="decision-comment"
                        className="mt-5 block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300"
                    >
                        Commentaire {commentRequired ? <span className="text-rose-600">*</span> : "(facultatif)"}
                    </label>
                    <textarea
                        id="decision-comment"
                        ref={textareaRef}
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        disabled={submitting}
                        rows={4}
                        placeholder={
                            isAccept
                                ? "Ajoutez un message pour l'utilisateur…"
                                : "Expliquez la raison du refus…"
                        }
                        className={`${RH_FIELD_BASE} mt-1.5 resize-none disabled:opacity-60`}
                    />

                    {error && (
                        <p role="alert" className="mt-3 text-sm text-rose-600 dark:text-rose-400">
                            {error}
                        </p>
                    )}

                    <div className="mt-6 flex justify-end gap-2">
                        <button
                            onClick={onClose}
                            disabled={submitting}
                            className={RH_BTN_SECONDARY}
                        >
                            Annuler
                        </button>
                        <button
                            onClick={() => onConfirm(comment.trim())}
                            disabled={!canSubmit}
                            className={`inline-flex h-11 items-center gap-2 rounded-xl px-5 text-xs font-bold text-white shadow-md transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
                                isAccept
                                    ? "bg-emerald-600 shadow-emerald-600/20 hover:bg-emerald-700 focus-visible:ring-emerald-600"
                                    : "bg-rose-600 shadow-rose-600/20 hover:bg-rose-700 focus-visible:ring-rose-600"
                            }`}
                        >
                            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                            {isAccept ? "Confirmer l'acceptation" : "Confirmer le refus"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
