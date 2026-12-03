'use client';

import { faFileContract } from "@fortawesome/free-solid-svg-icons";
import { ClipLoader } from "react-spinners";
import { formElements } from "@/components/FormElements/forms";
import { providers } from "@/index";
import { cn } from "@/lib/utils";
import useAddContractType from "./hook";
import {
  RHHero,
  RHAsideStat,
  RHField,
  RHFormCard,
  RH_BTN_PRIMARY,
  RH_FIELD_BASE,
  RH_FILE_FIELD,
  RH_SELECT_BASE,
  RH_PAGE,
  RH_CONTAINER,
} from "@/app/dashboard/ADMIN/_ui";

export default function AddContractType() {
  const {
    dynamicArrayData,
    staticArrayData,
    inputs,
    setInputs,
    isLoading,
    handleSubmit,
    adminRole,
  } = useAddContractType();

  return (
    <main className={RH_PAGE}>
      <div className={RH_CONTAINER}>
        {formElements.map((element, idx) => (
          <RHHero
            key={idx}
            label="Espace administration"
            title="Ajouter un type de contrat"
            description="Renseignez les informations ci-dessous pour créer une nouvelle catégorie de contrat."
            icon={faFileContract}
            chips={[
              { label: "Administration" },
              { label: "Nouveau type" },
            ]}
            aside={
              <RHAsideStat
                label="Formulaire"
                value="Type"
                caption="Fiche à compléter"
                icon={faFileContract}
              />
            }
          />
        ))}

        {formElements.map((element, idx) => (
          <RHFormCard
            key={idx}
            title={element.addTypeContratUser.titleTypeContract}
            icon={faFileContract}
            className="overflow-visible"
            footer={
              <button
                type="button"
                onClick={() => handleSubmit()}
                disabled={isLoading}
                className={RH_BTN_PRIMARY}
              >
                {isLoading ? (
                  <ClipLoader color="#ffffff" size={18} />
                ) : (
                  <span>Exécuter</span>
                )}
              </button>
            }
          >
            {inputs.photo && (
              <div className="mb-8 flex items-center gap-4 rounded-xl border border-[#359ADE]/20 bg-[#359ADE]/5 p-4">
                <img
                  src={`${providers.APIUrl}/images/${inputs.photo}`}
                  alt="Aperçu"
                  className="h-16 w-16 rounded-full border-2 border-[#359ADE] object-cover shadow-sm"
                />
                <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                  Image téléversée
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {formElements.map((element) =>
                element.addTypeContratUser.inputs.map((e) => {
                  const isHidden =
                    e.alias === "adminService" &&
                    ["Super-Admin", "Supervisor-Admin", "client", null].includes(
                      inputs.role
                    );

                  if (isHidden) return null;

                  return (
                    <RHField
                      key={e.alias}
                      label={e.label}
                      required={e.requireField}
                      className={cn(e.textarea && "md:col-span-2")}
                    >
                      {!e.selectedInput && !e.textarea && (
                        <input
                          value={inputs[e.alias] ?? ""}
                          onChange={async (v) => {
                            let field = e.alias;
                            if (e.type === "file") {
                              const files = v.target.files?.[0];
                              await providers.API.post(
                                providers.APIUrl,
                                "sendFiles",
                                null,
                                { files }
                              );
                            }
                            setInputs({
                              ...inputs,
                              [field]: v.target.value,
                            });
                            localStorage.setItem(
                              "inputMemoryOfAddContractTypePage",
                              JSON.stringify({ ...inputs, [field]: v.target.value })
                            );
                          }}
                          type={e.type}
                          maxLength={e.type === "tel" ? 9 : undefined}
                          placeholder={e.placeholder}
                          className={cn(
                            RH_FIELD_BASE,
                            e.type === "file" && RH_FILE_FIELD
                          )}
                        />
                      )}

                      {e.selectedInput && !e.textarea && (
                        <select
                          value={inputs[e.alias] ?? ""}
                          onChange={(v) => {
                            let field = e.alias;
                            if (e.alias === "status") {
                              const value = v.target.value;
                              const fieldValue = {
                                ...inputs,
                                [e.alias]:
                                  value === "Actif"
                                    ? true
                                    : value === "Inactif"
                                      ? false
                                      : null,
                              };
                              setInputs(fieldValue);
                              localStorage.setItem(
                                "inputMemoryOfAddContractTypePage",
                                JSON.stringify(fieldValue)
                              );
                              return;
                            }
                            const fieldValue = {
                              ...inputs,
                              [field]:
                                e.type === "number"
                                  ? parseInt(v.target.value)
                                  : v.target.value,
                            };
                            setInputs(fieldValue);
                            localStorage.setItem(
                              "inputMemoryOfAddContractTypePage",
                              JSON.stringify(fieldValue)
                            );
                          }}
                          className={cn(
                            RH_SELECT_BASE,
                            e.alias === "adminService" && inputs.role === null
                              ? "hidden"
                              : "block"
                          )}
                        >
                          <option value="">{e.placeholder}</option>
                          {e.dynamicOptions?.status
                            ? dynamicArrayData
                                .find((item: any) => item.alias === e.alias)
                                ?.arrayData?.map((option: any) => (
                                  <option key={option.value} value={option.value}>
                                    {option.title}
                                  </option>
                                ))
                            : staticArrayData
                                .find((item: any) => item.alias === e.alias)
                                ?.arrayData.map((option: any) => (
                                  <option key={option.value} value={option.value}>
                                    {option.title}
                                  </option>
                                ))}
                        </select>
                      )}

                      {!e.selectedInput && e.textarea && (
                        <textarea
                          rows={4}
                          value={inputs[e.alias] ?? ""}
                          onChange={(v) => {
                            let field = e.alias;
                            const fieldValue = {
                              ...inputs,
                              [field]: v.target.value,
                            };
                            setInputs(fieldValue);
                            localStorage.setItem(
                              "inputMemoryOfAddContractTypePage",
                              JSON.stringify(fieldValue)
                            );
                          }}
                          placeholder={e.placeholder}
                          className={RH_FIELD_BASE}
                        />
                      )}
                    </RHField>
                  );
                })
              )}
            </div>
          </RHFormCard>
        ))}
      </div>
    </main>
  );
}
