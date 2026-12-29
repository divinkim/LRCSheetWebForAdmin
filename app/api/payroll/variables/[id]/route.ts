import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getPayrollSessionUser, isWithinEnterpriseScope } from "@/lib/payroll-auth";
import { getVariableAccess, sanitizePayrollVariable } from "@/lib/payroll-access";
import { getPayrollVariableById, updatePayrollVariableStatus } from "@/lib/payroll-store";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, context: RouteContext) {
  const user = await getPayrollSessionUser(_req);
  if (!user) return NextResponse.json({ message: "Authentification requise" }, { status: 401 });

  const access = getVariableAccess(user.adminRole);
  if (!access.canView) return NextResponse.json({ message: "Accès refusé" }, { status: 403 });

  const { id } = await context.params;
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return NextResponse.json({ message: "Identifiant invalide" }, { status: 400 });
  }

  const variable = await getPayrollVariableById(numericId);
  if (!variable) return NextResponse.json({ message: "Variables introuvables" }, { status: 404 });
  if (!isWithinEnterpriseScope(user, variable.EnterpriseId)) {
    return NextResponse.json({ message: "Accès refusé" }, { status: 403 });
  }

  return NextResponse.json({
    message: "Variables du mois récupérées",
    data: sanitizePayrollVariable(variable, access),
  });
}

export async function PATCH(req: NextRequest, context: RouteContext) {
  const user = await getPayrollSessionUser(req);
  if (!user) return NextResponse.json({ message: "Authentification requise" }, { status: 401 });

  const access = getVariableAccess(user.adminRole);
  const { id } = await context.params;
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return NextResponse.json({ message: "Identifiant invalide" }, { status: 400 });
  }

  let body: { action?: unknown; reason?: unknown };
  try {
    body = (await req.json()) as { action?: unknown; reason?: unknown };
  } catch {
    return NextResponse.json({ message: "Corps JSON invalide" }, { status: 400 });
  }

  const action = String(body.action ?? "").toUpperCase();
  if (action === "SUBMIT" && !access.canPropose) {
    return NextResponse.json({ message: "Accès refusé" }, { status: 403 });
  }
  if ((action === "APPROVE" || action === "REJECT") && !access.canApprove) {
    return NextResponse.json({ message: "Approbation réservée aux super-administrateurs" }, { status: 403 });
  }
  if (!["SUBMIT", "APPROVE", "REJECT"].includes(action)) {
    return NextResponse.json({ message: "Action invalide" }, { status: 400 });
  }

  const variable = await getPayrollVariableById(numericId);
  if (!variable) return NextResponse.json({ message: "Variables introuvables" }, { status: 404 });
  if (!isWithinEnterpriseScope(user, variable.EnterpriseId)) {
    return NextResponse.json({ message: "Accès refusé" }, { status: 403 });
  }

  const updated = await updatePayrollVariableStatus(
    numericId,
    action as "SUBMIT" | "APPROVE" | "REJECT",
    user.actorName,
    user.adminRole,
    body.reason === undefined || body.reason === null ? undefined : String(body.reason)
  );

  return NextResponse.json({
    message: "Statut des variables mis à jour",
    data: updated ? sanitizePayrollVariable(updated, access) : null,
  });
}
