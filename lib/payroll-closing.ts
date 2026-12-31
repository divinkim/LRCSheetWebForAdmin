import { PAYROLL_CURRENCY, createEmptyVariableValues } from "@/lib/payroll";
import { computePayrollBreakdown } from "@/lib/payroll-calculation";
import type {
  PayrollBankMatch,
  PayrollBankReconciliation,
  PayrollBankTransaction,
  PayrollBreakdown,
  PayrollClosingRecord,
  PayrollDeclarationDoc,
  PayrollDossier,
  PayrollMonthVariable,
  PayrollQuittance,
  PayrollState,
  PayrollStateRow,
  PayrollStateTotals,
  PayrollVariableValues,
  PayrollVentilation,
  PayrollVentilationLine,
} from "@/types/payroll";

const MONTH_LABELS = [
  "Janvier",
  "Février",
  "Mars",
  "Avril",
  "Mai",
  "Juin",
  "Juillet",
  "Août",
  "Septembre",
  "Octobre",
  "Novembre",
  "Décembre",
];

const toNumber = (value: unknown): number => {
  const number = Number(value);
  return Number.isFinite(number) ? Math.round(number) : 0;
};

const pad = (value: number, length: number) => String(value).padStart(length, "0");

const escapeCSV = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;

export const getPayrollPeriodLabel = (month: number, year: number) =>
  `${MONTH_LABELS[month - 1] ?? "Période"} ${year}`;

const isoPeriodStart = (month: number, year: number) => `${year}-${pad(month, 2)}-01`;

const isoPeriodEnd = (month: number, year: number) => {
  const lastDay = new Date(year, month, 0);
  return `${lastDay.getFullYear()}-${pad(lastDay.getMonth() + 1, 2)}-${pad(lastDay.getDate(), 2)}`;
};

const isoDueDate = (month: number, year: number) => {
  const due = new Date(year, month, 15);
  return `${due.getFullYear()}-${pad(due.getMonth() + 1, 2)}-${pad(due.getDate(), 2)}`;
};

const lineRate = (breakdown: PayrollBreakdown, code: string): number =>
  breakdown.regulatory.employeeLines.find((line) => line.code === code)?.rate ??
  breakdown.regulatory.employerLines.find((line) => line.code === code)?.rate ??
  0;

const round2 = (value: number) => Math.round(value * 100) / 100;

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

export interface BuildPayrollStateOptions {
  period: { month: number; year: number };
  dossiers: PayrollDossier[];
  variables: PayrollMonthVariable[];
  attendanceDeductions: Record<number, number>;
  employees?: Record<number, { name: string; post: string }>;
  currency?: string;
}

