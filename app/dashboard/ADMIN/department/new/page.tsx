"use client";

import { faBuilding, faImage } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { ClipLoader } from "react-spinners";
import { formElements } from "@/components/FormElements/forms";
import { providers } from "@/index";
import { cn } from "@/lib/utils";
import useAddPost from "./hook";
import {
  RHHero,
  RHAsideStat,
  RHField,
  RHFormCard,
  RHNavLink,
  RH_BTN_PRIMARY,
  RH_FIELD_BASE,
  RH_FILE_FIELD,
  RH_SELECT_BASE,
  RH_PAGE,
  RH_CONTAINER,
} from "@/app/dashboard/ADMIN/_ui";

export default function AddDepartment() {
  const {
    dynamicArrayData,
    staticArrayData,
    inputs,
    setInputs,
    isLoading,
    handleSubmit,
    adminRole,
  } = useAddPost();

  return (
    <main className={RH_PAGE}>
      <div className={RH_CONTAINER}>
        {formElements.map((element, idx) => (
          <div key={idx} className="space-y-5">
            <RHHero
              label="Espace administration"
              title="Ajouter un département"
              description="Renseignez les informations ci-dessous pour créer un nouveau département."
              icon={faBuilding}
              chips={[
                { label: "Administration" },
                { label: "Nouveau département" },
              ]}
              aside={
                <RHAsideStat
                  label="Formulaire"
                  value="Département"
                  caption="Fiche à compléter"
                  icon={faBuilding}
                />
              }
            />

            <div className="flex flex-wrap items-center gap-3">
              {element.addOrEditDepartment.navigationLinks.map((link, index) => {
                if (adminRole !== "Super_Admin_Platform") return null;
                return (
                  <RHNavLink key={index} href={link.href} icon={link.icon}>
                    {link.title}
                  </RHNavLink>
                );
              })}
            </div>
          </div>
        ))}

        {formElements.map((element, idx) => (
          <RHFormCard
            key={idx}
            title={element.addOrEditDepartment.addDepartmentTitle}
            icon={faBuilding}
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
                <div>
                  <p className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-slate-200">
                    <FontAwesomeIcon icon={faImage} className="text-[#359ADE]" />
                    Fichier téléversé
                  </p>
                  <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                    L'image a été correctement enregistrée sur le serveur.
                  </p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {formElements.map((element) =>
                element.addOrEditDepartment.inputs.map((e, index) => {
                  const isHidden = e.alias === "adminService" && inputs.role === null;
                  if (isHidden) return null;

                  return (
                    <RHField
                      key={e.alias || index}
                      label={e.label}
                      required={e.requireField}
                      className={cn(e.textarea && "md:col-span-2")}
                    >
                      {!e.selectedInput && !e.textarea && (
                        <input
                          id={e.alias}
                          type={e.type}
                          value={e.type === "file" ? undefined : (inputs[e.alias] ?? "")}
                          maxLength={e.type === "tel" ? 9 : undefined}
                          placeholder={e.placeholder}
                          onChange={async (v) => {
                            const field = e.alias;
                            let valueToSave = v.target.value;

                            if (e.type === "file") {
                              const files = v.target.files?.[0];
                              if (files) {
                                await providers.API.post(
                                  providers.APIUrl,
                                  "sendFiles",
                                  null,
                                  { files }
                                );
                              }
                            }

                            const updatedInputs = {
                              ...inputs,
                              [field]: valueToSave,
                            };

                            setInputs(updatedInputs);
                            window?.localStorage.setItem(
                              "inputMemoryOfAddPostPage",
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
                        <select
                          id={e.alias}
                          value={inputs[e.alias] ?? ""}
                          onChange={(v) => {
                            const field = e.alias;
                            const fieldValue = {
                              ...inputs,
                              [field]:
                                e.type === "number"
                                  ? parseInt(v.target.value) || null
                                  : v.target.value,
                            };
                            setInputs(fieldValue);
                            localStorage.setItem(
                              "inputMemoryOfAddPostPage",
                              JSON.stringify(fieldValue)
                            );
                          }}
                          className={RH_SELECT_BASE}
                        >
                          <option value="">{e.placeholder}</option>
                          {e.dynamicOptions?.status
                            ? dynamicArrayData
                                .find((item: any) => item.alias === e.alias)
                                ?.arrayData?.map((option: any, optIdx: number) => (
                                  <option key={optIdx} value={option.value}>
                                    {option.title}
                                  </option>
                                ))
                            : staticArrayData
                                .find((item: any) => item.alias === e.alias)
                                ?.arrayData?.map((option: any, optIdx: number) => (
                                  <option key={optIdx} value={option.value}>
                                    {option.title}
                                  </option>
                                ))}
                        </select>
                      )}

                      {!e.selectedInput && e.textarea && (
                        <textarea
                          id={e.alias}
                          rows={4}
                          value={inputs[e.alias] ?? ""}
                          placeholder={e.placeholder}
                          onChange={(v) => {
                            const field = e.alias;
                            const fieldValue = {
                              ...inputs,
                              [field]:
                                e.type === "number"
                                  ? parseInt(v.target.value) || null
                                  : v.target.value,
                            };
                            setInputs(fieldValue);
                            localStorage.setItem(
                              "inputMemoryOfAddPostPage",
                              JSON.stringify(fieldValue)
                            );
                          }}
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
