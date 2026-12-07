"use client";

import { faFileContract } from "@fortawesome/free-solid-svg-icons";
import { ClipLoader } from "react-spinners";
import { formElements } from "@/components/FormElements/forms";
import { providers } from "@/index";
import { cn } from "@/lib/utils";
import useEditContract from "./hook";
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

export default function EditContract() {
  const {
    dynamicArrayData,
    staticArrayData,
    inputs,
    setInputs,
    isLoading,
    handleSubmit,
    adminRole,
  } = useEditContract();

  return (
    <main className={RH_PAGE}>
      <div className={RH_CONTAINER}>
        {formElements.map((element, idx) => (
          <div key={idx} className="space-y-5">
            <RHHero
              label="Espace administration"
              title="Modifier un contrat"
              description="Mettez à jour les détails du contrat sélectionné."
              icon={faFileContract}
              chips={[{ label: "Administration" }, { label: "Modification" }]}
              aside={
                <RHAsideStat
                  label="Formulaire"
                  value="Contrat"
                  caption="Fiche à modifier"
                  icon={faFileContract}
                />
              }
            />

            <div className="flex flex-wrap items-center gap-3">
              {element.addOrEditContract?.navigationsLinks?.map((navItem: any, index: number) => {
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
            title="Modifier un contrat"
            icon={faFileContract}
            className="overflow-visible"
            footer={
              <button
                type="button"
                onClick={() => handleSubmit()}
                disabled={isLoading}
                className={RH_BTN_PRIMARY}
              >
                {isLoading ? <ClipLoader color="#ffffff" size={18} /> : <span>Enregistrer</span>}
              </button>
            }
          >
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {formElements.map((element) =>
                element.addOrEditContract?.inputs?.map((e: any, index: number) => {
                  // const isHidden =
                  //   e.alias === "adminService" &&
                  //   ["Super-Admin", "Supervisor-Admin", "client", null].includes(inputs.role);

                  // if (isHidden) return null;

                  return (
                    <RHField
                      key={e.alias || index}
                      label={e.label}
                      required={e.requireField}
                      className={cn(e.textarea && "md:col-span-2")}
                    >
                      {!e.selectedInput && !e.textarea && (
                        <input
                          value={inputs[e.alias] ?? ""}
                          onChange={(v) => {
                            const field = e.alias;
                            const fieldValue = { ...inputs, [field]: v.target.value };
                            setInputs(fieldValue);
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
                            let val: any = v.target.value;
                            if (e.type === "number") val = parseInt(val) || null;
                            if (e.alias === "status") val = v.target.value;
                            const fieldValue = { ...inputs, [field]: val };
                            setInputs(fieldValue);
                          }}
                          className={RH_SELECT_BASE}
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
                                ?.arrayData?.map((option: any) => (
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
                            const field = e.alias;
                            const fieldValue = { ...inputs, [field]: v.target.value };
                            setInputs(fieldValue);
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