export function buildPayrollState(options: BuildPayrollStateOptions): PayrollState {
  const { period, dossiers, variables, attendanceDeductions, employees = {} } = options;
  const approvedByUser = new Map<number, PayrollMonthVariable>();
  for (const variable of variables) {
    if (
      variable.status === "APPROVED" &&
      variable.month === period.month &&
      variable.year === period.year
    ) {
      approvedByUser.set(variable.UserId, variable);
    }
  }

  const rows: PayrollStateRow[] = dossiers
    .map((dossier) => {
      const approved = approvedByUser.get(dossier.UserId);
      const values: PayrollVariableValues = {
        ...(approved ?? createEmptyVariableValues()),
        absenceDeduction: toNumber(attendanceDeductions[dossier.UserId]),
      };
      const breakdown = computePayrollBreakdown(dossier.remuneration, values);
      const charges = breakdown.charges;
      const employee = employees[dossier.UserId];

      return {
        UserId: dossier.UserId,
        matricule: dossier.matricule || `EMP-${pad(dossier.UserId, 4)}`,
        cnssNumber: dossier.cnssNumber || "",
        name: employee?.name || dossier.paymentBeneficiary || `Employé ${dossier.UserId}`,
        post: employee?.post ?? "-",
        paymentMethod: dossier.paymentMethod,
        bankName: dossier.bankName || "",
        bankAccount: dossier.bankAccount || "",
        beneficiary: dossier.paymentBeneficiary || employee?.name || "",
        bulletinReference: `BP-${pad(dossier.UserId, 4)}-${period.year}${pad(period.month, 2)}`,
        breakdown,
        gross: breakdown.gross,
        exemptEarnings: breakdown.exemptEarnings,
        taxableNet: breakdown.taxableBase,
        cnssBase: breakdown.socialBases.cnss,
        cfpBase: breakdown.socialBases.cfp,
        itsBase: breakdown.socialBases.irpp,
        employeeCnss: charges.employeeCnss,
        employerCnss: charges.employerCnss,
        cfpEmployee: charges.cfpEmployee,
        cfpEmployer: charges.cfp,
        its: charges.irpp,
        rpp: charges.rpp,
        legalDeduction: charges.legalDeduction,
        otherDeductions: charges.otherDeductions,
        advances: breakdown.advances,
        reimbursements: breakdown.reimbursements,
        totalEmployeeDeductions: charges.totalEmployeeDeductions,
        netToPay: breakdown.netToPay,
        totalEmployerCharges: charges.totalEmployerCharges,
        totalEmployerCost: breakdown.totalEmployerCost,
      };
    })
    .sort((first, second) => first.name.localeCompare(second.name, "fr"));

  const totals: PayrollStateTotals = {
    headcount: rows.length,
    gross: sum(rows.map((row) => row.gross)),
    exemptEarnings: sum(rows.map((row) => row.exemptEarnings)),
    taxableNet: sum(rows.map((row) => row.taxableNet)),
    cnssBase: sum(rows.map((row) => row.cnssBase)),
    cfpBase: sum(rows.map((row) => row.cfpBase)),
    itsBase: sum(rows.map((row) => row.itsBase)),
    employeeCnss: sum(rows.map((row) => row.employeeCnss)),
    employerCnss: sum(rows.map((row) => row.employerCnss)),
    cfpEmployee: sum(rows.map((row) => row.cfpEmployee)),
    cfpEmployer: sum(rows.map((row) => row.cfpEmployer)),
    its: sum(rows.map((row) => row.its)),
    rpp: sum(rows.map((row) => row.rpp)),
    legalDeduction: sum(rows.map((row) => row.legalDeduction)),
    otherDeductions: sum(rows.map((row) => row.otherDeductions)),
    advances: sum(rows.map((row) => row.advances)),
    reimbursements: sum(rows.map((row) => row.reimbursements)),
    totalEmployeeDeductions: sum(rows.map((row) => row.totalEmployeeDeductions)),
    netToPay: sum(rows.map((row) => row.netToPay)),
    totalEmployerCharges: sum(rows.map((row) => row.totalEmployerCharges)),
    totalEmployerCost: sum(rows.map((row) => row.totalEmployerCost)),
  };

  return {
    reference: `EP-${period.year}${pad(period.month, 2)}`,
    period,
    dates: {
      periodStart: isoPeriodStart(period.month, period.year),
      periodEnd: isoPeriodEnd(period.month, period.year),
      generatedAt: new Date().toISOString(),
    },
    rows,
    totals,
  };
}

