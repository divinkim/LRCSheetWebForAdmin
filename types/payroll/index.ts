export type PayrollClassification =
  | "DIRECTION"
  | "CADRE"
  | "AGENT_MAITRISE"
  | "EMPLOYE"
  | "OUVRIER";

export type PayrollContractKind =
  | "CDI"
  | "CDD"
  | "STAGE"
  | "ALTERNANCE"
  | "MISSION";

export type PayrollTaxSituation =
  | "CELIBATAIRE"
  | "MARIE"
  | "UNION_LIBRE"
  | "DIVORCE"
  | "VEUF";

export type PayrollResidenceStatus =
  | "PROPRIETAIRE"
  | "LOCATAIRE"
  | "LOGEMENT_ENTREPRISE"
  | "AUTRE";

export type PayrollPaymentMethod =
  | "BANK_TRANSFER"
  | "MOBILE_MONEY"
  | "CASH"
  | "CHECK";

export type PayrollRoundingMode = "UNIT" | "TEN" | "HUNDRED";

export type PayrollRegulatorySide = "EMPLOYEE" | "EMPLOYER";

export type PayrollRegulatoryCategory =
  | "CNSS"
  | "CFP"
  | "ITS"
  | "RPP"
  | "LEGAL"
  | "EMPLOYER_CONTRIBUTION"
  | "ADJUSTMENT"
  | "ROUNDING";

export type PayrollExceptionCode =
  | "EXEMPT_CNSS"
  | "NO_CEILING_CNSS"
  | "CUSTOM_CNSS_CEILING"
  | "EXEMPT_CFP"
  | "EXEMPT_ITS"
  | "CUSTOM_ITS_RATE"
  | "EXEMPT_RPP";

export interface PayrollItsBracket {
  limit: number;
  rate: number;
}

export interface PayrollAdjustment {
  id: string;
  label: string;
  side: PayrollRegulatorySide;
  amount: number;
  reason: string;
  createdAt?: string;
}

export interface PayrollException {
  code: PayrollExceptionCode;
  reason: string;
  active: boolean;
  ceiling?: number;
  rate?: number;
}

export interface PayrollRemuneration {
  baseSalary: number;
  housingAllowance: number;
  transportAllowance: number;
  otherAllowances: number;
  bonuses: number;
  cnssEmployeeRate: number;
  cnssEmployerRate: number;
  cfpRate: number;
  cfpEmployeeRate: number;
  irppRate: number;
  itsAbattement: number;
  itsBrackets: PayrollItsBracket[];
  rppRate: number;
  rppFixedAmount: number;
  legalDeduction: number;
  employerContributionRate: number;
  employerContributionLabel: string;
  otherDeductions: number;
  cnssCeiling: number;
  cfpCeiling: number;
  exemptAllowance: number;
  roundingMode: PayrollRoundingMode;
  adjustments: PayrollAdjustment[];
  exceptions: PayrollException[];
}

