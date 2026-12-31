import type {
  PayrollException,
  PayrollExceptionCode,
  PayrollItsBracket,
  PayrollRegulatoryLine,
  PayrollRegulatoryResult,
  PayrollRemuneration,
  PayrollRoundingMode,
} from "@/types/payroll";

export const PAYROLL_DEFAULT_ITS_BRACKETS: PayrollItsBracket[] = [
  { limit: 100000, rate: 0 },
  { limit: 300000, rate: 5 },
  { limit: 500000, rate: 10 },
  { limit: 700000, rate: 15 },
  { limit: 1000000, rate: 20 },
  { limit: 0, rate: 25 },
];

export const PAYROLL_ROUNDING_LABELS: Record<PayrollRoundingMode, string> = {
  UNIT: "Unité (FCFA)",
  TEN: "Dizaine (10 FCFA)",
  HUNDRED: "Centaine (100 FCFA)",
};

export const PAYROLL_EXCEPTION_LABELS: Record<PayrollExceptionCode, string> = {
  EXEMPT_CNSS: "Exonération CNSS (salariale & patronale)",
  NO_CEILING_CNSS: "CNSS sans plafond",
  CUSTOM_CNSS_CEILING: "Plafond CNSS personnalisé",
  EXEMPT_CFP: "Exonération CFP",
  EXEMPT_ITS: "Exonération ITS / IRPP",
  CUSTOM_ITS_RATE: "Taux ITS / IRPP personnalisé",
  EXEMPT_RPP: "Exonération RPP & retenue légale",
};

export type PayrollItsMode = "EXEMPT" | "CUSTOM" | "FLAT" | "BRACKETS";

export interface PayrollRegulatoryContext {
  roundingMode: PayrollRoundingMode;
  brackets: PayrollItsBracket[];
  appliedExceptions: PayrollException[];
  hasException: (code: PayrollExceptionCode) => boolean;
  cnssCeiling: number;
  cfpCeiling: number;
  cnssBase: number;
  cfpBase: number;
  itsBase: number;
  itsMode: PayrollItsMode;
  itsRate: number;
  itsRaw: number;
  rppRaw: number;
  legalRaw: number;
  employerContributionRaw: number;
}

const toPositive = (value: unknown): number => {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : 0;
};

const toNumber = (value: unknown): number => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