export function buildOfficialDeclarations(state: PayrollState): PayrollDeclarationDoc[] {
  const periodLabel = getPayrollPeriodLabel(state.period.month, state.period.year);
  const dueDate = isoDueDate(state.period.month, state.period.year);
  const currency = PAYROLL_CURRENCY;
  const t = state.totals;

  const cnssRows = state.rows.map((row) => {
    const employeeRate = lineRate(row.breakdown, "CNSS_EMPLOYEE");
    const employerRate = lineRate(row.breakdown, "CNSS_EMPLOYER");
    return [
      row.matricule,
      row.name,
      row.cnssNumber || "-",
      String(row.cnssBase),
      String(employeeRate),
      String(row.employeeCnss),
      String(employerRate),
      String(row.employerCnss),
      String(row.employeeCnss + row.employerCnss),
    ];
  });
  const cnssTotal = t.employeeCnss + t.employerCnss;
  const cnss: PayrollDeclarationDoc = {
    kind: "CNSS",
    reference: `DEC-CNSS-${state.period.year}${pad(state.period.month, 2)}`,
    institution: "CNSS — Caisse Nationale de Sécurité Sociale",
    title: "Déclaration nominative et bordereau de cotisations CNSS",
    periodLabel,
    dueDate,
    headers: [
      "Matricule",
      "Nom & prénoms",
      "N° CNSS",
      "Assiette CNSS",
      "Taux salarial (%)",
      "Part salariale",
      "Taux patronal (%)",
      "Part patronale",
      "Total CNSS",
    ],
    rows: cnssRows,
    totals: [
      { label: "Assiette CNSS totale", amount: t.cnssBase },
      { label: "Part salariale", amount: t.employeeCnss },
      { label: "Part patronale", amount: t.employerCnss },
      { label: "Total à déclarer CNSS", amount: cnssTotal },
    ],
    amountDue: cnssTotal,
    currency,
  };

  const cfpRows = state.rows.map((row) => {
    const employeeRate = lineRate(row.breakdown, "CFP_EMPLOYEE");
    const employerRate = lineRate(row.breakdown, "CFP_EMPLOYER");
    return [
      row.matricule,
      row.name,
      String(row.cfpBase),
      String(employeeRate),
      String(row.cfpEmployee),
      String(employerRate),
      String(row.cfpEmployer),
      String(row.cfpEmployee + row.cfpEmployer),
    ];
  });
  const cfpTotal = t.cfpEmployee + t.cfpEmployer;
  const cfp: PayrollDeclarationDoc = {
    kind: "CFP",
    reference: `DEC-CFP-${state.period.year}${pad(state.period.month, 2)}`,
    institution: "CFP — Contribution au Crédit Foncier",
    title: "Déclaration nominative et bordereau CFP",
    periodLabel,
    dueDate,
    headers: [
      "Matricule",
      "Nom & prénoms",
      "Assiette CFP",
      "Taux salarial (%)",
      "Part salariale",
      "Taux patronal (%)",
      "Part patronale",
      "Total CFP",
    ],
    rows: cfpRows,
    totals: [
      { label: "Assiette CFP totale", amount: t.cfpBase },
      { label: "Part salariale", amount: t.cfpEmployee },
      { label: "Part patronale", amount: t.cfpEmployer },
      { label: "Total à déclarer CFP", amount: cfpTotal },
    ],
    amountDue: cfpTotal,
    currency,
  };

  const itsRows = state.rows.map((row) => {
    const itsLine = row.breakdown.regulatory.employeeLines.find((line) => line.code === "ITS");
    const mode =
      itsLine?.exceptionCode === "EXEMPT_ITS"
        ? "Exonéré"
        : itsLine && itsLine.rate > 0
          ? `${itsLine.rate} %`
          : "Barème progressif";
    const abattement = Math.max(0, row.taxableNet - row.itsBase);
    return [
      row.matricule,
      row.name,
      String(row.taxableNet),
      String(abattement),
      String(row.itsBase),
      mode,
      String(row.its),
      String(row.rpp),
      String(row.legalDeduction),
      String(row.its + row.rpp + row.legalDeduction),
    ];
  });
  const itsTotal = t.its + t.rpp + t.legalDeduction;
  const itsDoc: PayrollDeclarationDoc = {
    kind: "ITS",
    reference: `DEC-ITS-${state.period.year}${pad(state.period.month, 2)}`,
    institution: "DGI — Direction Générale des Impôts",
    title: "État nominatif des retenues ITS / IRPP, RPP et retenues légales",
    periodLabel,
    dueDate,
    headers: [
      "Matricule",
      "Nom & prénoms",
      "Net imposable",
      "Abattement",
      "Base ITS",
      "Mode / Taux",
      "ITS / IRPP retenu",
      "RPP",
      "Retenue légale",
      "Total retenues fiscales",
    ],
    rows: itsRows,
    totals: [
      { label: "Net imposable total", amount: t.taxableNet },
      { label: "Base ITS totale", amount: t.itsBase },
      { label: "ITS / IRPP retenu", amount: t.its },
      { label: "RPP & retenue légale", amount: t.rpp + t.legalDeduction },
      { label: "Total à déclarer DGI", amount: itsTotal },
    ],
    amountDue: itsTotal,
    currency,
  };

  const recapRows = [
    ["CNSS", cnss.reference, String(t.cnssBase), String(t.employeeCnss), String(t.employerCnss), String(cnssTotal), dueDate],
    ["CFP", cfp.reference, String(t.cfpBase), String(t.cfpEmployee), String(t.cfpEmployer), String(cfpTotal), dueDate],
    ["DGI (ITS/IRPP)", itsDoc.reference, String(t.itsBase), String(itsTotal), "0", String(itsTotal), dueDate],
  ];
  const recapTotal = cnssTotal + cfpTotal + itsTotal;
  const recap: PayrollDeclarationDoc = {
    kind: "RECAP",
    reference: `DEC-RECAP-${state.period.year}${pad(state.period.month, 2)}`,
    institution: "CNSS · CFP · DGI",
    title: "État récapitulatif des déclarations sociales et fiscales",
    periodLabel,
    dueDate,
    headers: ["Organisme", "Référence", "Assiette totale", "Part salariale", "Part patronale", "Montant à déclarer", "Échéance"],
    rows: recapRows,
    totals: [{ label: "Total général à déclarer", amount: recapTotal }],
    amountDue: recapTotal,
    currency,
  };

  return [cnss, cfp, itsDoc, recap];
}

