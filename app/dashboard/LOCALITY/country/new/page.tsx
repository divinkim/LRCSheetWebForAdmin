"use client";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faSpinner,
  faGlobe,
  faMapLocation,
} from "@fortawesome/free-solid-svg-icons";
import { formElements } from "@/components/FormElements/forms";
import { cn } from "@/lib/utils";
import { useCountry } from "./hook";
import {
  RH_PAGE,
  RH_CONTAINER,
  RH_FIELD_BASE,
  RH_BTN_PRIMARY,
  RHHero,
  RHField,
  RHNavLink,
  RHFormCard,
} from "@/app/dashboard/RH/_ui";

export default function Country() {
  const { inputs, setInputs, loading, handleSubmit } = useCountry();

  const currentFormElement = formElements[0]?.addCountry;
  const values = inputs as unknown as Record<string, string>;

  return (
    <main className={RH_PAGE}>
      <div
        aria-hidden
        className="pointer-events-none absolute -right-32 -top-40 h-[420px] w-[420px] rounded-full bg-[#359ADE]/[0.06] blur-[110px]"
      />
      <div className={RH_CONTAINER}>
        <RHHero
          label="Administration de la localité"
          title="Ajouter un nouveau pays"
          description="Renseignez le nom et le code du pays pour l'enregistrer dans la plateforme."
          icon={faGlobe}
          chips={[
            { label: "Section LOCALITY", icon: faGlobe, tone: "blue" },
            { label: "Nouveau pays", icon: faMapLocation, tone: "orange" },
          ]}
        />

        <div className="flex flex-wrap items-center gap-3">
          {currentFormElement?.navigationLinks?.map((navItem, index) => (
            <RHNavLink key={index} href={navItem.href} icon={navItem.icon}>
              {navItem.title}
            </RHNavLink>
          ))}
        </div>

        <RHFormCard
          title={currentFormElement?.titleForm ?? "Formulaire d'enregistrement d'un pays"}
          icon={faGlobe}
          footer={
            <button
              type="button"
              onClick={handleSubmit}
              disabled={loading}
              className={cn(RH_BTN_PRIMARY, "min-w-[160px] px-6 py-3")}
            >
              {loading ? (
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
          <div className="grid grid-cols-1 gap-x-6 gap-y-6 md:grid-cols-2 xl:grid-cols-3">
            {currentFormElement?.inputs?.map((e) => (
              <RHField
                key={e.alias}
                label={e.label}
                required={e.requireField}
              >
                <input
                  type={e.type}
                  value={values[e.alias] ?? ""}
                  placeholder={e.placeholder}
                  onChange={(v) => {
                    setInputs({
                      ...inputs,
                      [e.alias]: v.target.value,
                    });
                  }}
                  className={RH_FIELD_BASE}
                />
              </RHField>
            ))}
          </div>
        </RHFormCard>
      </div>
    </main>
  );
}
