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
  return Math.round(value / step) * step;
}

export function computeItsByBrackets(base: number, brackets: PayrollItsBracket[]): number {
  const ordered = brackets
    .filter((bracket) => toNumber(bracket.rate) >= 0)
    .sort((a, b) => (a.limit === 0 ? Number.POSITIVE_INFINITY : a.limit) - (b.limit === 0 ? Number.POSITIVE_INFINITY : b.limit));

  if (ordered.length === 0) return 0;

  let lower = 0;
  let tax = 0;
  for (const bracket of ordered) {
    const upper = toPositive(bracket.limit) || Number.POSITIVE_INFINITY;
    if (base <= lower) break;
    const slice = Math.min(base, upper) - lower;
    if (slice > 0) tax += (slice * toPositive(bracket.rate)) / 100;
    lower = upper;
  }
  return tax;
}

export function computeRegulatoryResult(
  remuneration: PayrollRemuneration,
  taxableBase: number,
  gross: number
): PayrollRegulatoryResult {
  const mode: PayrollRoundingMode = remuneration.roundingMode ?? "UNIT";
  const round = (value: number) => roundRegulatoryAmount(value, mode);
  const brackets = remuneration.itsBrackets?.length
    ? remuneration.itsBrackets
    : PAYROLL_DEFAULT_ITS_BRACKETS;
  const appliedExceptions: PayrollException[] = (remuneration.exceptions ?? []).filter(
    (exception) => exception.active
  );
  const hasException = (code: PayrollExceptionCode) =>
    appliedExceptions.some((exception) => exception.code === code);

  const customCeiling = appliedExceptions.find((exception) => exception.code === "CUSTOM_CNSS_CEILING");
  const defaultCnssCap = toPositive(remuneration.cnssCeiling);
  const cnssCap = hasException("NO_CEILING_CNSS")
    ? 0
    : customCeiling && toPositive(customCeiling.ceiling) > 0
      ? toPositive(customCeiling.ceiling)
      : defaultCnssCap;

  const cnssBase = hasException("EXEMPT_CNSS")
    ? 0
    : Math.min(taxableBase, cnssCap || Number.POSITIVE_INFINITY);
  const cfpBase = hasException("EXEMPT_CFP")
    ? 0
    : Math.min(taxableBase, toPositive(remuneration.cfpCeiling) || Number.POSITIVE_INFINITY);
  const itsBase = Math.max(0, taxableBase - toPositive(remuneration.itsAbattement));

  const customIts = appliedExceptions.find((exception) => exception.code === "CUSTOM_ITS_RATE");
  const itsRaw = hasException("EXEMPT_ITS")
    ? 0
    : customIts && toNumber(customIts.rate) >= 0
      ? (itsBase * toPositive(customIts.rate)) / 100
      : brackets.length > 0 && toPositive(remuneration.irppRate) === 0
        ? computeItsByBrackets(itsBase, brackets)
        : (itsBase * toPositive(remuneration.irppRate)) / 100;

  const rppExempt = hasException("EXEMPT_RPP");
  const rppRaw = rppExempt
    ? 0
    : (itsBase * toPositive(remuneration.rppRate)) / 100 + toPositive(remuneration.rppFixedAmount);
  const legalRaw = rppExempt ? 0 : toPositive(remuneration.legalDeduction);
  const employerContributionRaw = (gross * toPositive(remuneration.employerContributionRate)) / 100;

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

  pushLine(employeeLines, {
    code: "CNSS_EMPLOYEE",
    label: "CNSS part salariale",
    side: "EMPLOYEE",
    category: "CNSS",
    base: cnssBase,
    rate: toPositive(remuneration.cnssEmployeeRate),
    rawAmount: (cnssBase * toPositive(remuneration.cnssEmployeeRate)) / 100,
    capped: cnssCap > 0 && taxableBase > cnssCap && !hasException("EXEMPT_CNSS"),
    exceptionCode: hasException("EXEMPT_CNSS") ? "EXEMPT_CNSS" : undefined,
    alwaysShow: true,
  });

  pushLine(employeeLines, {
    code: "CFP_EMPLOYEE",
    label: "CFP part salariale",
    side: "EMPLOYEE",
    category: "CFP",
    base: cfpBase,
    rate: toPositive(remuneration.cfpEmployeeRate),
    rawAmount: (cfpBase * toPositive(remuneration.cfpEmployeeRate)) / 100,
    exceptionCode: hasException("EXEMPT_CFP") ? "EXEMPT_CFP" : undefined,
  });

  pushLine(employeeLines, {
    code: "ITS",
    label: "ITS / IRPP (retenue légale)",
    side: "EMPLOYEE",
    category: "ITS",
    base: itsBase,
    rate: customIts && toNumber(customIts.rate) >= 0 ? toPositive(customIts.rate) : toPositive(remuneration.irppRate),
    rawAmount: itsRaw,
    exceptionCode: hasException("EXEMPT_ITS")
      ? "EXEMPT_ITS"
      : customIts
        ? "CUSTOM_ITS_RATE"
        : undefined,
  });

  pushLine(employeeLines, {
    code: "RPP",
    label: "RPP / prévoyance",
    side: "EMPLOYEE",
    category: "RPP",
    base: itsBase,
    rate: toPositive(remuneration.rppRate),
    rawAmount: rppRaw,
    exceptionCode: rppExempt ? "EXEMPT_RPP" : undefined,
  });

  pushLine(employeeLines, {
    code: "LEGAL_DEDUCTION",
    label: "Autre retenue légale",
    side: "EMPLOYEE",
    category: "LEGAL",
    base: gross,
    rate: 0,
    rawAmount: legalRaw,
    exceptionCode: rppExempt ? "EXEMPT_RPP" : undefined,
  });

  pushLine(employeeLines, {
    code: "OTHER_DEDUCTIONS",
    label: "Autres retenues",
    side: "EMPLOYEE",
    category: "LEGAL",
    base: gross,
    rate: 0,
    rawAmount: toPositive(remuneration.otherDeductions),
  });

  pushLine(employerLines, {
    code: "CNSS_EMPLOYER",
    label: "CNSS part patronale",
    side: "EMPLOYER",
    category: "CNSS",
    base: cnssBase,
    rate: toPositive(remuneration.cnssEmployerRate),
    rawAmount: (cnssBase * toPositive(remuneration.cnssEmployerRate)) / 100,
    capped: cnssCap > 0 && taxableBase > cnssCap && !hasException("EXEMPT_CNSS"),
    exceptionCode: hasException("EXEMPT_CNSS") ? "EXEMPT_CNSS" : undefined,
    alwaysShow: true,
  });

  pushLine(employerLines, {
    code: "CFP_EMPLOYER",
    label: "CFP / contribution formation",
    side: "EMPLOYER",
    category: "CFP",
    base: cfpBase,
    rate: toPositive(remuneration.cfpRate),
    rawAmount: (cfpBase * toPositive(remuneration.cfpRate)) / 100,
    exceptionCode: hasException("EXEMPT_CFP") ? "EXEMPT_CFP" : undefined,
  });

  pushLine(employerLines, {
    code: "EMPLOYER_CONTRIBUTION",
    label: remuneration.employerContributionLabel?.trim() || "Contribution employeur",
    side: "EMPLOYER",
    category: "EMPLOYER_CONTRIBUTION",
    base: gross,
    rate: toPositive(remuneration.employerContributionRate),
    rawAmount: employerContributionRaw,
  });

  const employeeRawTotal =
    (cnssBase * toPositive(remuneration.cnssEmployeeRate)) / 100 +
    (cfpBase * toPositive(remuneration.cfpEmployeeRate)) / 100 +
    itsRaw +
    rppRaw +
    legalRaw +
    toPositive(remuneration.otherDeductions) +
    (remuneration.adjustments ?? [])
      .filter((adjustment) => adjustment.side === "EMPLOYEE")
      .reduce((sum, adjustment) => sum + toNumber(adjustment.amount), 0);

  for (const adjustment of remuneration.adjustments ?? []) {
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
    roundingMode: mode,
    roundingDelta,
    appliedExceptions,
    itsBrackets: brackets,
  };
}