export function serializeDeclarationCSV(
  doc: PayrollDeclarationDoc,
  enterprise?: { name?: string; rccm?: string; nui?: string | null }
): string {
  const lines = [
    ["LRCSheet — Modèle prêt à déposer", "", "", "", "", "", "", "", ""],
    ["Entreprise", enterprise?.name ?? "", "RCCM", enterprise?.rccm ?? "", "NUI", enterprise?.nui ?? ""],
    ["Organisme", doc.institution, "Période", doc.periodLabel, "Référence", doc.reference],
    ["Échéance", doc.dueDate, "Devise", doc.currency, "Statut", "PRÊT À DÉPOSER — NON TRANSMIS"],
    [],
    [doc.title],
    doc.headers,
    ...doc.rows,
    [],
    ...doc.totals.map((total) => [total.label, String(total.amount)]),
    [],
    ["AUCUNE TRANSMISSION AUTOMATIQUE AUX ORGANISMES — VÉRIFIER AVANT DÉPÔT"],
  ];
  return `\uFEFF${lines.map((line) => line.map(escapeCSV).join(",")).join("\r\n")}`;
}

export function buildQuittances(
  state: PayrollState,
  declarations: PayrollDeclarationDoc[]
): PayrollQuittance[] {
  const periodLabel = getPayrollPeriodLabel(state.period.month, state.period.year);
  const date = new Date().toISOString();

  const salaries: PayrollQuittance[] = state.rows.map((row) => ({
    reference: `QU-SAL-${state.period.year}${pad(state.period.month, 2)}-${pad(row.UserId, 4)}`,
    kind: "SALAIRE",
    party: row.name,
    partyCode: row.matricule,
    periodLabel,
    date,
    amount: row.netToPay,
    currency: PAYROLL_CURRENCY,
    label: "Quittance / reçu de paie — signature du salarié",
    note: "Attestation de calcul du net à payer ; ne constitue pas une preuve de décaissement effectif.",
  }));

  const files: PayrollQuittance[] = declarations
    .filter((doc) => doc.kind !== "RECAP")
    .map((doc) => ({
      reference: `QU-DEC-${doc.kind}-${state.period.year}${pad(state.period.month, 2)}`,
      kind: "DECLARATION",
      party: doc.institution,
      partyCode: doc.reference,
      periodLabel,
      date,
      amount: doc.amountDue,
      currency: doc.currency,
      label: `Attestation prête à déposer — ${doc.title}`,
      note: "Document prêt à déposer ; aucune transmission ni règlement automatique.",
    }));

  return [...salaries, ...files];
}

export function serializeQuittancesCSV(quittances: PayrollQuittance[]): string {
  const headers = [
    "Référence",
    "Type",
    "Bénéficiaire / Organisme",
    "Code",
    "Période",
    "Date",
    `Montant (${PAYROLL_CURRENCY})`,
    "Libellé",
    "Mention",
  ];
  const rows = quittances.map((item) => [
    item.reference,
    item.kind,
    item.party,
    item.partyCode,
    item.periodLabel,
    item.date,
    String(item.amount),
    item.label,
    item.note,
  ]);
  return `\uFEFF${[headers, ...rows].map((row) => row.map(escapeCSV).join(",")).join("\r\n")}`;
}

