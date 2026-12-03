"use client";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faIdBadge,
  faLayerGroup,
  faSearch,
  faChevronDown,
} from "@fortawesome/free-solid-svg-icons";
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
  RH_PAGE,
  RH_CONTAINER,
  RH_BTN_PRIMARY,
  RH_FIELD_BASE,
  RH_FILE_FIELD,
  RH_SELECT_BASE,
} from "@/app/dashboard/ADMIN/_ui";

export default function AddPost() {
  const {
    dynamicArrayData,
    staticArrayData,
    inputs,
    setInputs,
    isLoading,
    handleSubmit,
    adminRole
  } = useAddPost();

  return (
    <main className={RH_PAGE}>
      <div className={RH_CONTAINER}>
        {formElements.map((element, idx) => (
          <div key={idx} className="space-y-5">
            <RHHero
              label="Administration"
              title="Ajouter un nouveau poste"
              description="Renseignez les détails ci-dessous pour créer une nouvelle fiche de poste."
              icon={faIdBadge}
              chips={[
                { label: "Administration", icon: faIdBadge, tone: "blue" },
                { label: "Nouveau poste", icon: faLayerGroup, tone: "orange" },
              ]}
              aside={
                <RHAsideStat
                  label="Formulaire"
                  value="Poste"
                  caption="Fiche à compléter"
                  icon={faIdBadge}
                />
              }
            />

            <div className="flex flex-wrap items-center gap-3">
              {element.addOrEditPost.navigationLinks.map((navItem, index) => {
                // Masquer selon le rôle si nécessaire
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
            title={element.addOrEditPost.addPostTitlePage}
            icon={faIdBadge}
            className="overflow-visible"
            footer={
              <button
                type="button"
                onClick={handleSubmit}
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
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {formElements.map((element) =>
                element.addOrEditPost.inputs.map((e) => {
                  // Règle de masquage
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
                          type={e.type}
                          value={e.type === "file" ? undefined : (inputs[e.alias] ?? "")}
                          maxLength={e.type === "tel" ? 9 : undefined}
                          placeholder={e.placeholder}
                          onChange={async (v) => {
                            let field = e.alias;
                            // if (e.type === "file") {
                            //   const files = v.target.files?.[0];
                            //   if (!files) return;
                            //   const response = await providers.API.post(providers.APIUrl, "sendFiles", null, { files });
                            //   if (response.status) {
                            //     const updatedInputs = { ...inputs, [field]: response.filename };
                            //     setInputs(updatedInputs);
                            //     localStorage.setItem("inputMemoryOfAddPostPage", JSON.stringify(updatedInputs));
                            //     return;
                            //   }
                            // }
                            const updatedInputs = { ...inputs, [field]: v.target.value };
                            setInputs(updatedInputs);
                            localStorage.setItem("inputMemoryOfAddPostPage", JSON.stringify(updatedInputs));
                          }}
                          className={cn(
                            RH_FIELD_BASE,
                            e.type === "file" && RH_FILE_FIELD
                          )}
                        />
                      )}

                      {e.selectedInput && !e.textarea && (
                        <div className="relative">
                          <FontAwesomeIcon
                            icon={faSearch}
                            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400"
                          />
                          <select
                            value={inputs[e.alias] ?? ""}
                            onChange={(v) => {
                              let field = e.alias;
                              const fieldValue = {
                                ...inputs,
                                [field]: e.type === "number" ? parseInt(v.target.value) : v.target.value
                              };
                              setInputs(fieldValue);
                              localStorage.setItem("inputMemoryOfAddPostPage", JSON.stringify(fieldValue));
                            }}
                            className={cn(RH_SELECT_BASE, "cursor-pointer")}
                          >
                            <option value="" className="text-slate-400 dark:bg-slate-900">
                              {e.placeholder}
                            </option>
                            {e.dynamicOptions?.status
                              ? dynamicArrayData
                                  .find((item: any) => item.alias === e.alias)
                                  ?.arrayData?.map((option: any) => (
                                    <option key={option.value} value={option.value} className="text-slate-800 dark:bg-slate-900 dark:text-slate-200">
                                      {option.title}
                                    </option>
                                  ))
                              : staticArrayData
                                  .find((item: any) => item.alias === e.alias)
                                  ?.arrayData?.map((option: any) => (
                                    <option key={option.value} value={option.value} className="text-slate-800 dark:bg-slate-900 dark:text-slate-200">
                                      {option.title}
                                    </option>
                                  ))}
                          </select>
                          <FontAwesomeIcon
                            icon={faChevronDown}
                            className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-slate-400"
                          />
                        </div>
                      )}

                      {!e.selectedInput && e.textarea && (
                        <textarea
                          rows={4}
                          value={inputs[e.alias] ?? ""}
                          placeholder={e.placeholder}
                          onChange={(v) => {
                            let field = e.alias;
                            const fieldValue = {
                              ...inputs,
                              [field]: e.type === "number" ? parseInt(v.target.value) : v.target.value
                            };
                            setInputs(fieldValue);
                            localStorage.setItem("inputMemoryOfAddPostPage", JSON.stringify(fieldValue));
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
