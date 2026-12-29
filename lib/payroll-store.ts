import { promises as fs } from "fs";
import path from "path";
import type {
  PayrollDossier,
  PayrollDossierInput,
  PayrollMonthVariable,
  PayrollVariableAction,
  PayrollVariableHistoryEntry,
  PayrollVariableInput,
  PayrollVariableStatus,
  PayrollVariableValues,
} from "@/types/payroll";

const DATA_DIR = path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "payroll-dossiers.json");
const VARIABLE_FILE = path.join(DATA_DIR, "payroll-variables.json");

interface PayrollStore {
  dossiers: PayrollDossier[];
}

interface PayrollVariableStore {
  variables: PayrollMonthVariable[];
}

async function readJson<T extends object>(file: string, key: string): Promise<T> {
  const empty = { [key]: [] } as T;
  try {
    const content = await fs.readFile(file, "utf-8");
    const parsed = JSON.parse(content) as Record<string, unknown>;
    return { [key]: Array.isArray(parsed[key]) ? parsed[key] : [] } as T;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return empty;
    throw error;
  }
}

async function writeJson(file: string, payload: unknown): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmpFile = `${file}.${process.pid}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(payload, null, 2), "utf-8");
  await fs.rename(tmpFile, file);
}

async function readStore(): Promise<PayrollStore> {
  return readJson<PayrollStore>(DATA_FILE, "dossiers");
}

async function writeStore(store: PayrollStore): Promise<void> {
  await writeJson(DATA_FILE, store);
}

async function readVariableStore(): Promise<PayrollVariableStore> {
  return readJson<PayrollVariableStore>(VARIABLE_FILE, "variables");
}

async function writeVariableStore(store: PayrollVariableStore): Promise<void> {
  await writeJson(VARIABLE_FILE, store);
}

function variableValues(variable: PayrollVariableValues): PayrollVariableValues {
  return {
    presentDays: Number(variable.presentDays) || 0,
    absentDays: Number(variable.absentDays) || 0,
    lateDays: Number(variable.lateDays) || 0,
    approvedLeaveDays: Number(variable.approvedLeaveDays) || 0,
    overtimeHours: Number(variable.overtimeHours) || 0,
    overtimeRate: Number(variable.overtimeRate) || 0,
    primeCommission: Number(variable.primeCommission) || 0,
    avantageEnNature: Number(variable.avantageEnNature) || 0,
    remboursement: Number(variable.remboursement) || 0,
    absenceDeduction: Number(variable.absenceDeduction) || 0,
    exemptElements: Number(variable.exemptElements) || 0,
    advances: Number(variable.advances) || 0,
  };
}

function appendHistory(
  variable: PayrollMonthVariable,
  action: PayrollVariableAction,
  actor: string,
  actorRole: string,
  note?: string
): PayrollVariableHistoryEntry[] {
  return [
    ...(Array.isArray(variable.history) ? variable.history : []),
    {
      action,
      actor,
      actorRole,
      at: new Date().toISOString(),
      note: note || undefined,
      status: variable.status,
      values: variableValues(variable),
    },
  ];
}

export async function listPayrollDossiers(): Promise<PayrollDossier[]> {
  const store = await readStore();
  return store.dossiers;
}

export async function getPayrollDossierByUserId(UserId: number): Promise<PayrollDossier | null> {
  const store = await readStore();
  return store.dossiers.find((dossier) => Number(dossier.UserId) === UserId) ?? null;
}

export async function savePayrollDossier(input: PayrollDossierInput): Promise<PayrollDossier> {
  const store = await readStore();
  const now = new Date().toISOString();
  const UserId = Number(input.UserId);

  const existingIndex = store.dossiers.findIndex((dossier) => Number(dossier.UserId) === UserId);
  const existing = existingIndex >= 0 ? store.dossiers[existingIndex] : null;

  const saved: PayrollDossier = {
    ...input,
    id: existing?.id ?? Date.now(),
    UserId,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };

  if (existingIndex >= 0) {
    store.dossiers[existingIndex] = saved;
  } else {
    store.dossiers.push(saved);
  }

  await writeStore(store);
  return saved;
}

export async function listPayrollVariables(filters?: {
  month?: number;
  year?: number;
  UserId?: number;
}): Promise<PayrollMonthVariable[]> {
  const store = await readVariableStore();
  return store.variables
    .filter((variable) => {
      if (filters?.month && Number(variable.month) !== filters.month) return false;
      if (filters?.year && Number(variable.year) !== filters.year) return false;
      if (filters?.UserId && Number(variable.UserId) !== filters.UserId) return false;
      return true;
    })
    .sort(
      (a, b) =>
        Number(b.year) - Number(a.year) ||
        Number(b.month) - Number(a.month) ||
        String(b.updatedAt ?? "").localeCompare(String(a.updatedAt ?? ""))
    );
}

export async function getPayrollVariableById(id: number): Promise<PayrollMonthVariable | null> {
  const store = await readVariableStore();
  return store.variables.find((variable) => Number(variable.id) === id) ?? null;
}

export async function getApprovedVariableForPeriod(
  UserId: number,
  month: number,
  year: number
): Promise<PayrollMonthVariable | null> {
  const store = await readVariableStore();
  return (
    store.variables.find(
      (variable) =>
        Number(variable.UserId) === UserId &&
        Number(variable.month) === month &&
        Number(variable.year) === year &&
        variable.status === "APPROVED"
    ) ?? null
  );
}

export async function savePayrollVariable(
  input: PayrollVariableInput,
  actor: string,
  actorRole: string,
  canEditAmounts: boolean
): Promise<PayrollMonthVariable> {
  const store = await readVariableStore();
  const now = new Date().toISOString();
  const UserId = Number(input.UserId);
  const index = store.variables.findIndex(
    (variable) =>
      Number(variable.UserId) === UserId &&
      Number(variable.month) === input.month &&
      Number(variable.year) === input.year
  );
  const existing = index >= 0 ? store.variables[index] : null;

  const mergedValues = variableValues({
    presentDays: input.presentDays,
    absentDays: input.absentDays,
    lateDays: input.lateDays,
    approvedLeaveDays: input.approvedLeaveDays,
    overtimeHours: input.overtimeHours,
    overtimeRate: canEditAmounts ? input.overtimeRate : (existing?.overtimeRate ?? 0),
    primeCommission: canEditAmounts ? input.primeCommission : (existing?.primeCommission ?? 0),
    avantageEnNature: canEditAmounts ? input.avantageEnNature : (existing?.avantageEnNature ?? 0),
    remboursement: canEditAmounts ? input.remboursement : (existing?.remboursement ?? 0),
    absenceDeduction: canEditAmounts ? input.absenceDeduction : (existing?.absenceDeduction ?? 0),
    exemptElements: canEditAmounts ? input.exemptElements : (existing?.exemptElements ?? 0),
    advances: canEditAmounts ? input.advances : (existing?.advances ?? 0),
  });

  const status: PayrollVariableStatus = input.submit ? "PENDING" : "DRAFT";
  const saved: PayrollMonthVariable = {
    ...mergedValues,
    id: existing?.id ?? Date.now(),
    UserId,
    EnterpriseId: input.EnterpriseId ?? existing?.EnterpriseId ?? null,
    month: input.month,
    year: input.year,
    notes: input.notes,
    status,
    submittedBy: input.submit ? actor : null,
    submittedAt: input.submit ? now : null,
    approvedBy: null,
    approvedAt: null,
    rejectedReason: null,
    history: [],
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };

  const action: PayrollVariableAction = !existing
    ? input.submit
      ? "SUBMITTED"
      : "CREATED"
    : input.submit
      ? "SUBMITTED"
      : "UPDATED";
  saved.history = appendHistory(saved, action, actor, actorRole);

  if (index >= 0) {
    store.variables[index] = saved;
  } else {
    store.variables.push(saved);
  }

  await writeVariableStore(store);
  return saved;
}

export async function updatePayrollVariableStatus(
  id: number,
  action: "SUBMIT" | "APPROVE" | "REJECT",
  actor: string,
  actorRole: string,
  reason?: string
): Promise<PayrollMonthVariable | null> {
  const store = await readVariableStore();
  const index = store.variables.findIndex((variable) => Number(variable.id) === id);
  if (index < 0) return null;

  const existing = store.variables[index];
  const now = new Date().toISOString();
  const historyAction: PayrollVariableAction =
    action === "SUBMIT" ? "SUBMITTED" : action === "APPROVE" ? "APPROVED" : "REJECTED";
  const status: PayrollVariableStatus =
    action === "SUBMIT" ? "PENDING" : action === "APPROVE" ? "APPROVED" : "REJECTED";

  const updated: PayrollMonthVariable = {
    ...existing,
    status,
    submittedBy: action === "SUBMIT" ? actor : existing.submittedBy,
    submittedAt: action === "SUBMIT" ? now : existing.submittedAt,
    approvedBy: action === "APPROVE" ? actor : null,
    approvedAt: action === "APPROVE" ? now : null,
    rejectedReason: action === "REJECT" ? (reason?.trim() || "Rejeté") : null,
    updatedAt: now,
  };
  updated.history = appendHistory(updated, historyAction, actor, actorRole, reason);

  store.variables[index] = updated;
  await writeVariableStore(store);
  return updated;
}