export function buildAccountingVentilation(state: PayrollState): PayrollVentilation {
  const t = state.totals;
  const otherEmployerCharges = sum(
    state.rows.flatMap((row) =>
      row.breakdown.regulatory.employerLines
        .filter((line) => line.code !== "CNSS_EMPLOYER" && line.code !== "CFP_EMPLOYER")
        .map((line) => line.amount)
    )
  );
  const otherEmployeeDeductions =
    t.totalEmployeeDeductions - t.employeeCnss - t.cfpEmployee - t.its;
  const reference = `VT-${state.reference}`;

  const draft: Omit<PayrollVentilationLine, "amount">[] = [
    { account: "6411000", label: "Salaires et appointements imposables", direction: "DEBIT", reference },
    { account: "6412000", label: "Indemnités et éléments exonérés", direction: "DEBIT", reference },
    { account: "6451000", label: "Cotisations patronales CNSS", direction: "DEBIT", reference },
    { account: "6452000", label: "Cotisation patronale CFP", direction: "DEBIT", reference },
    { account: "6453000", label: "Autres charges sociales patronales", direction: "DEBIT", reference },
    { account: "4250000", label: "Remboursements de frais au personnel", direction: "DEBIT", reference },
    { account: "4211000", label: "Personnel — Rémunérations dues (net à payer)", direction: "CREDIT", reference },
    { account: "4212000", label: "Personnel — Avances et acomptes", direction: "CREDIT", reference },
    { account: "4311000", label: "CNSS — part salariale et patronale", direction: "CREDIT", reference },
    { account: "4312000", label: "CFP — part salariale et patronale", direction: "CREDIT", reference },
    { account: "4471000", label: "ITS / IRPP retenu à la source", direction: "CREDIT", reference },
    { account: "4479000", label: "RPP, retenues légales et régularisations salariales", direction: "CREDIT", reference },
    { account: "4280000", label: "Autres charges patronales à payer", direction: "CREDIT", reference },
  ];

  const amounts: Record<string, number> = {
    "6411000": t.taxableNet,
    "6412000": t.exemptEarnings,
    "6451000": t.employerCnss,
    "6452000": t.cfpEmployer,
    "6453000": otherEmployerCharges,
    "4250000": t.reimbursements,
    "4211000": t.netToPay,
    "4212000": t.advances,
    "4311000": t.employeeCnss + t.employerCnss,
    "4312000": t.cfpEmployee + t.cfpEmployer,
    "4471000": t.its,
    "4479000": otherEmployeeDeductions,
    "4280000": otherEmployerCharges,
  };

  const lines: PayrollVentilationLine[] = draft
    .map((line) => ({ ...line, amount: toNumber(amounts[line.account]) }))
    .filter((line) => line.amount !== 0);

  const totalDebit = sum(lines.filter((line) => line.direction === "DEBIT").map((line) => line.amount));
  const totalCredit = sum(lines.filter((line) => line.direction === "CREDIT").map((line) => line.amount));

  return {
    reference,
    periodLabel: getPayrollPeriodLabel(state.period.month, state.period.year),
    lines,
    totalDebit,
    totalCredit,
    balanced: totalDebit === totalCredit,
    currency: PAYROLL_CURRENCY,
  };
}

export function serializeVentilationCSV(ventilation: PayrollVentilation): string {
  const headers = ["Référence", "Compte", "Libellé", "Sens", `Montant (${ventilation.currency})`];
  const rows = ventilation.lines.map((line) => [
    line.reference,
    line.account,
    line.label,
    line.direction,
    String(line.amount),
  ]);
  return `\uFEFF${[
    ["Ventilation comptable de paie — plan SYSCOHADA / OHADA"],
    ["Période", ventilation.periodLabel, "Équilibre", ventilation.balanced ? "ÉQUILIBRÉ" : "DÉSÉQUILIBRÉ"],
    [],
    headers,
    ...rows,
    [],
    ["TOTAL DÉBIT", String(ventilation.totalDebit), "TOTAL CRÉDIT", String(ventilation.totalCredit)],
    [],
    ["AUCUNE ÉCRITURE COMPTABLE N'EST AUTOMATIQUEMENT POSTÉE"],
  ]
    .map((row) => row.map(escapeCSV).join(","))
    .join("\r\n")}`;
}

