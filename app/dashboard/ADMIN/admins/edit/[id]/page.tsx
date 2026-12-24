"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft, faShieldHalved, faUserShield } from "@fortawesome/free-solid-svg-icons";
import { ClipLoader } from "react-spinners";
import { providers } from "@/index";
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
import { useEditAdmin } from "./hook";

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export default function EditAdminPage() {
  const router = useRouter();
  const {
    status,
    canAccess,
    isPlatformAdmin,
    enterpriseOptions,
    serviceTypeOptions,
    roleOptions,
    inputs,
    setField,
    uploadPhoto,
    isLoading,
    loading,
    handleSubmit,
    found,
    currentAdminId,
    id,
  } = useEditAdmin();

  useEffect(() => { if (status === "authenticated" && !canAccess) router.replace("/home"); }, [status, canAccess, router]);
  if (status === "loading" || loading) return <RHPageLoading label="Chargement du compte..." />;

  if (!found) {
    return (
      <main className={RH_PAGE}>
        <div className={RH_CONTAINER}>
          <div className={cn(RH_CARD, "p-8 text-center")}>
            <h1 className="text-lg font-bold text-slate-900 dark:text-white">Compte introuvable</h1>
            <p className="mt-2 text-sm text-slate-500">Le compte administrateur demandé n&apos;existe pas.</p>
            <Link href="/dashboard/ADMIN/admins" className={cn(RH_BTN_PRIMARY, "mt-5 inline-flex")}>Retour à la liste</Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className={RH_PAGE}>
      <div className={RH_CONTAINER}>
        <RHHero
          label="Administration"
          title="Modifier le compte administrateur"
          description={`Mettez à jour les informations et les accès du compte #${id}.`}
          icon={faUserShield}
          chips={[{ label: "Comptes admin", icon: faShieldHalved }, { label: id === currentAdminId ? "Votre compte" : "Édition", tone: "orange" }]}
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
              {isLoading ? <ClipLoader color="#ffffff" size={18} /> : "Enregistrer les modifications"}
            </button>
          </div>
        }>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <RHField label="Nom complet" required>
              <input className={RH_FIELD_BASE} value={inputs.fullname} onChange={(e) => setField("fullname", e.target.value)} placeholder="Nom et prénom" />
            </RHField>
            <RHField label="Email" required>
              <input type="email" className={RH_FIELD_BASE} value={inputs.email} onChange={(e) => setField("email", e.target.value)} placeholder="admin@exemple.com" />
            </RHField>
            <RHField label="Téléphone">
              <input className={RH_FIELD_BASE} value={inputs.phone} onChange={(e) => setField("phone", e.target.value)} placeholder="Numéro de téléphone" />
            </RHField>
            <RHField label="Nouveau mot de passe" hint="Laissez vide pour ne pas modifier le mot de passe.">
              <input type="password" className={RH_FIELD_BASE} value={inputs.password} onChange={(e) => setField("password", e.target.value)} placeholder="Nouveau mot de passe" />
            </RHField>
            <RHField label="Rôle administrateur" required>
              <SearchableSelect value={inputs.role} options={roleOptions} onChange={(v) => setField("role", String(v))} placeholder="Sélectionner un rôle" searchPlaceholder="Rechercher un rôle..." className="h-[50px] py-0" />
            </RHField>
            <RHField label="Statut" required>
              <SearchableSelect
                value={inputs.status ? "active" : "inactive"}
                options={[{ value: "active", title: "Actif" }, { value: "inactive", title: "Inactif" }]}
                onChange={(v) => setField("status", v === "active")}
                placeholder="Sélectionner un statut"
                searchPlaceholder="Rechercher..."
                className="h-[50px] py-0"
              />
            </RHField>
            <RHField label="Entreprise" required>
              <SearchableSelect value={inputs.EnterpriseId ?? ""} options={enterpriseOptions} onChange={(v) => setField("EnterpriseId", v === "" ? null : Number(v))} placeholder="Sélectionner une entreprise" searchPlaceholder="Rechercher une entreprise..." className="h-[50px] py-0" disabled={!isPlatformAdmin && enterpriseOptions.length <= 1} />
            </RHField>
            <RHField label="Type de service" hint="Associé à l'entreprise sélectionnée.">
              <SearchableSelect
                value={inputs.ServiceTypeId ?? ""}
                options={serviceTypeOptions}
                onChange={(v) => setField("ServiceTypeId", v === "" ? null : Number(v))}
                placeholder="Aucun service"
                searchPlaceholder="Rechercher un type de service..."
                className="h-[50px] py-0"
              />
            </RHField>
            <RHField label="Photo de profil" spanFull>
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#359ADE]/10 text-lg font-bold text-[#359ADE]">
                  {inputs.photo ? (
                    <img src={`${providers.ImageUrl}/${inputs.photo}`} alt="Aperçu" className="h-full w-full object-cover" />
                  ) : (
                    inputs.fullname.slice(0, 1).toUpperCase() || "A"
                  )}
                </div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void uploadPhoto(file);
                  }}
                  className={RH_FIELD_BASE}
                />
              </div>
            </RHField>
          </div>
        </RHFormCard>
      </div>
    </main>
  );
}
