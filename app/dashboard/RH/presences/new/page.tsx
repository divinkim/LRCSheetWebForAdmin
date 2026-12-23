"use client";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faFolderOpen,
    faSearch,
    faSpinner,
    faUsers,
} from "@fortawesome/free-solid-svg-icons";
import useAddPresenceModal from "./hook";
import { providers } from "@/index";
import {
  RH_CARD,
  RH_FIELD_BASE,
  RH_BTN_PRIMARY,
  RH_SEARCH_BASE,
  RHPill,
  RHField,
} from "@/app/dashboard/RH/_ui";

export default function AddPresenceModal() {
    const {
        usersArray,
        filterUserByName,
        onCheckBtnEvent,
        handleSubmit,
        isLoading,
        setInputs,
        inputs,
        selectAllProfile,
        deselectAllProfile,
        isLoadingBtn,
    } = useAddPresenceModal();

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-2 backdrop-blur-sm sm:p-4">
            <div className={`${RH_CARD} flex max-h-[95dvh] w-full max-w-2xl min-w-0 flex-col overflow-hidden shadow-2xl`}>
                <div className="flex h-1 w-full shrink-0 overflow-hidden rounded-t-2xl">
                    <div className="h-full w-1/3 bg-[#359ADE]" />
                    <div className="h-full w-1/3 bg-[#FFAB02]" />
                    <div className="h-full w-1/3 bg-[#359ADE]/40" />
                </div>

                <div className="shrink-0 bg-[#10243E] px-4 py-4 sm:px-7 sm:py-5">
                    <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFAB02] text-[#10243E] shadow-lg shadow-[#FFAB02]/20">
                            <FontAwesomeIcon icon={faUsers} className="text-lg" />
                        </div>
                        <div className="min-w-0">
                            <h1 className="break-words text-xl font-bold text-white sm:text-2xl">
                                Ajouter une présence
                            </h1>
                            <p className="mt-1 text-xs text-slate-300/75 sm:text-sm">
                                Enregistrez les horaires de présence des collaborateurs.
                            </p>
                        </div>
                    </div>
                </div>

                <form
                    onSubmit={(e) => e.preventDefault()}
                    className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-7 sm:py-5"
                >
                    <p className="mb-4 flex items-center gap-1.5 text-xs font-medium text-[#d18c00] dark:text-[#FFAB02] sm:text-sm">
                        <span className="font-bold">*</span> Champs obligatoires
                    </p>

                    <RHField label="Rechercher un collaborateur" className="mb-5">
                        <div className="relative">
                            <input
                                type="text"
                                placeholder="Rechercher un collaborateur..."
                                onChange={(e) => filterUserByName(e.target.value)}
                                className={`${RH_SEARCH_BASE} pr-11`}
                            />
                            <FontAwesomeIcon
                                icon={faSearch}
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                            />
                        </div>
                    </RHField>

                    <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        <RHField label="Arrivée">
                            <input
                                type="time"
                                value={inputs.arrivalTime ?? ""}
                                onChange={(e) =>
                                    setInputs({
                                        ...inputs,
                                        arrivalTime: e.target.value,
                                    })
                                }
                                className={RH_FIELD_BASE}
                            />
                        </RHField>

                        <RHField label="Départ">
                            <input
                                type="time"
                                value={inputs.departureTime ?? ""}
                                onChange={(e) =>
                                    setInputs({
                                        ...inputs,
                                        departureTime: e.target.value,
                                    })
                                }
                                className={RH_FIELD_BASE}
                            />
                        </RHField>

                        <RHField label="Date">
                            <input
                                type="date"
                                value={inputs.date ?? ""}
                                onChange={(e) =>
                                    setInputs({
                                        ...inputs,
                                        date: e.target.value,
                                    })
                                }
                                className={RH_FIELD_BASE}
                            />
                        </RHField>
                    </div>

                    <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3">
                        <button
                            type="button"
                            onClick={selectAllProfile}
                            className={`${RH_BTN_PRIMARY} w-full`}
                        >
                            Tout sélectionner
                        </button>

                        <button
                            type="button"
                            onClick={deselectAllProfile}
                            className="inline-flex h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[#FFAB02] px-4 text-xs font-bold text-[#10243E] shadow-md shadow-[#FFAB02]/20 transition-all hover:bg-[#e09902] active:scale-[0.98]"
                        >
                            Tout désélectionner
                        </button>
                    </div>

                    <div className={`${RH_CARD} overflow-hidden p-2 sm:p-3`}>
                        <div className="mb-2 flex items-center justify-between px-1">
                            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                                Collaborateurs
                            </h2>

                            <RHPill tone="blue">
                                {inputs.usersId.length} sélectionné(s)
                            </RHPill>
                        </div>

                        <div className="max-h-[30vh] min-h-[150px] space-y-2 overflow-y-auto overscroll-contain pr-1 sm:max-h-[250px]">
                            {usersArray.length > 0 && !isLoading && (
                                usersArray.map((user) => (
                                    <label
                                        key={user.id}
                                        className="flex min-w-0 cursor-pointer items-center justify-between gap-3 rounded-xl border border-transparent bg-slate-50 p-3 transition-all hover:border-[#359ADE]/40 hover:bg-[#359ADE]/5 dark:bg-white/[0.03] dark:hover:border-[#359ADE]/30 dark:hover:bg-[#359ADE]/10"
                                    >
                                        <div className="flex min-w-0 items-center gap-3">
                                            <img
                                                src={
                                                    user.photo
                                                        ? `${providers.ImageUrl}/${user.photo}`
                                                        : "/images/clientProfile.png"
                                                }
                                                alt={`${user.firstname} ${user.lastname}`}
                                                className="h-10 w-10 shrink-0 rounded-full border-2 border-slate-200 object-cover dark:border-white/10 sm:h-12 sm:w-12"
                                            />

                                            <div className="min-w-0">
                                                <h3 className="break-words text-sm font-semibold text-slate-800 dark:text-white sm:text-base">
                                                    {user.firstname} {user.lastname}
                                                </h3>
                                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                                    Collaborateur
                                                </p>
                                            </div>
                                        </div>

                                        <input
                                            type="checkbox"
                                            checked={inputs.usersId.includes(user.id)}
                                            onChange={() =>
                                                onCheckBtnEvent(
                                                    user.id,
                                                    user.SalaryId,
                                                    user.PlanningId,
                                                    user.EnterpriseId
                                                )
                                            }
                                            className="h-5 w-5 shrink-0 cursor-pointer accent-[#359ADE]"
                                        />
                                    </label>
                                ))
                            )}

                            {usersArray.length === 0 && isLoading && (
                                <div className="flex min-h-[150px] items-center justify-center">
                                    <FontAwesomeIcon
                                        icon={faSpinner}
                                        className="animate-spin text-3xl text-[#FFAB02]"
                                    />
                                </div>
                            )}

                            {usersArray.length === 0 && !isLoading && (
                                <div className="flex min-h-[150px] flex-col items-center justify-center gap-3 text-center">
                                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#359ADE]/10 text-[#359ADE]">
                                        <FontAwesomeIcon icon={faFolderOpen} className="text-xl" />
                                    </div>
                                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                                        Aucune donnée trouvée
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </form>

                <div className="shrink-0 border-t border-slate-200/80 bg-[#f8fafc]/60 px-4 py-3 dark:border-white/[0.07] dark:bg-white/[0.02] sm:px-7 sm:py-4">
                    <button
                        type="button"
                        disabled={isLoadingBtn}
                        onClick={handleSubmit}
                        className={`${RH_BTN_PRIMARY} w-full sm:ml-auto sm:w-auto sm:min-w-[160px]`}
                    >
                        {isLoadingBtn ? (
                            <>
                                <FontAwesomeIcon
                                    icon={faSpinner}
                                    className="animate-spin"
                                />
                                Traitement...
                            </>
                        ) : (
                            "Soumettre"
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}