const parseCSVLines = (text: string): string[][] => {
  const delimiter = text.split("\n")[0]?.includes(";") ? ";" : ",";
  const rows: string[][] = [];
  let current: string[] = [];
  let field = "";
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (char === '"') {
      if (quoted && text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (char === delimiter && !quoted) {
      current.push(field.trim());
      field = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && text[index + 1] === "\n") index += 1;
      current.push(field.trim());
      if (current.some((cell) => cell !== "")) rows.push(current);
      current = [];
      field = "";
    } else {
      field += char;
    }
  }
  current.push(field.trim());
  if (current.some((cell) => cell !== "")) rows.push(current);
  return rows;
};

const parseAmount = (raw: string): number => {
  const cleaned = String(raw ?? "")
    .replace(/[^\d,.-]/g, "")
    .replace(/\s/g, "")
    .replace(/\.(?=\d{3}(?:\D|$))/g, "")
    .replace(",", ".");
  const number = Number(cleaned);
  return Number.isFinite(number) ? Math.abs(Math.round(number)) : 0;
};

const normalizeText = (value: string) =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export function parseBankStatementCSV(text: string): PayrollBankTransaction[] {
  const rows = parseCSVLines(text);
  const headerIndex = rows.findIndex(
    (row) =>
      row.some((cell) => /date/i.test(cell)) &&
      row.some((cell) => /montant|amount/i.test(cell))
  );
  if (headerIndex < 0) return [];

  const headers = rows[headerIndex].map(normalizeText);
  const find = (pattern: RegExp) => headers.findIndex((header) => pattern.test(header));
  const dateIndex = find(/date/);
  const amountIndex = find(/montant|amount/);
  const referenceIndex = find(/reference|ref|id/);
  const labelIndex = find(/libelle|description|motif|label/);
  const beneficiaryIndex = find(/beneficiaire|beneficiary|nom|name/);
  const accountIndex = find(/compte|account|iban/);

  return rows
    .slice(headerIndex + 1)
    .map((row) => ({
      date: dateIndex >= 0 ? row[dateIndex] ?? "" : "",
      reference: referenceIndex >= 0 ? row[referenceIndex] ?? "" : "",
      label: labelIndex >= 0 ? row[labelIndex] ?? "" : "",
      beneficiary: beneficiaryIndex >= 0 ? row[beneficiaryIndex] ?? "" : "",
      account: accountIndex >= 0 ? row[accountIndex] ?? "" : "",
      amount: parseAmount(amountIndex >= 0 ? row[amountIndex] ?? "0" : "0"),
    }))
    .filter((transaction) => transaction.amount > 0);
}

export function reconcileBank(
  state: PayrollState,
  transactions: PayrollBankTransaction[]
): PayrollBankReconciliation {
  const used = new Set<number>();

  const rows: PayrollBankMatch[] = state.rows.map((row) => {
    const nameNorm = normalizeText(row.name);
    const matriculeNorm = normalizeText(row.matricule);
    const bulletinNorm = normalizeText(row.bulletinReference);
    const accountTail = row.bankAccount.replace(/\s/g, "").slice(-4);

    const candidates = transactions
      .map((transaction, index) => {
        const refNorm = normalizeText(transaction.reference);
        const labelNorm = normalizeText(transaction.label);
        const beneficiaryNorm = normalizeText(transaction.beneficiary);
        const accountNorm = transaction.account.replace(/\s/g, "");
        const haystack = `${refNorm} ${labelNorm} ${beneficiaryNorm}`;
        let score = 0;
        if (bulletinNorm && haystack.includes(bulletinNorm)) score += 12;
        if (matriculeNorm && haystack.includes(matriculeNorm)) score += 8;
        if (accountTail && accountTail.length >= 4 && accountNorm.endsWith(accountTail)) score += 6;
        if (nameNorm && (beneficiaryNorm.includes(nameNorm) || nameNorm.includes(beneficiaryNorm))) score += 5;
        if (Math.abs(transaction.amount - row.netToPay) <= 1) score += 4;
        return { transaction, index, score };
      })
      .filter((candidate) => candidate.score > 0)
      .sort((first, second) => second.score - first.score);

    const matched: typeof candidates = [];
    let paidAmount = 0;
    for (const candidate of candidates) {
      if (used.has(candidate.index)) continue;
      if (matched.length === 0 || paidAmount < row.netToPay - 1) {
        matched.push(candidate);
        used.add(candidate.index);
        paidAmount += candidate.transaction.amount;
      }
      if (paidAmount >= row.netToPay - 1) break;
    }

    const difference = round2(paidAmount - row.netToPay);
    const status =
      matched.length === 0
        ? "NON_PAYE"
        : Math.abs(difference) <= 1
          ? "CONFORME"
          : "ECART";

    return {
      UserId: row.UserId,
      matricule: row.matricule,
      name: row.name,
      bulletinReference: row.bulletinReference,
      expectedAmount: row.netToPay,
      paidAmount,
      difference,
      status,
      matchedReferences: matched.map((item) => item.transaction.reference || item.transaction.label),
      matchedDates: matched.map((item) => item.transaction.date),
    };
  });

  const unmatchedTransactions = transactions.filter((_, index) => !used.has(index));
  return {
    rows,
    unmatchedTransactions,
    totalExpected: sum(rows.map((row) => row.expectedAmount)),
    totalPaid: sum(rows.map((row) => row.paidAmount)),
    totalDifference: sum(rows.map((row) => row.difference)),
    conformCount: rows.filter((row) => row.status === "CONFORME").length,
    ecartCount: rows.filter((row) => row.status === "ECART").length,
    unpaidCount: rows.filter((row) => row.status === "NON_PAYE").length,
  };
}

