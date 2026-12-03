"use client";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSpinner, faCalendarPlus, faArrowLeft } from "@fortawesome/free-solid-svg-icons";
import { formElements } from "@/components/FormElements/forms";
import AddUserHookModal from "./hook";
import {
  RHHero,
  RHFormCard,
  RHField,
  RHNavLink,
  RH_PAGE,
  RH_CONTAINER,
  RH_FIELD_BASE,
  RH_BTN_PRIMARY,
  RH_BTN_SECONDARY,
} from "@/app/dashboard/RH/_ui";

export default function AddPlanning() {
  const {
    dynamicArrayData,
    inputs,
    setInputs,
    isLoading,
    handleSubmit,
  } = AddUserHookModal();

  const currentFormConfig = formElements[0]?.addPlanning;
  const formTitle = currentFormConfig?.titleForm || "Formulaire de planning";
  const inputList = currentFormConfig?.inputs || [];

  const handleInputChange = (alias: string, value: any) => {
    const updatedInputs = { ...inputs, [alias]: value };
    setInputs(updatedInputs);
    try {
      localStorage.setItem("inputMemoryOfAddPlanningPage", JSON.stringify(updatedInputs));
    } catch (e) {
      console.error("Erreur d'écriture dans localStorage", e);
    }
  };

  return (
    <main className={RH_PAGE}>
      <div className={RH_CONTAINER}>

        <RHHero
          label="Gestion RH"
          title="Ajouter un nouveau planning"
          description="Remplissez les informations ci-dessous pour planifier les sessions."
          icon={faCalendarPlus}
          chips={[{ label: "Planning", icon: faCalendarPlus }]}
        />

        <div className="flex flex-wrap gap-3">
          <RHNavLink href="/dashboard/rh/planning" icon={faArrowLeft}>
            Retour à la liste
          </RHNavLink>
        </div>

        <RHFormCard
          title={formTitle}
          icon={faCalendarPlus}
          footer={
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => setInputs(
                  {
                    startTime: null,
                    breakingStartTime: null,
                    resumeEndTime: null,
                    endTime: null,
                    description: null,
                    EnterpriseId: null,
                  }
                )}
                className={RH_BTN_SECONDARY}
              >
                Réinitialiser
              </button>

              <button
                type="submit"
                form="add-planning-form"
                disabled={isLoading}
                className={`${RH_BTN_PRIMARY} min-w-[140px]`}
              >
                {isLoading ? (
                  <>
                    <FontAwesomeIcon icon={faSpinner} className="h-4 w-4 animate-spin text-white" />
                    <span>Enregistrement...</span>
                  </>
                ) : (
                  <span>Enregistrer</span>
                )}
              </button>
            </div>
          }
        >
          <form
            id="add-planning-form"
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
                    spanFull={!!e.textarea}
                  >
                    {!e.selectedInput && !e.textarea && (
                      <input
                        type={e.type || "text"}
                        value={value}
                        maxLength={e.type === "tel" ? 9 : undefined}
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
                      <select
                        value={value}
                        onChange={(v) => {
                          const val = e.type === "number" ? parseInt(v.target.value) : v.target.value;
                          handleInputChange(e.alias, val);
                        }}
                        className={`${RH_FIELD_BASE} cursor-pointer`}
                      >
                        <option value="" disabled className="text-slate-400 dark:bg-slate-900">
                          {e.placeholder}
                        </option>
                        {e.dynamicOptions?.status &&
                          dynamicArrayData
                            ?.find((item: any) => item.alias === e.alias)
                            ?.arrayData?.map((option: any, oIdx: number) => (
                              <option key={oIdx} value={option.value} className="text-slate-800 dark:bg-slate-900 dark:text-slate-200">
                                {option.title}
                              </option>
                            ))}
                      </select>
                    )}
                  </RHField>
                );
              })}
            </div>
          </form>
        </RHFormCard>
      </div>
    </main>
  );
}
