import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getPayrollSessionUser, isWithinEnterpriseScope } from "@/lib/payroll-auth";
import { sanitizePayrollDossier } from "@/lib/payroll-access";
import { listPayrollDossiers, savePayrollDossier } from "@/lib/payroll-store";
import { normalizePayrollInput, validatePayrollInput } from "@/lib/payroll";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getPayrollSessionUser(req);
  if (!user) return NextResponse.json({ message: "Authentification requise" }, { status: 401 });
  if (!user.access.canView) return NextResponse.json({ message: "Accès refusé" }, { status: 403 });

  try {
    const dossiers = (await listPayrollDossiers()).filter((dossier) =>
      isWithinEnterpriseScope(user, dossier.EnterpriseId)
    );

    return NextResponse.json({
      message: "Dossiers de paie récupérés",
      data: dossiers.map((dossier) => sanitizePayrollDossier(dossier, user.access)),
    });
  } catch (error) {
    console.error("Erreur lecture dossiers paie:", error);
    return NextResponse.json({ message: "Erreur lors de la lecture des dossiers de paie" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const user = await getPayrollSessionUser(req);
  if (!user) return NextResponse.json({ message: "Authentification requise" }, { status: 401 });
  if (!user.access.canEdit) return NextResponse.json({ message: "Accès refusé" }, { status: 403 });

  try {
    const input = normalizePayrollInput(await req.json());
    if (!isWithinEnterpriseScope(user, input.EnterpriseId)) {
      return NextResponse.json({ message: "Entreprise hors périmètre" }, { status: 403 });
    }

    const errors = validatePayrollInput(input);
    if (Object.keys(errors).length > 0) {
      return NextResponse.json({ message: "Données invalides", errors }, { status: 400 });
    }

    const saved = await savePayrollDossier(input);
    return NextResponse.json(
      { message: "Dossier de paie enregistré", data: sanitizePayrollDossier(saved, user.access) },
      { status: 201 }
    );
  } catch (error) {
    console.error("Erreur enregistrement dossier paie:", error);
    return NextResponse.json({ message: "Erreur lors de l'enregistrement du dossier de paie" }, { status: 500 });
  }
}