export function serializeBankReconciliationCSV(
  state: PayrollState,
  reconciliation: PayrollBankReconciliation
): string {
  const headers = [
    "Référence bulletin",
    "Matricule",
    "Collaborateur",
    `Net à payer attendu (${PAYROLL_CURRENCY})`,
    `Montant relevé bank (${PAYROLL_CURRENCY})`,
    `Écart (${PAYROLL_CURRENCY})`,
    "Statut",
    "Références bank rapprochées",
    "Dates bank",
  ];
  const rows = reconciliation.rows.map((row) => [
    row.bulletinReference,
    row.matricule,
    row.name,
    String(row.expectedAmount),
    String(row.paidAmount),
    String(row.difference),
    row.status,
    row.matchedReferences.join(" | "),
    row.matchedDates.join(" | "),
  ]);
  return `\uFEFF${[
    [`Rapprochement paie / banque — ${getPayrollPeriodLabel(state.period.month, state.period.year)}`],
    ["Référence état de paie", state.reference],
    [],
    headers,
    ...rows,
    [],
    ["TOTAL ATTENDU", String(reconciliation.totalExpected), "TOTAL RELEVÉ", String(reconciliation.totalPaid), "ÉCART", String(reconciliation.totalDifference)],
    [],
    ["ANALYSE UNIQUEMENT — AUCUN RÈGLEMENT NI LETTRAGE AUTOMATIQUE"],
  ]
    .map((row) => row.map(escapeCSV).join(","))
    .join("\r\n")}`;
}

