'use client';

import { faFileContract } from "@fortawesome/free-solid-svg-icons";
import { ClipLoader } from "react-spinners";
import { formElements } from "@/components/FormElements/forms";
import { providers } from "@/index";
import { cn } from "@/lib/utils";
import useAddContract from "./hook";
import {
  RHHero,
  RHAsideStat,
  RHField,
  RHFormCard,
  RHNavLink,
  RH_BTN_PRIMARY,
  RH_FIELD_BASE,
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
  } = useAddContract();

  return (
    <main className={RH_PAGE}>
      <div className={RH_CONTAINER}>
        {formElements.map((element, idx) => (
          <div key={idx} className="space-y-5">
            <RHHero
              label="Espace administration"
              title="Ajouter un contrat"
              description="Renseignez les détails ci-dessous pour créer une nouvelle fiche de contrat."
              icon={faFileContract}
              chips={[
                { label: "Administration" },
                { label: "Nouveau contrat" },
              ]}
              aside={
                <RHAsideStat
                  label="Formulaire"
                  value="Contrat"
                  caption="Fiche à compléter"
                  icon={faFileContract}
                />
              }
            />

            <div className="flex flex-wrap items-center gap-3">
              {element.addOrEditContract.navigationsLinks.map((navItem, index) => {
                if (index === 1 && adminRole !== "Super_Admin_Platform") return null;
                return (
                  <RHNavLink key={index} href={navItem.href} icon={navItem.icon}>
                    {navItem.title}
                  </RHNavLink>
                );
              })}
            </div>
          </div>
        ))}

        {formElements.map((element, idx) => (
          <RHFormCard
            key={idx}
            title={element.addOrEditContract.titleFormContract}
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
              <div className="mb-8 flex justify-center sm:justify-start">
                <div className="relative h-32 w-32 overflow-hidden rounded-full border-2 border-[#359ADE] shadow-md">
                  <img
                    src={`${providers.APIUrl}/images/${inputs.photo}`}
                    alt="Aperçu"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {formElements.map((element) =>
                element.addOrEditContract.inputs.map((e, index) => {
                  const isHidden =
                    e.alias === "adminService" &&
                    ["Super-Admin", "Supervisor-Admin", "client", null].includes(
                      inputs.role
                    );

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
                          value={inputs[e.alias] ?? ""}
                          maxLength={e.type === "tel" ? 9 : undefined}
                          placeholder={e.placeholder}
                          onChange={async (v) => {
                            const field = e.alias;
                            const updated = {
                              ...inputs,
                              [field]: v.target.value,
                            };
                            setInputs(updated);
                            localStorage.setItem(
                              "inputMemoryOfAddContractPage",
                              JSON.stringify(updated)
                            );
                          }}
                          className={RH_FIELD_BASE}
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
                                  ? parseInt(v.target.value, 10)
                                  : v.target.value,
                            };
                            setInputs(fieldValue);
                            localStorage.setItem(
                              "inputMemoryOfAddContractPage",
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
                                ?.arrayData.map((option: any, optIdx: number) => (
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
                              [field]: v.target.value,
                            };
                            setInputs(fieldValue);
                            localStorage.setItem(
                              "inputMemoryOfAddContractPage",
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
