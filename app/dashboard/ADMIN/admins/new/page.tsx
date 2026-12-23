"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft, faShieldHalved, faUserShield } from "@fortawesome/free-solid-svg-icons";
import { ClipLoader } from "react-spinners";
import SearchableSelect from "@/components/SearchAbaleSelect";
import {
  RH_CARD,
  RH_CONTAINER,
  RH_FIELD_BASE,
  RH_BTN_PRIMARY,
  RH_BTN_SECONDARY,
  RHField,
  RHFormCard,
  RHHero,
  RHPageLoading,
  RH_PAGE,
} from "@/app/dashboard/ADMIN/_ui";
import { useAddAdmin } from "./hook";

export default function NewAdminPage() {
  const router = useRouter();
  const { status, canAccess, isPlatformAdmin, enterpriseOptions, roleOptions, inputs, setField, isLoading, loadingEnterprises, handleSubmit } = useAddAdmin();

  useEffect(() => { if (status === "authenticated" && !canAccess) router.replace("/home"); }, [status, canAccess, router]);
  if (status === "loading" || loadingEnterprises) return <RHPageLoading label="Chargement du formulaire..." />;

  return (
    <main className={RH_PAGE}>
      <div className={RH_CONTAINER}>
        <RHHero
          label="Administration"
          title="Nouveau compte administrateur"
          description="Créez un compte admin et définissez son rôle ainsi que son entreprise."
          icon={faUserShield}
          chips={[{ label: "Comptes admin", icon: faShieldHalved }, { label: "Création", tone: "orange" }]}
        />

        <div>
          <Link href="/dashboard/ADMIN/admins" className={RH_BTN_SECONDARY}>
            <FontAwesomeIcon icon={faArrowLeft} /> Retour à la liste
          </Link>
        </div>

        <RHFormCard title="Informations du compte" icon={faUserShield} className="overflow-visible" footer={
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/dashboard/ADMIN/admins" className={RH_BTN_SECONDARY}>Annuler</Link>
            <button type="button" onClick={() => void handleSubmit()} disabled={isLoading} className={RH_BTN_PRIMARY}>
              {isLoading ? <ClipLoader color="#ffffff" size={18} /> : "Créer le compte"}
            </button>
          </div>
        }>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <RHField label="Prénom" required>
              <input className={RH_FIELD_BASE} value={inputs.firstname} onChange={(e) => setField("firstname", e.target.value)} placeholder="Prénom" />
            </RHField>
            <RHField label="Nom" required>
              <input className={RH_FIELD_BASE} value={inputs.lastname} onChange={(e) => setField("lastname", e.target.value)} placeholder="Nom" />
            </RHField>
            <RHField label="Email" required>
              <input type="email" className={RH_FIELD_BASE} value={inputs.email} onChange={(e) => setField("email", e.target.value)} placeholder="admin@exemple.com" />
            </RHField>
            <RHField label="Téléphone">
              <input className={RH_FIELD_BASE} value={inputs.phone} onChange={(e) => setField("phone", e.target.value)} placeholder="Numéro de téléphone" />
            </RHField>
            <RHField label="Mot de passe" required hint="Minimum 6 caractères.">
              <input type="password" className={RH_FIELD_BASE} value={inputs.password} onChange={(e) => setField("password", e.target.value)} placeholder="Mot de passe" />
            </RHField>
            <RHField label="Rôle administrateur" required>
              <SearchableSelect
                value={inputs.adminRole}
                options={roleOptions}
                onChange={(v) => setField("adminRole", String(v))}
                placeholder="Sélectionner un rôle"
                searchPlaceholder="Rechercher un rôle..."
                className="h-[50px] py-0"
              />
            </RHField>
            <RHField label="Entreprise" required>
              <SearchableSelect
                value={inputs.EnterpriseId ?? ""}
                options={enterpriseOptions}
                onChange={(v) => setField("EnterpriseId", v === "" ? null : Number(v))}
                placeholder="Sélectionner une entreprise"
                searchPlaceholder="Rechercher une entreprise..."
                className="h-[50px] py-0"
                disabled={!isPlatformAdmin && enterpriseOptions.length <= 1}
              />
            </RHField>
            <RHField label="Service / Département">
              <input className={RH_FIELD_BASE} value={inputs.adminService} onChange={(e) => setField("adminService", e.target.value)} placeholder="Ex: RH, Comptabilité, Réception" />
            </RHField>
          </div>
        </RHFormCard>

        <div className={cn(RH_CARD, "p-4 sm:p-5")}>
          <p className="text-xs leading-6 text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-slate-700 dark:text-slate-200">Note :</span> le rôle détermine les accès dans l’application. Les comptes Super Admin Plateforme ne doivent être attribués qu’aux administrateurs LRCSheet.
          </p>
        </div>
      </div>
    </main>
  );
}

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}
