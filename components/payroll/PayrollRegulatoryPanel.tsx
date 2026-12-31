"use client";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBalanceScale, faCircleInfo, faLock, faScaleBalanced } from "@fortawesome/free-solid-svg-icons";

import { maskPayrollValue } from "@/lib/payroll-access";
import { formatPayrollAmount } from "@/lib/payroll";
import { PAYROLL_EXCEPTION_LABELS, PAYROLL_ROUNDING_LABELS } from "@/lib/payroll-regulatory";
import type { PayrollAccess, PayrollBreakdown, PayrollRegulatoryLine } from "@/types/payroll";

type Props = {
  breakdown: PayrollBreakdown;
  access: Pick<PayrollAccess, "canViewSensitive">;
  compact?: boolean;
};

export default function PayrollRegulatoryPanel({ breakdown, access, compact = false }: Props) {
  const show = access.canViewSensitive;
  const amount = (value: number) => (show ? formatPayrollAmount(value) : maskPayrollValue(value, "amount"));
  const signed = (value: number) =>
    show ? `${value < 0 ? "-" : ""}${formatPayrollAmount(Math.abs(value))}` : maskPayrollValue(value, "amount");
  const regulatory = breakdown.regulatory;

  const renderTable = (title: string, lines: PayrollRegulatoryLine[], total: number, tone: string) => (
    <div className="rounded-xl border border-slate-200/80 bg-white p-4 dark:border-white/10 dark:bg-[#101d32]">
      <p className={`mb-3 flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.14em] ${tone}`}>
        <FontAwesomeIcon icon={faScaleBalanced} /> {title}
      </p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[460px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-[10px] uppercase tracking-wider text-slate-400 dark:border-white/10">
              <th className="pb-2 font-bold">Cotisation / retenue</th>
              <th className="pb-2 text-right font-bold">Assiette</th>
              <th className="pb-2 text-right font-bold">Taux</th>
              <th className="pb-2 text-right font-bold">Montant</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
            {lines.map((line) => (
              <tr key={line.code}>
                <td className="py-2 pr-2 font-semibold text-slate-700 dark:text-slate-200">
                  {line.label}
                  {line.capped && (
                    <span className="ml-1.5 rounded bg-amber-100 px-1 py-0.5 text-[9px] font-bold text-amber-800 dark:bg-amber-900/50 dark:text-amber-300">
                      Plafonné
                    </span>
                  )}
                  {line.exceptionCode && (
                    <span className="ml-1.5 rounded bg-slate-100 px-1 py-0.5 text-[9px] font-bold text-slate-600 dark:bg-white/10 dark:text-slate-300">
                      {PAYROLL_EXCEPTION_LABELS[line.exceptionCode]}
                    </span>
                  )}
                </td>
                <td className="py-2 text-right tabular-nums text-slate-500 dark:text-slate-400">
                  {line.base > 0 ? amount(line.base) : "—"}
                </td>
                <td className="py-2 text-right tabular-nums text-slate-500 dark:text-slate-400">
                  {line.rate > 0
                    ? `${line.rate}%`
                    : line.exceptionCode === "EXEMPT_ITS"
                      ? "Exonéré"
                      : line.base > 0
                        ? "Barème"
                        : "—"}
                </td>
                <td className="py-2 text-right font-bold tabular-nums text-slate-900 dark:text-white">
                  {signed(line.amount)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-slate-200 font-extrabold text-[#10243E] dark:border-white/10 dark:text-white">
              <td className="pt-2.5" colSpan={3}>Total {title.toLowerCase()}</td>
              <td className="pt-2.5 text-right tabular-nums">{amount(total)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );

  return (
    <div className={compact ? "space-y-3" : "space-y-4"}>
      {!show && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
          <FontAwesomeIcon icon={faLock} />
          Les montants réglementaires sont masqués pour ce rôle.
        </div>
      )}

      {renderTable("Part salariale", regulatory.employeeLines, regulatory.totalEmployee, "text-[#359ADE] dark:text-[#8ccfff]")}
      {renderTable("Part patronale", regulatory.employerLines, regulatory.totalEmployer, "text-emerald-600 dark:text-emerald-400")}

      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200/80 bg-white p-4 dark:border-white/10 dark:bg-[#101d32]">
          <p className="mb-2 flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#359ADE] dark:text-[#8ccfff]">
            <FontAwesomeIcon icon={faBalanceScale} /> Arrondis & barème ITS
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Arrondi appliqué : <strong>{PAYROLL_ROUNDING_LABELS[regulatory.roundingMode]}</strong>
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            Écart d'arrondi / régularisation : <strong className="tabular-nums">{signed(regulatory.roundingDelta)}</strong>
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            Régularisations saisies : <strong className="tabular-nums">{signed(breakdown.charges.adjustmentsTotal)}</strong>
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {regulatory.itsBrackets.map((bracket, index) => (
              <span
                key={`${bracket.limit}-${index}`}
                className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-600 dark:bg-white/10 dark:text-slate-300"
              >
                ≤ {bracket.limit > 0 ? amount(bracket.limit) : "∞"} : {bracket.rate}%
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white p-4 dark:border-white/10 dark:bg-[#101d32]">
          <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#359ADE] dark:text-[#8ccfff]">
            Exceptions appliquées
          </p>
          {regulatory.appliedExceptions.length > 0 ? (
            <ul className="space-y-2">
              {regulatory.appliedExceptions.map((exception) => (
                <li key={exception.code} className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:bg-amber-950/30 dark:text-amber-300">
                  <p className="font-bold">{PAYROLL_EXCEPTION_LABELS[exception.code]}</p>
                  {exception.reason && <p className="mt-0.5 text-[11px] opacity-80">{exception.reason}</p>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-400">Aucune exception active pour ce dossier.</p>
          )}
          <p className="mt-3 flex items-start gap-1.5 text-[10px] leading-relaxed text-slate-400">
            <FontAwesomeIcon icon={faCircleInfo} className="mt-0.5 shrink-0" />
            Les taux, plafonds et tranches ITS sont configurables par dossier ; vérifier leur conformité avant validation.
          </p>
        </div>
      </div>
    </div>
  );
}
