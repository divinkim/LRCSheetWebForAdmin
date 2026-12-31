import { providers } from "@/index";
import { normalizePayrollDossier, normalizePayrollVariable } from "@/lib/payroll";
import type {
  PayrollDossier,
  PayrollDossierInput,
  PayrollDossiersResponse,
  PayrollMonthVariable,
  PayrollVariablesResponse,
} from "@/types/payroll";

const DOSSIERS_ENDPOINT = "payroll/dossiers";
const VARIABLES_ENDPOINT = "payroll/variables";

export async function fetchPayrollDossiers(): Promise<PayrollDossier[]> {
  const response = await providers.API.getAll<PayrollDossiersResponse>(
    providers.APIUrl,
    DOSSIERS_ENDPOINT,
    null
  );
  return (response?.data ?? [])
    .map((raw) => normalizePayrollDossier(raw))
    .filter((dossier): dossier is PayrollDossier => dossier !== null);
}

export async function fetchPayrollVariables(filters?: {
  UserId?: number;
  month?: number;
  year?: number;
  approvedOnly?: boolean;
}): Promise<PayrollMonthVariable[]> {
  const response = await providers.API.getAll<PayrollVariablesResponse>(
    providers.APIUrl,
    VARIABLES_ENDPOINT,
    null
  );
  return (response?.data ?? [])
    .map((raw) => normalizePayrollVariable(raw))
    .filter((variable): variable is PayrollMonthVariable => {
      if (!variable) return false;
      if (filters?.UserId && variable.UserId !== filters.UserId) return false;
      if (filters?.month && variable.month !== filters.month) return false;
      if (filters?.year && variable.year !== filters.year) return false;
      if (filters?.approvedOnly && variable.status !== "APPROVED") return false;
      return true;
    });
}

export async function fetchEmployeePayroll(
  UserId: number,
  period?: { month: number; year: number }
): Promise<{ dossier: PayrollDossier | null; variable: PayrollMonthVariable | null }> {
  const [dossiers, variables] = await Promise.all([
    fetchPayrollDossiers(),
    fetchPayrollVariables({ UserId, ...period }),
  ]);
  return {
    dossier: dossiers.find((dossier) => dossier.UserId === UserId) ?? null,
    variable: variables.find((variable) => variable.status === "APPROVED") ?? null,
  };
}

export async function savePayrollDossier(
  input: PayrollDossierInput,
  UserId: number,
  exists: boolean
): Promise<PayrollDossier> {
  const payload: PayrollDossierInput = { ...input, UserId };
  const response = exists
    ? await providers.API.update<PayrollDossier>(
        providers.APIUrl,
        DOSSIERS_ENDPOINT,
        null,
        payload,
        `${UserId}`
      )
    : await providers.API.post<PayrollDossier>(
        providers.APIUrl,
        DOSSIERS_ENDPOINT,
        null,
        payload
      );
  return normalizePayrollDossier(response) ?? response;
}
