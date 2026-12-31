"use client";

import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowsTurnRight, faBalanceScale, faCircleInfo, faLock, faShieldHalved } from "@fortawesome/free-solid-svg-icons";

import PayrollRegulatoryPanel from "@/components/payroll/PayrollRegulatoryPanel";
import { maskPayrollValue } from "@/lib/payroll-access";
import { formatPayrollAmount } from "@/lib/payroll";
import type { PayrollAccess, PayrollBreakdown } from "@/types/payroll";

type Props = {
  breakdown: PayrollBreakdown;
  access: Pick<PayrollAccess, "canViewSensitive">;
  compact?: boolean;
};

export default function PayrollBreakdownPanel({ breakdown, access, compact = false }: Props) {
  const [showRegulatory, setShowRegulatory] = useState(false);
  const show = access.canViewSensitive;
  const amount = (value: number) => (show ? formatPayrollAmount(value) : maskPayrollValue(value, "amount"));
  const signedAmount = (value: number) =>
    show
      ? `${value < 0 ? "-" : ""}${formatPayrollAmount(Math.abs(value))}`
      : maskPayrollValue(value, "amount");

  const totalRow = "flex items-center justify-between gap-3 rounded-lg bg-[#10243E] px-3 py-2.5 text-xs font-extrabold text-white";
  const lineRow = "flex items-center justify-between gap-3 px-1 py-1.5 text-xs";
  const box = "rounded-xl border border-slate-200/80 bg-white p-4 dark:border-white/10 dark:bg-[#101d32]";
  const heading = "mb-3 flex items-center justify-between gap-2 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#359ADE] dark:text-[#8ccfff]";
  const lineRate = (code: string) =>
    breakdown.regulatory.employeeLines.find((line) => line.code === code)?.rate ??
    breakdown.regulatory.employerLines.find((line) => line.code === code)?.rate ??
    0;

  return (
    <div className={compact ? "space-y-3" : "space-y-4"}>
      {!show && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
          <FontAwesomeIcon icon={faLock} />
          Les montants du calcul de base sont masqués pour ce rôle.
        </div>
      )}

      <div className={box}>
        <p className={heading}>1. Rémunérations & brut</p>
        <div className="divide-y divide-slate-100 dark:divide-white/[0.05]">
          {breakdown.earnings.map((line) => (
            <div key={line.code} className={lineRow}>
              <span className="text-slate-600 dark:text-slate-300">{line.label}</span>
              <span className={`font-semibold tabular-nums ${line.amount < 0 ? "text-rose-600 dark:text-rose-400" : "text-slate-900 dark:text-white"}`}>
                {signedAmount(line.amount)}
              </span>
            </div>
          ))}
        </div>
        <div className={`${totalRow} mt-3`}>
          <span>Salaire brut</span>
          <span className="text-[#FFAB02]">{amount(breakdown.gross)}</span>
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <div className={box}>
          <p className={heading}>2. Éléments exonérés & imposables</p>
          <div className={lineRow}>
            <span>Éléments exonérés du brut</span>
            <span className="font-bold tabular-nums text-slate-900 dark:text-white">
              -{amount(breakdown.exemptEarnings)}
            </span>
          </div>
          <div className={lineRow}>
            <span>Remboursements de frais (hors brut)</span>
            <span className="font-bold tabular-nums text-slate-900 dark:text-white">
              +{amount(breakdown.reimbursements)}
            </span>
          </div>
          <div className={`${totalRow} mt-2`}>
            <span>Base imposable</span>
            <span className="text-[#FFAB02]">{amount(breakdown.taxableBase)}</span>
          </div>
        </div>

        <div className={box}>
          <p className={heading}>
            <span>3. Assiettes sociales & plafonds</span>
            <FontAwesomeIcon icon={faShieldHalved} />
          </p>
          {[
            { label: "Assiette CNSS", value: breakdown.socialBases.cnss, cap: breakdown.socialBases.cnssCeiling, capped: breakdown.socialBases.cnssCapped, rate: `${lineRate("CNSS_EMPLOYEE")}% sal. / ${lineRate("CNSS_EMPLOYER")}% pat.` },
            { label: "Assiette CFP", value: breakdown.socialBases.cfp, cap: breakdown.socialBases.cfpCeiling, capped: breakdown.socialBases.cfpCapped, rate: `${lineRate("CFP_EMPLOYER")}%` },
            { label: "Assiette ITS / IRPP", value: breakdown.socialBases.irpp, cap: 0, capped: false, rate: lineRate("ITS") > 0 ? `${lineRate("ITS")}%` : "Barème progressif" },
          ].map((item) => (
            <div key={item.label} className="border-b border-slate-100 py-2 last:border-0 dark:border-white/[0.05]">
              <div className={lineRow}>
                <span className="font-semibold text-slate-700 dark:text-slate-200">{item.label}</span>
                <span className="font-bold tabular-nums text-slate-900 dark:text-white">{amount(item.value)}</span>
              </div>
              <p className="px-1 text-[10px] text-slate-400">
                {item.rate}
                {item.cap > 0 ? ` · Plafond ${amount(item.cap)}` : " · Sans plafond"}
                {item.capped ? " · Plafond appliqué" : ""}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <div className={box}>
          <p className={heading}>4. Cotisations & retenues salariales</p>
          <div className="divide-y divide-slate-100 dark:divide-white/[0.05]">
            {breakdown.regulatory.employeeLines.map((line) => (
              <div key={line.code} className={lineRow}>
                <span className="text-slate-600 dark:text-slate-300">{line.label}</span>
                <span
                  className={`font-semibold tabular-nums ${
                    line.amount < 0
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-rose-600 dark:text-rose-400"
                  }`}
                >
                  {signedAmount(-line.amount)}
                </span>
              </div>
            ))}
            {breakdown.advances > 0 && (
              <div className={lineRow}>
                <span className="text-slate-600 dark:text-slate-300">Avances sur salaire</span>
                <span className="font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                  -{amount(breakdown.advances)}
                </span>
              </div>
            )}
          </div>
          <div className={`${totalRow} mt-2`}>
            <span>Total retenues</span>
            <span>{amount(breakdown.charges.totalEmployeeDeductions + breakdown.advances)}</span>
          </div>
        </div>

        <div className={box}>
          <p className={heading}>5. Charges patronales & net à payer</p>
          <div className="divide-y divide-slate-100 dark:divide-white/[0.05]">
            {breakdown.regulatory.employerLines.map((line) => (
              <div key={line.code} className={lineRow}>
                <span className="text-slate-600 dark:text-slate-300">{line.label}</span>
                <span className="font-semibold tabular-nums text-slate-900 dark:text-white">
                  {signedAmount(line.amount)}
                </span>
              </div>
            ))}
          </div>
          <div className={`${totalRow} mt-2`}>
            <span>Total charges patronales</span>
            <span>{amount(breakdown.charges.totalEmployerCharges)}</span>
          </div>
          <div className={lineRow}>
            <span>Coût total employeur</span>
            <span className="font-bold tabular-nums">{amount(breakdown.totalEmployerCost)}</span>
          </div>
          <div className={`${totalRow} mt-2`}>
            <span className="flex items-center gap-2">
              <FontAwesomeIcon icon={faArrowsTurnRight} /> Net à payer
            </span>
            <span className="text-[#FFAB02]">{amount(breakdown.netToPay)}</span>
          </div>
          <p className="mt-2 flex items-start gap-1.5 text-[10px] leading-relaxed text-slate-400">
            <FontAwesomeIcon icon={faCircleInfo} className="mt-0.5 shrink-0" />
            Les plafonds, taux, arrondis et exceptions sont configurés par dossier ; la valeur 0 désigne l'absence de plafond.
          </p>
        </div>
      </div>

      <div className={box}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className={`${heading} mb-0`}>
            <span>6. Calcul réglementaire détaillé</span>
            <FontAwesomeIcon icon={faBalanceScale} />
          </p>
          <button
            type="button"
            onClick={() => setShowRegulatory((previous) => !previous)}
            className="text-[11px] font-bold text-[#359ADE] hover:underline dark:text-[#8ccfff]"
          >
            {showRegulatory ? "Masquer les cotisations réglementaires" : "Afficher les cotisations réglementaires"}
          </button>
        </div>
        {showRegulatory && (
          <div className="mt-3">
            <PayrollRegulatoryPanel breakdown={breakdown} access={access} compact />
          </div>
        )}
      </div>
    </div>
  );
}
