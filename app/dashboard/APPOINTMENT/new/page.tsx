"use client";

import { faArrowLeft, faUserClock } from "@fortawesome/free-solid-svg-icons";
import { formElements } from "@/components/FormElements/forms";
import { useAppointment } from "./hook";
import { useEffect, useState } from "react";
import { ClipLoader } from "react-spinners";
import SearchableSelect from "@/components/SearchAbaleSelect";
import {
  RHHero,
  RHAsideStat,
  RHField,
  RHFormCard,
  RHNavLink,
  RH_BTN_PRIMARY,
  RH_BTN_SECONDARY,
  RH_FIELD_BASE,
  RH_PAGE,
  RH_CONTAINER,
} from "@/app/dashboard/APPOINTMENT/_ui";

export default function AddAppointment() {
  const {
    dynamicArrayData,
    inputs,
    setInputs,
    isLoading,
    handleSubmit,
    requireFields,
  } = useAppointment();

  const [formTitle, setFormTitle] = useState("");
  const [inputList, setInputList] = useState<any>([]);

  useEffect(() => {
    (() => {
      const currentFormConfig = formElements[0]?.addAppointment;
      const formTitle = currentFormConfig?.titleForm || "Enregistrer un rendez-vous";
      const inputList = currentFormConfig?.inputs || [];
      setFormTitle(formTitle);
      setInputList(inputList);
    })();
  }, []);

  const handleInputChange = (alias: string, value: any) => {
    const updatedInputs = { ...inputs, [alias]: value };
    setInputs(updatedInputs);
    try {
      localStorage.setItem(
        "inputMemoryOfAddAppointmentPage",
        JSON.stringify(updatedInputs)
      );
    } catch (e) {
      console.error("Erreur d'écriture dans localStorage", e);
    }
  };

  return (
    <main className={RH_PAGE}>
      <div className={RH_CONTAINER}>
        <RHHero
          label="Gestion des rendez-vous"
          title="Nouveau rendez-vous"
          description="Remplissez les informations ci-dessous pour planifier une visite à l'accueil."
          icon={faUserClock}
          chips={[
            { label: "Rendez-vous" },
            { label: "Nouvelle demande" },
          ]}
          aside={
            <RHAsideStat
              label="Formulaire"
              value="RDV"
              caption="Demande à compléter"
              icon={faUserClock}
            />
          }
        />

        <div className="flex flex-wrap items-center gap-3">
          <RHNavLink href="/dashboard/APPOINTMENT/list" icon={faArrowLeft}>
            Retour à la liste des rendez-vous
          </RHNavLink>
        </div>

        <RHFormCard title={formTitle} icon={faUserClock}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSubmit();
            }}
            className="space-y-6"
          >
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {inputList.map((e: any, index: number) => {
                const value = inputs[e.alias] ?? "";

                return (
                  <RHField
                    key={index}
                    label={e.label}
                    required={e.requireField}
                    className={e.textarea ? "md:col-span-2" : ""}
                  >
                    {!e.selectedInput && !e.textarea && (
                      <input
                        type={e.type || "text"}
                        value={value}
                        maxLength={e.type === "tel" ? 10 : undefined}
                        placeholder={e.placeholder}
                        onChange={(v) => handleInputChange(e.alias, v.target.value)}
                        className={RH_FIELD_BASE}
                      />
                    )}

                    {e.textarea && !e.selectedInput && (
                      <textarea
                        rows={3}
                        value={value}
                        placeholder={e.placeholder}
                        onChange={(v) => handleInputChange(e.alias, v.target.value)}
                        className={`${RH_FIELD_BASE} resize-none`}
                      />
                    )}

                    {e.selectedInput && (
                      <SearchableSelect
                        value={value}
                        placeholder={e.placeholder}
                        options={
                          e.dynamicOptions?.status
                            ? dynamicArrayData?.find(
                                (item: any) => item.alias === e.alias
                              )?.arrayData ?? []
                            : []
                        }
                        onChange={(val) =>
                          handleInputChange(
                            e.alias,
                            e.type === "number" ? Number(val) : val
                          )
                        }
                      />
                    )}

                    <p
                      className={
                        requireFields[e.alias]
                          ? "text-xs font-medium text-rose-500"
                          : "hidden"
                      }
                    >
                      {requireFields[e.alias]}
                    </p>
                  </RHField>
                );
              })}
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 pt-6 dark:border-white/[0.07]">
              <button
                onClick={() => {
                  setInputs({
                    fullName: "",
                    email: null,
                    phone: "",
                    UserId: null,
                    date: "",
                    time: null,
                    status: "",
                    reason: "",
                  });
                }}
                type="button"
                className={RH_BTN_SECONDARY}
              >
                Réinitialiser
              </button>

              <button
                onClick={handleSubmit}
                type="button"
                disabled={isLoading}
                className={RH_BTN_PRIMARY}
              >
                {isLoading ? (
                  <>
                    <ClipLoader color="#ffffff" size={18} />
                    <span>Enregistrement...</span>
                  </>
                ) : (
                  <span>Enregistrer le RDV</span>
                )}
              </button>
            </div>
          </form>
        </RHFormCard>
      </div>
    </main>
  );
}
