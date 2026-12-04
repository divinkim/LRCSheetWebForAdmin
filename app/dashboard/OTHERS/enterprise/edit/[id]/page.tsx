"use client";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faSpinner,
  faBuilding,
  faImage,
  faLandmark,
  faPenToSquare,
} from "@fortawesome/free-solid-svg-icons";
import { formElements } from "@/components/FormElements/forms";
import { providers } from "@/index";
import { cn } from "@/lib/utils";
import UpdateCompanyHookModal from "./hook";
import { UploadFileResponseDto } from "@/types/global";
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

export default function UpdateCompany() {
  const {
    dynamicOptions,
    staticOptions,
    inputs,
    setInputs,
    isLoading,
    handleSubmit,
    adminRole,
    LOCAL_KEY,
  } = UpdateCompanyHookModal();

  if (!inputs) return null;

  const currentFormElement = formElements[0];

  return (
    <main className={RH_PAGE}>
      <div
        aria-hidden
        className="pointer-events-none absolute -right-32 -top-40 h-[420px] w-[420px] rounded-full bg-[#359ADE]/[0.06] blur-[110px]"
      />
      <div className={RH_CONTAINER}>
        <RHHero
          label="Administration de la plateforme"
          title="Modifier une entreprise existante"
          description="Mettez à jour les coordonnées et paramètres généraux de l'organisation."
          icon={faPenToSquare}
          chips={[
            { label: "Section OTHERS", icon: faBuilding, tone: "blue" },
            { label: "Modification", icon: faPenToSquare, tone: "orange" },
          ]}
        />

        <div className="flex flex-wrap items-center gap-3">
          {currentFormElement?.addOrUpdateEnterprise?.navigationLinks?.map(
            (navItem: any, index: number) => (
              <RHNavLink key={index} href={navItem.href} icon={navItem.icon}>
                {navItem.title}
              </RHNavLink>
            )
          )}
        </div>

        <RHFormCard
          title={
            currentFormElement?.addOrUpdateEnterprise?.updateEnterpriseTitleForm ??
            "Formulaire de modification"
          }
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
                  <span>Chargement...</span>
                </>
              ) : (
                <span>Enregistrer les modifications</span>
              )}
            </button>
          }
        >
          {inputs.logo && (
            <div className="mb-8 flex items-center gap-4 rounded-xl border border-[#359ADE]/20 bg-gradient-to-r from-[#359ADE]/[0.08] to-transparent p-4 transition-all dark:border-[#359ADE]/20 dark:from-[#359ADE]/10">
              <img
                src={`${providers.ImageUrl}/${inputs.logo}`}
                alt="Logo de l'entreprise"
                className="h-16 w-16 rounded-xl border-2 border-[#359ADE] bg-white object-contain p-1 shadow-md ring-4 ring-[#359ADE]/10 dark:bg-slate-800"
              />
              <div>
                <p className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-slate-200">
                  <FontAwesomeIcon icon={faImage} className="text-[#359ADE]" />
                  Logo de l'entreprise téléversé
                </p>
                <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                  {inputs.name || "L'image a bien été chargée sur le serveur."}
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-x-6 gap-y-6 md:grid-cols-2 xl:grid-cols-3">
            {currentFormElement?.addOrUpdateEnterprise?.inputs?.map(
              (e: any) => {
                const isSubscriptionField = [
                  "subscriptionStatus",
                  "subscriptionType",
                ].includes(e.alias);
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
                    {e.textarea ? (
                      <textarea
                        rows={4}
                        value={(inputs[e.alias] ?? "") as string}
                        placeholder={e.placeholder}
                        onChange={(v) => {
                          const field = e.alias;
                          const fieldValue = {
                            ...inputs,
                            [field]:
                              e.type === "number"
                                ? parseInt(v.target.value)
                                : v.target.value,
                          };
                          setInputs(fieldValue);
                          localStorage.setItem(
                            LOCAL_KEY,
                            JSON.stringify(fieldValue)
                          );
                        }}
                        className={cn(RH_FIELD_BASE, "resize-y")}
                      />
                    ) : e.selectedInput ? (
                      <SearchableSelect
                        value={(inputs[e.alias] ?? "") as string | number}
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
                          };
                          setInputs(data);
                          localStorage.setItem(LOCAL_KEY, JSON.stringify(data));
                        }}
                      />
                    ) : (
                      <input
                        type={e.type}
                        value={
                          e.type === "file"
                            ? undefined
                            : ((inputs[e.alias] ?? "") as string | number)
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
                            };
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
                          };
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
                  </RHField>
                );
              }
            )}
          </div>
        </RHFormCard>
      </div>
    </main>
  );
}
