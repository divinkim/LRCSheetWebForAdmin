import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getPayrollSessionUser, isWithinEnterpriseScope } from "@/lib/payroll-auth";
import { sanitizePayrollDossier } from "@/lib/payroll-access";
import { getPayrollDossierByUserId, listPayrollDossiers, savePayrollDossier } from "@/lib/payroll-store";
import { normalizePayrollInput, validatePayrollInput } from "@/lib/payroll";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, context: RouteContext) {
  const user = await getPayrollSessionUser(req);
  if (!user) return NextResponse.json({ message: "Authentification requise" }, { status: 401 });
  if (!user.access.canView) return NextResponse.json({ message: "Accès refusé" }, { status: 403 });

  const { id } = await context.params;
  const UserId = Number(id);
  if (!Number.isInteger(UserId) || UserId <= 0) {
    return NextResponse.json({ message: "Identifiant invalide" }, { status: 400 });
  }

  try {
    const dossier = await getPayrollDossierByUserId(UserId);
    if (!dossier || !isWithinEnterpriseScope(user, dossier.EnterpriseId)) {
      return NextResponse.json({ message: "Dossier introuvable" }, { status: 404 });
    }
    return NextResponse.json({
      message: "Dossier de paie récupéré",
      data: sanitizePayrollDossier(dossier, user.access),
    });
  } catch (error) {
    console.error("Erreur lecture dossier paie:", error);
    return NextResponse.json({ message: "Erreur lors de la lecture du dossier de paie" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, context: RouteContext) {
  const user = await getPayrollSessionUser(req);
  if (!user) return NextResponse.json({ message: "Authentification requise" }, { status: 401 });
  if (!user.access.canEdit) return NextResponse.json({ message: "Accès refusé" }, { status: 403 });

  const { id } = await context.params;
  const UserId = Number(id);
  if (!Number.isInteger(UserId) || UserId <= 0) {
    return NextResponse.json({ message: "Identifiant invalide" }, { status: 400 });
  }

  try {
    const dossiers = await listPayrollDossiers();
    const existing = dossiers.find((dossier) => Number(dossier.UserId) === UserId);
    if (!existing) {
      return NextResponse.json({ message: "Dossier introuvable" }, { status: 404 });
    }
    if (!isWithinEnterpriseScope(user, existing.EnterpriseId)) {
      return NextResponse.json({ message: "Accès refusé" }, { status: 403 });
    }

    const input = normalizePayrollInput(await req.json());
    if (input.UserId !== UserId) {
      return NextResponse.json({ message: "Collaborateur incohérent" }, { status: 400 });
    }
    if (!isWithinEnterpriseScope(user, input.EnterpriseId)) {
      return NextResponse.json({ message: "Entreprise hors périmètre" }, { status: 403 });
    }

    const errors = validatePayrollInput(input);
    if (Object.keys(errors).length > 0) {
      return NextResponse.json({ message: "Données invalides", errors }, { status: 400 });
    }

    const saved = await savePayrollDossier(input);
    return NextResponse.json({
      message: "Dossier de paie mis à jour",
      data: sanitizePayrollDossier(saved, user.access),
    });
  } catch (error) {
    console.error("Erreur mise à jour dossier paie:", error);
    return NextResponse.json({ message: "Erreur lors de la mise à jour du dossier de paie" }, { status: 500 });
  }
}