export function serializePayrollStateCSV(state: PayrollState): string {
  const headers = [
    "Référence bulletin",
    "Matricule",
    "Nom & prénoms",
    "Poste",
    "N° CNSS",
    `Brut (${PAYROLL_CURRENCY})`,
    `Éléments exonérés (${PAYROLL_CURRENCY})`,
    `Net imposable (${PAYROLL_CURRENCY})`,
    `Assiette CNSS (${PAYROLL_CURRENCY})`,
    `Assiette CFP (${PAYROLL_CURRENCY})`,
    `CNSS salariale (${PAYROLL_CURRENCY})`,
    `CNSS patronale (${PAYROLL_CURRENCY})`,
    `CFP salariale (${PAYROLL_CURRENCY})`,
    `CFP patronale (${PAYROLL_CURRENCY})`,
    `ITS / IRPP (${PAYROLL_CURRENCY})`,
    `RPP (${PAYROLL_CURRENCY})`,
    `Retenue légale (${PAYROLL_CURRENCY})`,
    `Avances (${PAYROLL_CURRENCY})`,
    `Total retenues salariales (${PAYROLL_CURRENCY})`,
    `Net à payer (${PAYROLL_CURRENCY})`,
    `Charges employeur (${PAYROLL_CURRENCY})`,
    `Coût employeur (${PAYROLL_CURRENCY})`,
    "Mode paiement",
    "Banque",
    "Compte",
  ];
  const rows = state.rows.map((row) => [
    row.bulletinReference,
    row.matricule,
    row.name,
    row.post,
    row.cnssNumber,
    String(row.gross),
    String(row.exemptEarnings),
    String(row.taxableNet),
    String(row.cnssBase),
    String(row.cfpBase),
    String(row.employeeCnss),
    String(row.employerCnss),
    String(row.cfpEmployee),
    String(row.cfpEmployer),
    String(row.its),
    String(row.rpp),
    String(row.legalDeduction),
    String(row.advances),
    String(row.totalEmployeeDeductions + row.advances),
    String(row.netToPay),
    String(row.totalEmployerCharges),
    String(row.totalEmployerCost),
    row.paymentMethod,
    row.bankName,
    row.bankAccount,
  ]);
  const t = state.totals;
  const totalRow = [
    "TOTAL",
    "",
    `${t.headcount} salarié(s)`,
    "",
    "",
    String(t.gross),
    String(t.exemptEarnings),
    String(t.taxableNet),
    String(t.cnssBase),
    String(t.cfpBase),
    String(t.employeeCnss),
    String(t.employerCnss),
    String(t.cfpEmployee),
    String(t.cfpEmployer),
    String(t.its),
    String(t.rpp),
    String(t.legalDeduction),
    String(t.advances),
    String(t.totalEmployeeDeductions + t.advances),
    String(t.netToPay),
    String(t.totalEmployerCharges),
    String(t.totalEmployerCost),
    "",
    "",
    "",
  ];
  return `\uFEFF${[
    ["LRCSheet — État de paie nominatif"],
    ["Référence", state.reference, "Période", getPayrollPeriodLabel(state.period.month, state.period.year)],
    ["Du", state.dates.periodStart, "Au", state.dates.periodEnd],
    [],
    headers,
    ...rows,
    totalRow,
  ]
    .map((row) => row.map(escapeCSV).join(","))
    .join("\r\n")}`;
}

export function serializeClosingReportCSV(params: {
  state: PayrollState;
  declarations: PayrollDeclarationDoc[];
  ventilation: PayrollVentilation;
  reconciliation: PayrollBankReconciliation;
  closing: PayrollClosingRecord | null;
}): string {
  const { state, declarations, ventilation, reconciliation, closing } = params;
  const t = state.totals;
  return `\uFEFF${[
    ["LRCSheet — Rapport de clôture de paie"],
    ["Référence état", state.reference, "Période", getPayrollPeriodLabel(state.period.month, state.period.year)],
    ["Du", state.dates.periodStart, "Au", state.dates.periodEnd, "Généré le", state.dates.generatedAt],
    ["Clôture", closing ? `${closing.reference} / CLOTUREE` : "NON CLOTUREE"],
    ["Validé par", closing?.actor ?? "", "Rôle", closing?.actorRole ?? "", "Date", closing?.at ?? ""],
    [],
    ["INDICATEURS", "MONTANT"],
    ["Effectif", String(t.headcount)],
    ["Brut total", String(t.gross)],
    ["Net imposable total", String(t.taxableNet)],
    ["Total retenues salariales", String(t.totalEmployeeDeductions + t.advances)],
    ["Net à payer total", String(t.netToPay)],
    ["Charges employeur total", String(t.totalEmployerCharges)],
    ["Coût employeur total", String(t.totalEmployerCost)],
    [],
    ["DÉCLARATIONS PRÊTES À DÉPOSER", "ORGANISME", "MONTANT"],
    ...declarations.map((doc) => [doc.reference, doc.institution, String(doc.amountDue)]),
    [],
    ["VENTILATION COMPTABLE", "ÉQUILIBRE", "DÉBIT", "CRÉDIT"],
    [ventilation.reference, ventilation.balanced ? "ÉQUILIBRÉ" : "DÉSÉQUILIBRÉ", String(ventilation.totalDebit), String(ventilation.totalCredit)],
    [],
    ["RAPPROCHEMENT PAIE / BANQUE", "ATTENDU", "RELEVÉ", "ÉCART"],
    ["", String(reconciliation.totalExpected), String(reconciliation.totalPaid), String(reconciliation.totalDifference)],
    [],
    ["DOCUMENT DOCUMENTAIRE — AUCUN PAIEMENT, NI TRANSMISSION, NI ÉCRITURE AUTOMATIQUE"],
  ]
    .map((row) => row.map(escapeCSV).join(","))
    .join("\r\n")}`;
}
