"use client";

import { faMoneyBillWave } from "@fortawesome/free-solid-svg-icons";
import { ClipLoader } from "react-spinners";
import { formElements } from "@/components/FormElements/forms";
import { cn } from "@/lib/utils";
import useAddSalary from "./hook";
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

export default function AddSalary() {
  const {
    dynamicArrayData,
    staticArrayData,
    inputs,
    setInputs,
    isLoading,
    handleSubmit,
    adminRole,
  } = useAddSalary();

  return (
    <main className={RH_PAGE}>
      <div className={RH_CONTAINER}>
        {formElements.map((element, idx) => (
          <div key={idx} className="space-y-5">
            <RHHero
              label="Espace comptabilité"
              title="Ajouter un salaire"
              description="Renseignez les informations ci-dessous pour enregistrer une nouvelle rémunération."
              icon={faMoneyBillWave}
              chips={[{ label: "Comptabilité" }, { label: "Nouveau salaire" }]}
              aside={
                <RHAsideStat
                  label="Formulaire"
                  value="Salaire"
                  caption="Fiche à compléter"
                  icon={faMoneyBillWave}
                />
              }
            />

            <div className="flex flex-wrap items-center gap-3">
              {element.addOrUpdateSalary.navigationLinks.map((navItem: any, index: number) => {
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
            title={element.addOrUpdateSalary.addSalaryTitleForm}
            icon={faMoneyBillWave}
            className="overflow-visible"
            footer={
              <button
                type="button"
                onClick={() => handleSubmit()}
                disabled={isLoading}
                className={RH_BTN_PRIMARY}
              >
                {isLoading ? <ClipLoader color="#ffffff" size={18} /> : <span>Exécuter</span>}
              </button>
            }
          >
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {formElements.map((element) =>
                element.addOrUpdateSalary.inputs.map((e: any) => {
                  const isHidden = e.alias === "adminService" && inputs.role === null;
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
                          onChange={(v) => {
                            const field = e.alias;
                            const fieldValue = {
                              ...inputs,
                              [field]: e.type === "number" ? parseInt(v.target.value) || null : v.target.value,
                            };
                            setInputs(fieldValue);
                            localStorage.setItem("inputMemoryOfAddSalaryPage", JSON.stringify(fieldValue));
                          }}
                          type={e.type}
                          placeholder={e.placeholder}
                          className={RH_FIELD_BASE}
                        />
                      )}

                      {e.selectedInput && !e.textarea && (
                        <select
                          value={inputs[e.alias] ?? ""}
                          onChange={(v) => {
                            const field = e.alias;
                            const fieldValue = {
                              ...inputs,
                              [field]: e.type === "number" ? parseInt(v.target.value) || null : v.target.value,
                            };
                            setInputs(fieldValue);
                            localStorage.setItem("inputMemoryOfAddSalaryPage", JSON.stringify(fieldValue));
                          }}
                          className={RH_SELECT_BASE}
                        >
                          <option value="">{e.placeholder}</option>
                          {e.dynamicOptions?.status
                            ? dynamicArrayData
                                .find((item: any) => item.alias === e.alias)
                                ?.arrayData?.map((option: any) => (
                                  <option key={option.value} value={option.value}>{option.title}</option>
                                ))
                            : staticArrayData
                                .find((item: any) => item.alias === e.alias)
                                ?.arrayData?.map((option: any) => (
                                  <option key={option.value} value={option.value}>{option.title}</option>
                                ))}
                        </select>
                      )}

                      {!e.selectedInput && e.textarea && (
                        <textarea
                          rows={4}
                          value={inputs[e.alias] ?? ""}
                          onChange={(v) => {
                            const field = e.alias;
                            const fieldValue = { ...inputs, [field]: v.target.value };
                            setInputs(fieldValue);
                            localStorage.setItem("inputMemoryOfAddSalaryPage", JSON.stringify(fieldValue));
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
