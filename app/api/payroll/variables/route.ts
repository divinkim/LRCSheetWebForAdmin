import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getPayrollSessionUser, isWithinEnterpriseScope } from "@/lib/payroll-auth";
import { getVariableAccess, sanitizePayrollVariable } from "@/lib/payroll-access";
import { normalizeVariableInput, validateVariableInput } from "@/lib/payroll";
import { listPayrollVariables, savePayrollVariable } from "@/lib/payroll-store";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getPayrollSessionUser(req);
  if (!user) return NextResponse.json({ message: "Authentification requise" }, { status: 401 });

  const access = getVariableAccess(user.adminRole);
  if (!access.canView) return NextResponse.json({ message: "Accès refusé" }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const monthParam = searchParams.get("month");
  const yearParam = searchParams.get("year");
  const UserIdParam = searchParams.get("UserId");

  const variables = await listPayrollVariables({
    month: monthParam ? Number(monthParam) : undefined,
    year: yearParam ? Number(yearParam) : undefined,
    UserId: UserIdParam ? Number(UserIdParam) : undefined,
  });

  const scoped = variables
    .filter((variable) => isWithinEnterpriseScope(user, variable.EnterpriseId))
    .map((variable) => sanitizePayrollVariable(variable, access));

  return NextResponse.json({ message: "Variables du mois récupérées", data: scoped });
}

export async function POST(req: NextRequest) {
  const user = await getPayrollSessionUser(req);
  if (!user) return NextResponse.json({ message: "Authentification requise" }, { status: 401 });

  const access = getVariableAccess(user.adminRole);
  if (!access.canPropose) return NextResponse.json({ message: "Accès refusé" }, { status: 403 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ message: "Corps JSON invalide" }, { status: 400 });
  }

  const input = normalizeVariableInput(body);
  const errors = validateVariableInput(input);
  if (Object.keys(errors).length > 0) {
    return NextResponse.json({ message: "Données invalides", errors }, { status: 400 });
  }
  if (!isWithinEnterpriseScope(user, input.EnterpriseId)) {
    return NextResponse.json({ message: "Entreprise hors périmètre" }, { status: 403 });
  }

  const saved = await savePayrollVariable(input, user.actorName, user.adminRole, access.canEditAmounts);
  return NextResponse.json(
    { message: "Variables du mois enregistrées", data: sanitizePayrollVariable(saved, access) },
    { status: 201 }
  );
}