export function roundRegulatoryAmount(value: number, mode: PayrollRoundingMode): number {
  const step = mode === "HUNDRED" ? 100 : mode === "TEN" ? 10 : 1;
  const rounded = Math.sign(toNumber(value)) * Math.round(Math.abs(toNumber(value)) / step) * step;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function computeItsByBrackets(base: number, brackets: PayrollItsBracket[]): number {
  const taxableBase = Math.max(0, toNumber(base));
  const ordered = brackets
    .filter((bracket) => Number.isFinite(Number(bracket.rate)) && Number(bracket.rate) >= 0)
    .sort((a, b) => (toPositive(a.limit) || Number.POSITIVE_INFINITY) - (toPositive(b.limit) || Number.POSITIVE_INFINITY));

  if (ordered.length === 0 || taxableBase === 0) return 0;

  let lower = 0;
  let tax = 0;
  for (const bracket of ordered) {
    if (lower >= taxableBase) break;
    const upper = toPositive(bracket.limit) || Number.POSITIVE_INFINITY;
    const slice = Math.min(taxableBase, upper) - lower;
    if (slice > 0) tax += (slice * toPositive(bracket.rate)) / 100;
    lower = upper;
  }
  return tax;
}

export function resolveRegulatoryContext(
  remuneration: PayrollRemuneration,
  taxableBase: number,
  gross: number
): PayrollRegulatoryContext {
  const base = Math.max(0, toNumber(taxableBase));
  const grossAmount = Math.max(0, toNumber(gross));
  const roundingMode: PayrollRoundingMode = remuneration.roundingMode ?? "UNIT";
  const brackets = remuneration.itsBrackets?.length
    ? remuneration.itsBrackets
    : PAYROLL_DEFAULT_ITS_BRACKETS;

  const exceptionByCode = new Map<PayrollExceptionCode, PayrollException>();
  for (const exception of remuneration.exceptions ?? []) {
    if (exception?.active) exceptionByCode.set(exception.code, exception);
  }
  const hasException = (code: PayrollExceptionCode) => exceptionByCode.has(code);
  const appliedExceptions = Array.from(exceptionByCode.values());

  const cnssUncapped = hasException("NO_CEILING_CNSS");
  const customCeiling = exceptionByCode.get("CUSTOM_CNSS_CEILING");
  const cnssCeiling = hasException("EXEMPT_CNSS") || cnssUncapped
    ? 0
    : customCeiling && toPositive(customCeiling.ceiling) > 0
      ? toPositive(customCeiling.ceiling)
      : toPositive(remuneration.cnssCeiling);
  const cfpCeiling = hasException("EXEMPT_CFP") ? 0 : toPositive(remuneration.cfpCeiling);

  const cnssBase = hasException("EXEMPT_CNSS")
    ? 0
    : Math.min(base, cnssCeiling || Number.POSITIVE_INFINITY);
  const cfpBase = hasException("EXEMPT_CFP")
    ? 0
    : Math.min(base, cfpCeiling || Number.POSITIVE_INFINITY);
  const itsBase = Math.max(0, base - toPositive(remuneration.itsAbattement));

  const customIts = exceptionByCode.get("CUSTOM_ITS_RATE");
  const flatItsRate = toPositive(remuneration.irppRate);
  let itsMode: PayrollItsMode = "BRACKETS";
  let itsRate = 0;
  let itsRaw = 0;

  if (hasException("EXEMPT_ITS")) {
    itsMode = "EXEMPT";
  } else if (customIts && customIts.rate !== undefined && toNumber(customIts.rate) >= 0) {
    itsMode = "CUSTOM";
    itsRate = toPositive(customIts.rate);
    itsRaw = (itsBase * itsRate) / 100;
  } else if (flatItsRate > 0) {
    itsMode = "FLAT";
    itsRate = flatItsRate;
    itsRaw = (itsBase * flatItsRate) / 100;
  } else {
    itsRaw = computeItsByBrackets(itsBase, brackets);
  }

  const rppExempt = hasException("EXEMPT_RPP");
  const rppRate = toPositive(remuneration.rppRate);
  const rppRaw = rppExempt
    ? 0
    : (itsBase * rppRate) / 100 + toPositive(remuneration.rppFixedAmount);
  const legalRaw = rppExempt ? 0 : toPositive(remuneration.legalDeduction);
  const employerContributionRaw =
    (grossAmount * toPositive(remuneration.employerContributionRate)) / 100;

  return {
    roundingMode,
    brackets,
    appliedExceptions,
    hasException,
    cnssCeiling,
    cfpCeiling,
    cnssBase,
    cfpBase,
    itsBase,
    itsMode,
    itsRate,
    itsRaw,
    rppRaw,
    legalRaw,
    employerContributionRaw,
  };
}

export function computeRegulatoryResult(
  remuneration: PayrollRemuneration,
  taxableBase: number,
  gross: number
): PayrollRegulatoryResult {
  const ctx = resolveRegulatoryContext(remuneration, taxableBase, gross);
  const round = (value: number) => roundRegulatoryAmount(value, ctx.roundingMode);

  const cnssEmployeeRate = toPositive(remuneration.cnssEmployeeRate);
  const cnssEmployerRate = toPositive(remuneration.cnssEmployerRate);
  const cfpEmployeeRate = toPositive(remuneration.cfpEmployeeRate);
  const cfpEmployerRate = toPositive(remuneration.cfpRate);
  const employerContributionRate = toPositive(remuneration.employerContributionRate);
  const rppRate = toPositive(remuneration.rppRate);
  const otherDeductions = toPositive(remuneration.otherDeductions);
  const adjustments = remuneration.adjustments ?? [];

  const employeeLines: PayrollRegulatoryLine[] = [];
  const employerLines: PayrollRegulatoryLine[] = [];

  const pushLine = (
    target: PayrollRegulatoryLine[],
    line: Omit<PayrollRegulatoryLine, "amount"> & { rawAmount: number; alwaysShow?: boolean }
  ) => {
    const amount = round(line.rawAmount);
    if (amount !== 0 || line.alwaysShow) {
      const { rawAmount: _rawAmount, alwaysShow: _alwaysShow, ...rest } = line;
      target.push({ ...rest, amount });
    }
  };

  const cnssCapped =
    ctx.cnssCeiling > 0 && taxableBase > ctx.cnssCeiling && !ctx.hasException("EXEMPT_CNSS");
  const cfpCapped =
    ctx.cfpCeiling > 0 && taxableBase > ctx.cfpCeiling && !ctx.hasException("EXEMPT_CFP");
  const cnssException = ctx.hasException("EXEMPT_CNSS") ? "EXEMPT_CNSS" : undefined;
  const cfpException = ctx.hasException("EXEMPT_CFP") ? "EXEMPT_CFP" : undefined;
  const itsException = ctx.hasException("EXEMPT_ITS")
    ? "EXEMPT_ITS"
    : ctx.itsMode === "CUSTOM"
      ? "CUSTOM_ITS_RATE"
      : undefined;
  const rppException = ctx.hasException("EXEMPT_RPP") ? "EXEMPT_RPP" : undefined;

  pushLine(employeeLines, {
    code: "CNSS_EMPLOYEE",
    label: "CNSS part salariale",
    side: "EMPLOYEE",
    category: "CNSS",
    base: ctx.cnssBase,
    rate: cnssEmployeeRate,
    rawAmount: (ctx.cnssBase * cnssEmployeeRate) / 100,
    capped: cnssCapped,
    exceptionCode: cnssException,
    alwaysShow: true,
  });

  pushLine(employeeLines, {
    code: "CFP_EMPLOYEE",
    label: "CFP part salariale",
    side: "EMPLOYEE",
    category: "CFP",
    base: ctx.cfpBase,
    rate: cfpEmployeeRate,
    rawAmount: (ctx.cfpBase * cfpEmployeeRate) / 100,
    capped: cfpCapped,
    exceptionCode: cfpException,
  });

  pushLine(employeeLines, {
    code: "ITS",
    label: "ITS / IRPP (retenue légale)",
    side: "EMPLOYEE",
    category: "ITS",
    base: ctx.itsBase,
    rate: ctx.itsRate,
    rawAmount: ctx.itsRaw,
    exceptionCode: itsException,
  });

  pushLine(employeeLines, {
    code: "RPP",
    label: "RPP / prévoyance",
    side: "EMPLOYEE",
    category: "RPP",
    base: ctx.itsBase,
    rate: rppRate,
    rawAmount: ctx.rppRaw,
    exceptionCode: rppException,
  });

  pushLine(employeeLines, {
    code: "LEGAL_DEDUCTION",
    label: "Autre retenue légale",
    side: "EMPLOYEE",
    category: "LEGAL",
    base: gross,
    rate: 0,
    rawAmount: ctx.legalRaw,
    exceptionCode: rppException,
  });

  pushLine(employeeLines, {
    code: "OTHER_DEDUCTIONS",
    label: "Autres retenues",
    side: "EMPLOYEE",
    category: "LEGAL",
    base: gross,
    rate: 0,
    rawAmount: otherDeductions,
  });

  pushLine(employerLines, {
    code: "CNSS_EMPLOYER",
    label: "CNSS part patronale",
    side: "EMPLOYER",
    category: "CNSS",
    base: ctx.cnssBase,
    rate: cnssEmployerRate,
    rawAmount: (ctx.cnssBase * cnssEmployerRate) / 100,
    capped: cnssCapped,
    exceptionCode: cnssException,
    alwaysShow: true,
  });

  pushLine(employerLines, {
    code: "CFP_EMPLOYER",
    label: "CFP / contribution formation",
    side: "EMPLOYER",
    category: "CFP",
    base: ctx.cfpBase,
    rate: cfpEmployerRate,
    rawAmount: (ctx.cfpBase * cfpEmployerRate) / 100,
    capped: cfpCapped,
    exceptionCode: cfpException,
  });

  pushLine(employerLines, {
    code: "EMPLOYER_CONTRIBUTION",
    label: remuneration.employerContributionLabel?.trim() || "Contribution employeur",
    side: "EMPLOYER",
    category: "EMPLOYER_CONTRIBUTION",
    base: gross,
    rate: employerContributionRate,
    rawAmount: ctx.employerContributionRaw,
  });

  const employeeRawTotal =
    (ctx.cnssBase * cnssEmployeeRate) / 100 +
    (ctx.cfpBase * cfpEmployeeRate) / 100 +
    ctx.itsRaw +
    ctx.rppRaw +
    ctx.legalRaw +
    otherDeductions +
    adjustments
      .filter((adjustment) => adjustment.side === "EMPLOYEE")
      .reduce((sum, adjustment) => sum + toNumber(adjustment.amount), 0);

  for (const adjustment of adjustments) {
    pushLine(adjustment.side === "EMPLOYER" ? employerLines : employeeLines, {
      code: `ADJUSTMENT_${adjustment.id}`,
      label: `Régularisation · ${adjustment.label}`,
      side: adjustment.side,
      category: "ADJUSTMENT",
      base: 0,
      rate: 0,
      rawAmount: toNumber(adjustment.amount),
      alwaysShow: true,
    });
  }

  const roundedEmployeeTotal = employeeLines.reduce((sum, line) => sum + line.amount, 0);
  const roundingDelta = round(employeeRawTotal) - roundedEmployeeTotal;
  if (roundingDelta !== 0) {
    employeeLines.push({
      code: "ROUNDING_DELTA",
      label: "Arrondi / régularisation de calcul",
      side: "EMPLOYEE",
      category: "ROUNDING",
      base: 0,
      rate: 0,
      amount: roundingDelta,
    });
  }

  return {
    employeeLines,
    employerLines,
    totalEmployee: employeeLines.reduce((sum, line) => sum + line.amount, 0),
    totalEmployer: employerLines.reduce((sum, line) => sum + line.amount, 0),
    roundingMode: ctx.roundingMode,
    roundingDelta,
    appliedExceptions: ctx.appliedExceptions,
    itsBrackets: ctx.brackets,
  };
}
