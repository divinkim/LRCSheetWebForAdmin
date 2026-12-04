"use client";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faSpinner,
  faBuilding,
  faImage,
  faCircleCheck,
  faLandmark,
  faPlus,
} from "@fortawesome/free-solid-svg-icons";
import { formElements } from "@/components/FormElements/forms";
import { providers } from "@/index";
import { cn } from "@/lib/utils";
import useAddDepartment from "./hook";
import { EnterpriseDto, UploadFileResponseDto } from "@/types/global";
import SearchableSelect from "@/components/SearchAbaleSelect";
import {
  RH_PAGE,
  RH_CONTAINER,
  RH_FIELD_BASE,
  RH_FILE_FIELD,
  RH_BTN_PRIMARY,
  RHHero,
  RHField,
  RHNavLink,
  RHFormCard,
} from "@/app/dashboard/RH/_ui";

export default function AddEnterprise() {
  const {
    dynamicOptions,
    staticOptions,
    inputs,
    setInputs,
    isLoading,
    handleSubmit,
    adminRole,
    LOCAL_KEY,
  } = useAddDepartment();

  return (
    <main className={RH_PAGE}>
      <div
        aria-hidden
        className="pointer-events-none absolute -right-32 -top-40 h-[420px] w-[420px] rounded-full bg-[#359ADE]/[0.06] blur-[110px]"
      />
      <div className={RH_CONTAINER}>
        {formElements.map((element, idx) => (
          <div key={idx} className="space-y-6">
            <RHHero
              label="Administration de la plateforme"
              title="Ajouter une nouvelle entreprise"
              description="Renseignez les détails ci-dessous pour configurer la nouvelle entité."
              icon={faLandmark}
              chips={[
                { label: "Section OTHERS", icon: faBuilding, tone: "blue" },
                { label: "Nouvelle entreprise", icon: faPlus, tone: "orange" },
              ]}
            />

            <div className="flex flex-wrap items-center gap-3">
              {element.addOrUpdateEnterprise?.navigationLinks?.map(
                (navItem: any, index: number) => {
                  // Règle de masquage selon le rôle
                  if (index === 1 && adminRole !== "Super-Admin") return null;

                  return (
                    <RHNavLink key={index} href={navItem.href} icon={navItem.icon}>
                      {navItem.title}
                    </RHNavLink>
                  );
                }
              )}
            </div>

            <RHFormCard
              title="Formulaire de création"
              icon={faBuilding}
              footer={
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={isLoading}
                  className={cn(RH_BTN_PRIMARY, "min-w-[160px] px-6 py-3")}
                >
                  {isLoading ? (
                    <>
                      <FontAwesomeIcon
                        icon={faSpinner}
                        className="h-4 w-4 animate-spin text-white"
                      />
                      <span>Traitement...</span>
                    </>
                  ) : (
                    <span>Exécuter</span>
                  )}
                </button>
              }
            >
              {inputs?.logo && (
                <div className="mb-8 flex items-center gap-4 rounded-xl border border-[#359ADE]/20 bg-gradient-to-r from-[#359ADE]/[0.08] to-transparent p-4 transition-all dark:border-[#359ADE]/20 dark:from-[#359ADE]/10">
                  <img
                    src={`${providers.ImageUrl}/${inputs.logo}`}
                    alt="Aperçu du logo"
                    className="h-16 w-16 rounded-xl border-2 border-[#359ADE] object-cover shadow-md ring-4 ring-[#359ADE]/10"
                  />
                  <div>
                    <p className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-slate-200">
                      <FontAwesomeIcon icon={faImage} className="text-[#359ADE]" />
                      Image / Logo téléversé
                      <FontAwesomeIcon icon={faCircleCheck} className="text-emerald-500" />
                    </p>
                    <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                      Le fichier a été correctement enregistré sur le serveur.
                    </p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-x-6 gap-y-6 md:grid-cols-2 xl:grid-cols-3">
                {element.addOrUpdateEnterprise?.inputs?.map((e: any) => {
                  const isSubscriptionField = ["subscriptionStatus", "subscriptionType"].includes(
                    e.alias
                  );
                  const isHidden =
                    isSubscriptionField && adminRole !== "Super_Admin_Platform";

                  return (
                    <RHField
                      key={e.alias}
                      label={e.label}
                      required={e.requireField}
                      className={cn(
                        e.textarea && "md:col-span-2 xl:col-span-3",
                        isHidden && "hidden"
                      )}
                    >
                      {!e.selectedInput && !e.textarea && (
                        <input
                          type={e.type}
                          value={
                            e.type === "file"
                              ? undefined
                              : ((inputs?.[e.alias] ?? "") as string | number)
                          }
                          maxLength={e.type === "tel" ? 9 : undefined}
                          placeholder={e.placeholder}
                          onChange={async (v) => {
                            const field = e.alias;
                            if (e.type === "file") {
                              const file = v.target.files?.[0];
                              if (!file) return;
                              const response = await providers.API.post<UploadFileResponseDto>(
                                providers.APIUrl,
                                "upload-single",
                                null,
                                { file }
                              );

                              const updatedInputs = {
                                ...inputs,
                                [field]: response.filename,
                              } as EnterpriseDto;

                              setInputs(updatedInputs);
                              localStorage.setItem(
                                LOCAL_KEY,
                                JSON.stringify(updatedInputs)
                              );
                              return;
                            }
                            const updatedInputs = {
                              ...inputs,
                              [field]: v.target.value,
                            } as EnterpriseDto;
                            setInputs(updatedInputs);
                            localStorage.setItem(
                              LOCAL_KEY,
                              JSON.stringify(updatedInputs)
                            );
                          }}
                          className={cn(
                            RH_FIELD_BASE,
                            e.type === "file" && RH_FILE_FIELD
                          )}
                        />
                      )}

                      {e.selectedInput && !e.textarea && (
                        <SearchableSelect
                          value={(inputs?.[e.alias] ?? "") as string | number}
                          placeholder={e.placeholder}
                          options={
                            e.dynamicOptions?.status
                              ? dynamicOptions.find((item) => item.alias === e.alias)
                                  ?.arrayData ?? []
                              : (staticOptions.find((item) => item.alias === e.alias)
                                  ?.arrayData ?? [])
                          }
                          onChange={(val) => {
                            const data = {
                              ...inputs,
                              [e.alias]: e.type === "number" ? Number(val) || 0 : val,
                            } as EnterpriseDto;

                            setInputs(data);
                            localStorage.setItem(LOCAL_KEY, JSON.stringify(data));
                          }}
                        />
                      )}

                      {e.textarea && (
                        <textarea
                          rows={4}
                          value={(inputs?.[e.alias] ?? "") as string}
                          onChange={(v) => {
                            const field = e.alias;
                            const fieldValue = {
                              ...inputs,
                              [field]: v.target.value,
                            } as EnterpriseDto;
                            setInputs(fieldValue);
                            localStorage.setItem(
                              LOCAL_KEY,
                              JSON.stringify(fieldValue)
                            );
                          }}
                          placeholder={e.placeholder}
                          className={cn(RH_FIELD_BASE, "resize-y")}
                        />
                      )}
                    </RHField>
                  );
                })}
              </div>
            </RHFormCard>
          </div>
        ))}
      </div>
    </main>
  );
}
