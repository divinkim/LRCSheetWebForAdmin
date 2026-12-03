"use client";

import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSpinner, faUserPlus, faImage, faCircleCheck, faUsers, faBuilding, faSitemap } from "@fortawesome/free-solid-svg-icons";
import { formElements } from "@/components/FormElements/forms";
import { providers } from "@/index";
import { cn } from "@/lib/utils";
import AddUserHookModal from "./hook";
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

export default function AddUser() {
  const { dynamicOptions, staticOptions, inputs, setInputs, isLoading, handleSubmit, adminRole, LOCAL_KEY } =
    AddUserHookModal();

  const navIcons = [faUsers, faBuilding, faSitemap];

  return (
    <main className={RH_PAGE}>
      <div
        aria-hidden
        className="pointer-events-none absolute -right-32 -top-40 h-[420px] w-[420px] rounded-full bg-[#359ADE]/[0.06] blur-[110px]"
      />
      <div className={RH_CONTAINER}>
        {formElements.map((element, idx) => (
          <div key={idx} className="space-y-6">
            <RHHero
              label="Administration des ressources humaines"
              title="Ajouter un nouveau collaborateur"
              description="Renseignez les informations ci-dessous pour créer un nouvel utilisateur."
              icon={faUserPlus}
              chips={[
                { label: "Gestion RH", icon: faUsers, tone: "blue" },
                { label: "Nouveau collaborateur", icon: faUserPlus, tone: "orange" },
              ]}
            />

            <div className="flex flex-wrap items-center gap-3">
              {element.addOrUpdateUser.navigationLinks.map((navItem, index) => {
                if (index === 2 && adminRole !== "Super-Admin") return null;

                return (
                  <RHNavLink key={index} href={navItem.href} icon={navIcons[index] ?? navItem.icon}>
                    {navItem.title}
                  </RHNavLink>
                );
              })}
            </div>

            <RHFormCard
              title={element.addOrUpdateUser.addUserTitleForm}
              icon={faUserPlus}
              footer={
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={isLoading}
                  className={cn(RH_BTN_PRIMARY, "min-w-[160px] px-6 py-3")}
                >
                  {isLoading ? (
                    <>
                      <FontAwesomeIcon icon={faSpinner} className="h-4 w-4 animate-spin text-white" />
                      <span>Chargement...</span>
                    </>
                  ) : (
                    <span>Exécuter</span>
                  )}
                </button>
              }
            >
              {inputs.photo && (
                <div className="mb-8 flex items-center gap-4 rounded-xl border border-[#359ADE]/20 bg-gradient-to-r from-[#359ADE]/[0.08] to-transparent p-4 transition-all dark:border-[#359ADE]/20 dark:from-[#359ADE]/10">
                  <img
                    src={`${providers.ImageUrl}/${inputs.photo}`}
                    alt="Aperçu du profil"
                    className="h-16 w-16 rounded-full border-2 border-[#359ADE] object-cover shadow-md ring-4 ring-[#359ADE]/10"
                  />
                  <div>
                    <p className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-slate-200">
                      <FontAwesomeIcon icon={faImage} className="text-[#359ADE]" />
                      Photo de profil téléchargée
                      <FontAwesomeIcon icon={faCircleCheck} className="text-emerald-500" />
                    </p>
                    <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                      L'image a été correctement enregistrée sur le serveur.
                    </p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-x-6 gap-y-6 md:grid-cols-2 xl:grid-cols-3">
                {element.addOrUpdateUser.inputs.map((e) => {
                  const isUserAdminRole = [
                    "SUPER_ADMIN_PLAT",
                    "SUPER_ADMIN_Enterprise",
                    "Enterprise_Admin",
                  ].includes(String(inputs.role));

                  return (
                    <RHField
                      key={e.alias}
                      label={e.label}
                      required={e.requireField}
                      className={
                        isUserAdminRole && e.alias === "adminService"
                          ? ""
                          : !isUserAdminRole && e.alias === "adminService"
                            ? "hidden"
                            : ""
                      }
                    >
                      {!e.selectedInput ? (
                        <input
                          type={e.type}
                          value={
                            e.type !== "file"
                              ? typeof inputs[e.alias] === "boolean"
                                ? String(inputs[e.alias])
                                : ((inputs[e.alias] ?? "") as string | number)
                              : undefined
                          }
                          maxLength={e.type === "tel" ? 9 : undefined}
                          placeholder={e.placeholder}
                          onChange={async (v) => {
                            if (e.type === "file") {
                              const file = v.target.files?.[0];
                              if (file) {
                                const response = await providers.API.post<UploadFileResponseDto>(
                                  providers.APIUrl,
                                  "media/upload-single",
                                  null,
                                  { file }
                                );
                                const data = {
                                  ...inputs,
                                  [e.alias]: response.filename,
                                };
                                setInputs(data);
                                localStorage.setItem(LOCAL_KEY, JSON.stringify(data));
                              }
                              return;
                            }
                            const value = e.type === "number" ? Number(v.target.value) : v.target.value;
                            const data = {
                              ...inputs,
                              [e.alias]: value,
                            };
                            setInputs(data);
                            localStorage.setItem(LOCAL_KEY, JSON.stringify(data));
                          }}
                          className={cn(RH_FIELD_BASE, e.type === "file" && RH_FILE_FIELD)}
                        />
                      ) : (
                        <SearchableSelect
                          value={(inputs[e.alias] ?? "") as string | number}
                          placeholder={e.placeholder}
                          options={
                            e.dynamicOptions?.status
                              ? dynamicOptions.find((item) => item.alias === e.alias)?.arrayData ?? []
                              : (staticOptions.find((item) => item.alias === e.alias)?.arrayData ?? []).filter(
                                  (option) => e.alias !== "role" || option?.status
                                )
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
                      )}
                    </RHField>
                  );
                })}
              </div>
            </RHFormCard>
          </div>
        ))}
      </div>
    </main>
  );
}
