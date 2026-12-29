import { getToken } from "next-auth/jwt";
import type { NextRequest } from "next/server";
import type { PayrollAccess } from "@/types/payroll";
import { getPayrollAccess } from "@/lib/payroll-access";

export interface PayrollSessionUser {
  id: number;
  adminRole: string;
  EnterpriseId: number;
  MainEnterpriseId: number;
  actorName: string;
  access: PayrollAccess;
}

export async function getPayrollSessionUser(req: NextRequest): Promise<PayrollSessionUser | null> {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  if (!token) return null;

  const raw = token as Record<string, unknown>;
  const adminRole = String(raw.adminRole ?? raw.role ?? "");

  return {
    id: Number(raw.id ?? 0),
    adminRole,
    EnterpriseId: Number(raw.EnterpriseId ?? 0),
    MainEnterpriseId: Number(raw.MainEnterpriseId ?? raw.EnterpriseId ?? 0),
    actorName: String(raw.name ?? raw.email ?? `Administrateur #${Number(raw.id ?? 0)}`),
    access: getPayrollAccess(adminRole),
  };
}

export function isWithinEnterpriseScope(
  user: Pick<PayrollSessionUser, "adminRole" | "EnterpriseId" | "MainEnterpriseId">,
  EnterpriseId: number | null
): boolean {
  if (user.adminRole.toUpperCase().replace(/[\s-]+/g, "_") === "SUPER_ADMIN_PLATFORM") return true;
  const scopeIds = [user.EnterpriseId, user.MainEnterpriseId].filter((id) => id > 0);
  if (scopeIds.length === 0) return false;
  return EnterpriseId !== null && scopeIds.includes(Number(EnterpriseId));
}