export interface PayrollDossier {
  id?: number;
  UserId: number;
  EnterpriseId: number | null;
  matricule: string;
  cnssNumber: string;
  contractKind: PayrollContractKind;
  contractReference: string;
  classification: PayrollClassification;
  classificationGrade: string;
  hireDate: string;
  exitDate: string | null;
  residenceAddress: string;
  residenceCity: string;
  residenceCountry: string;
  residenceStatus: PayrollResidenceStatus;
  taxId: string;
  taxSituation: PayrollTaxSituation;
  dependentsCount: number;
  costCenterCode: string;
  costCenterLabel: string;
  paymentMethod: PayrollPaymentMethod;
  bankName: string;
  bankAccount: string;
  paymentBeneficiary: string;
  remuneration: PayrollRemuneration;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type PayrollDossierInput = Omit<PayrollDossier, "id" | "createdAt" | "updatedAt">;

export interface PayrollCharges {
  grossSalary: number;
  taxableBase: number;
  employeeCnss: number;
  employerCnss: number;
  cfp: number;
  irpp: number;
  otherDeductions: number;
  totalEmployeeDeductions: number;
  netToPay: number;
  totalEmployerCharges: number;
  totalEmployerCost: number;
  its: number;
  rpp: number;
  legalDeduction: number;
  cfpEmployee: number;
  employerContribution: number;
  adjustmentsTotal: number;
  roundingDelta: number;
  variableImpact?: PayrollVariableImpact;
  breakdown?: PayrollBreakdown;
}

export interface PayrollRegulatoryLine {
  code: string;
  label: string;
  side: PayrollRegulatorySide;
  category: PayrollRegulatoryCategory;
  base: number;
  rate: number;
  amount: number;
  capped?: boolean;
  exceptionCode?: PayrollExceptionCode;
}

export interface PayrollRegulatoryResult {
  employeeLines: PayrollRegulatoryLine[];
  employerLines: PayrollRegulatoryLine[];
  totalEmployee: number;
  totalEmployer: number;
  roundingMode: PayrollRoundingMode;
  roundingDelta: number;
  appliedExceptions: PayrollException[];
  itsBrackets: PayrollItsBracket[];
}

export type PayrollVariableStatus = "DRAFT" | "PENDING" | "APPROVED" | "REJECTED";

export type PayrollVariableAction = "CREATED" | "UPDATED" | "SUBMITTED" | "APPROVED" | "REJECTED";

export interface PayrollVariableValues {
  presentDays: number;
  absentDays: number;
  lateDays: number;
  approvedLeaveDays: number;
  overtimeHours: number;
  overtimeRate: number;
  primeCommission: number;
  avantageEnNature: number;
  remboursement: number;
  absenceDeduction: number;
  exemptElements: number;
  advances: number;
}

export type PayrollVariableInput = PayrollVariableValues & {
  UserId: number;
  EnterpriseId: number | null;
  month: number;
  year: number;
  notes: string;
  submit?: boolean;
};

export interface PayrollVariableHistoryEntry {
  action: PayrollVariableAction;
  actor: string;
  actorRole: string;
  at: string;
  note?: string;
  status: PayrollVariableStatus;
  values: PayrollVariableValues;
}

export interface PayrollMonthVariable extends PayrollVariableValues {
  id: number;
  UserId: number;
  EnterpriseId: number | null;
  month: number;
  year: number;
  notes: string;
  status: PayrollVariableStatus;
  submittedBy: string | null;
  submittedAt: string | null;
  approvedBy: string | null;
  approvedAt: string | null;
  rejectedReason: string | null;
  history: PayrollVariableHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface PayrollVariableImpact {
  overtimePay: number;
  taxableVariable: number;
  nonTaxableVariable: number;
  additionalGross: number;
  absenceDeduction: number;
  exemptElements: number;
  advances: number;
  additionalNet: number;
}

export type PayrollBreakdownCategory =
  | "REMUNERATION"
  | "EXONERE"
  | "REMBOURSEMENT"
  | "AVANCE"
  | "RETENUE";

export interface PayrollBreakdownLine {
  code: string;
  label: string;
  amount: number;
  category: PayrollBreakdownCategory;
}

export interface PayrollBreakdown {
  earnings: PayrollBreakdownLine[];
  gross: number;
  exemptEarnings: number;
  taxableBase: number;
  socialBases: {
    cnss: number;
    cfp: number;
    irpp: number;
    cnssCeiling: number;
    cfpCeiling: number;
    cnssCapped: boolean;
    cfpCapped: boolean;
  };
  charges: {
    employeeCnss: number;
    employerCnss: number;
    cfp: number;
    cfpEmployee: number;
    irpp: number;
    rpp: number;
    legalDeduction: number;
    employerContribution: number;
    otherDeductions: number;
    adjustmentsTotal: number;
    roundingDelta: number;
    totalEmployeeDeductions: number;
    totalEmployerCharges: number;
  };
  regulatory: PayrollRegulatoryResult;
  exemptLines: PayrollBreakdownLine[];
  reimbursements: number;
  advances: number;
  absenceDeduction: number;
  netToPay: number;
  totalEmployerCost: number;
}

export interface PayrollVariableAccess {
  canView: boolean;
  canPropose: boolean;
  canEditAmounts: boolean;
  canApprove: boolean;
  canViewSensitive: boolean;
  canExportSensitive: boolean;
}

export type PayrollVariablesResponse = {
  message: string;
  data: PayrollMonthVariable[];
};

export interface PayrollAccess {
  canView: boolean;
  canEdit: boolean;
  canViewSensitive: boolean;
  canExportSensitive: boolean;
}

export type PayrollDossiersResponse = {
  message: string;
  data: (PayrollDossier | Omit<PayrollDossier, "cnssNumber" | "residenceAddress" | "taxId" | "taxSituation" | "dependentsCount" | "bankName" | "bankAccount" | "paymentBeneficiary" | "remuneration">)[];
};

export type PayrollBulletinValidationStatus = "BROUILLON" | "VALIDE" | "EXPORTÉ";
export type PayrollBulletinPaymentStatus = "NON_PAYE" | "PREPARATION_PAIEMENT";
export type PayrollBulletinLineKind = "GAIN" | "RETENUE" | "CHARGE_PATRONALE";
export type PayrollBulletinTrailKind = "DOSSIER" | "VARIABLES" | "BROUILLON" | "VALIDE" | "EXPORTÉ";

export interface PayrollBulletinLine {
  code: string;
  label: string;
  kind: PayrollBulletinLineKind;
  base: number;
  rate: number;
  amount: number;
}

export interface PayrollBulletinValidationEvent {
  kind: PayrollBulletinTrailKind;
  actor: string;
  actorRole: string;
  at: string;
  note?: string;
}

export interface PayrollAnnualMonth {
  month: number;
  gross: number;
  exemptEarnings: number;
  taxableNet: number;
  employeeDeductions: number;
  netToPay: number;
  employerCharges: number;
  totalEmployerCost: number;
}

export interface PayrollAnnualCumulative {
  monthsCount: number;
  gross: number;
  exemptEarnings: number;
  taxableNet: number;
  employeeDeductions: number;
  netToPay: number;
  employerCharges: number;
  totalEmployerCost: number;
  months: PayrollAnnualMonth[];
}

export interface PayrollBulletin {
  reference: string;
  period: { month: number; year: number };
  dates: {
    periodStart: string;
    periodEnd: string;
    generatedAt: string;
    paymentDate: string | null;
  };
  currency: string;
  gross: number;
  lines: PayrollBulletinLine[];
  gains: PayrollBulletinLine[];
  deductions: PayrollBulletinLine[];
  employerLines: PayrollBulletinLine[];
  exemptEarnings: number;
  taxableNet: number;
  totalEmployeeDeductions: number;
  advances: number;
  reimbursements: number;
  netToPay: number;
  totalEmployerCharges: number;
  totalEmployerCost: number;
  annualCumulative: PayrollAnnualCumulative;
  validationTrail: PayrollBulletinValidationEvent[];
  validationStatus: PayrollBulletinValidationStatus;
  paymentStatus: PayrollBulletinPaymentStatus;
  paymentInstruction: {
    method: PayrollPaymentMethod;
    bankName: string;
    bankAccount: string;
    beneficiary: string;
  };
}

export interface PayrollStateRow {
  UserId: number;
  matricule: string;
  cnssNumber: string;
  name: string;
  post: string;
  paymentMethod: PayrollPaymentMethod;
  bankName: string;
  bankAccount: string;
  beneficiary: string;
  bulletinReference: string;
  breakdown: PayrollBreakdown;
  gross: number;
  exemptEarnings: number;
  taxableNet: number;
  cnssBase: number;
  cfpBase: number;
  itsBase: number;
  employeeCnss: number;
  employerCnss: number;
  cfpEmployee: number;
  cfpEmployer: number;
  its: number;
  rpp: number;
  legalDeduction: number;
  otherDeductions: number;
  advances: number;
  reimbursements: number;
  totalEmployeeDeductions: number;
  netToPay: number;
  totalEmployerCharges: number;
  totalEmployerCost: number;
}

export interface PayrollStateTotals {
  headcount: number;
  gross: number;
  exemptEarnings: number;
  taxableNet: number;
  cnssBase: number;
  cfpBase: number;
  itsBase: number;
  employeeCnss: number;
  employerCnss: number;
  cfpEmployee: number;
  cfpEmployer: number;
  its: number;
  rpp: number;
  legalDeduction: number;
  otherDeductions: number;
  advances: number;
  reimbursements: number;
  totalEmployeeDeductions: number;
  netToPay: number;
  totalEmployerCharges: number;
  totalEmployerCost: number;
}

export interface PayrollState {
  reference: string;
  period: { month: number; year: number };
  dates: { periodStart: string; periodEnd: string; generatedAt: string };
  rows: PayrollStateRow[];
  totals: PayrollStateTotals;
}

export type PayrollDeclarationKind = "CNSS" | "CFP" | "ITS" | "RECAP";

export interface PayrollDeclarationDoc {
  kind: PayrollDeclarationKind;
  reference: string;
  institution: string;
  title: string;
  periodLabel: string;
  dueDate: string;
  headers: string[];
  rows: string[][];
  totals: { label: string; amount: number }[];
  amountDue: number;
  currency: string;
}

export interface PayrollQuittance {
  reference: string;
  kind: "SALAIRE" | "DECLARATION";
  party: string;
  partyCode: string;
  periodLabel: string;
  date: string;
  amount: number;
  currency: string;
  label: string;
  note: string;
}

export interface PayrollVentilationLine {
  account: string;
  label: string;
  direction: "DEBIT" | "CREDIT";
  amount: number;
  reference: string;
}

export interface PayrollVentilation {
  reference: string;
  periodLabel: string;
  lines: PayrollVentilationLine[];
  totalDebit: number;
  totalCredit: number;
  balanced: boolean;
  currency: string;
}

export interface PayrollBankTransaction {
  date: string;
  reference: string;
  label: string;
  beneficiary: string;
  account: string;
  amount: number;
}

export interface PayrollBankMatch {
  UserId: number;
  matricule: string;
  name: string;
  bulletinReference: string;
  expectedAmount: number;
  paidAmount: number;
  difference: number;
  status: "CONFORME" | "ECART" | "NON_PAYE";
  matchedReferences: string[];
  matchedDates: string[];
}

export interface PayrollBankReconciliation {
  rows: PayrollBankMatch[];
  unmatchedTransactions: PayrollBankTransaction[];
  totalExpected: number;
  totalPaid: number;
  totalDifference: number;
  conformCount: number;
  ecartCount: number;
  unpaidCount: number;
}

export interface PayrollClosingRecord {
  reference: string;
  period: { month: number; year: number };
  actor: string;
  actorRole: string;
  at: string;
  note: string;
  totals: PayrollStateTotals;
}
