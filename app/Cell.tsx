"use client";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { ReactNode } from "react";

interface CellProps {
  label: string;
  action?: ReactNode;
  error?: string | null;
  icon: IconDefinition;
  children: ReactNode;
}

export default function Cell({
  label,
  action = null,
  error,
  icon,
  children,
}: CellProps) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3">
        <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">
          {label}
        </span>
        {action}
      </div>

      <div
        className={`
          group relative rounded-xl border bg-white shadow-sm
          transition-all duration-200
          focus-within:border-[#1D6FF2] focus-within:bg-white
          focus-within:ring-4 focus-within:ring-[#1D6FF2]/10
          ${
            error
              ? "border-rose-300 ring-2 ring-rose-100"
              : "border-slate-200 hover:border-[#1D6FF2]/40"
          }
        `}
      >
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
          <FontAwesomeIcon
            icon={icon}
            className="text-sm text-slate-400 transition-colors group-focus-within:text-[#1D6FF2]"
          />
        </div>

        {children}

        <span className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 rounded-full bg-gradient-to-r from-[#1D6FF2] to-[#38BDF8] transition-transform duration-300 group-focus-within:scale-x-100" />
      </div>

      {error && (
        <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-rose-500">
          <span className="font-bold">•</span>
          {error}
        </p>
      )}
    </div>
  );
}
