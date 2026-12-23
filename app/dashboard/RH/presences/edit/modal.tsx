"use client";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faSearch,
    faSpinner,
    faUsers,
    faFolderOpen,
    faClock,
    faCalendarAlt,
    faTimes,
} from "@fortawesome/free-solid-svg-icons";

import { PresencesListHookModal } from "../hook";
import { providers } from "@/index";
import { useState } from "react";
import { useToast } from "@/components/toast";
import { AttendancesListDto } from "@/types/global";
import {
  RH_CARD,
  RH_FIELD_BASE,
  RH_BTN_PRIMARY,
  RH_SEARCH_BASE,
  RHPill,
  RHField,
  RHSectionTitle,
} from "@/app/dashboard/RH/_ui";

type UpdatePresence = {
    usersId: number[];
    arrivalTime: string | null;
    departureTime: string | null;
    resumeTime: string | null;
    breakStartTime: string | null;
    enterprisesId: number[];
    salariesId: number[];
    planningsId: number[];
    dates: string[];
};

type UpdatePresenceModalProps = {
    onClose: () => void;
};

const INITIAL_INPUTS: UpdatePresence = {
    usersId: [],
    arrivalTime: null,
    breakStartTime: null,
    resumeTime: null,
    departureTime: null,
    salariesId: [],
    enterprisesId: [],
    planningsId: [],
    dates: [],
};

export function UpdatePresenceModal({
    onClose,
}: UpdatePresenceModalProps) {
    const {
        onSelectAllUser,
        users,
        usersCloned,
        setUsersCloned,
        setPresencesListCloned,
        setPresencesList,
        isLoading,
    } = PresencesListHookModal();

    const [loadingBtn, setIsLoadingBtn] = useState(false);
    const [inputs, setInputs] = useState<UpdatePresence>(INITIAL_INPUTS);
    const [selectedDate, setSelectedDate] = useState("");
    const [search, setSearch] = useState("");

    const toast = useToast();

    const updateInput = (
        field: "arrivalTime" | "breakStartTime" | "resumeTime" | "departureTime",
        value: string | null
    ) => {
        setInputs((prev) => ({
            ...prev,
            [field]: value,
        }));
    };

    function onSelect(
        UserId: number,
        SalaryId: number,
        PlanningId: number,
        EnterpriseId: number
    ) {
        setInputs((prev) => {
            const index = prev.usersId.indexOf(UserId);

            if (index !== -1) {
                return {
                    ...prev,
                    usersId: prev.usersId.filter((_, i) => i !== index),
                    salariesId: prev.salariesId.filter((_, i) => i !== index),
                    planningsId: prev.planningsId.filter((_, i) => i !== index),
                    enterprisesId: prev.enterprisesId.filter((_, i) => i !== index),
                };
            }

            return {
                ...prev,
                usersId: [...prev.usersId, UserId],
                salariesId: [...prev.salariesId, SalaryId],
                planningsId: [...prev.planningsId, PlanningId],
                enterprisesId: [...prev.enterprisesId, EnterpriseId],
            };
        });
    }

    function selectAllUser() {
        const selectedUsers = onSelectAllUser();

        setInputs((prev) => ({
            ...prev,
            usersId: selectedUsers.getUsersId,
            salariesId: selectedUsers.getSalariesId,
            planningsId: selectedUsers.getPlanningId,
            enterprisesId: selectedUsers.getEnterprisesId,
        }));
    }

    function deselectAllUser() {
        setInputs((prev) => ({
            ...prev,
            usersId: [],
            salariesId: [],
            planningsId: [],
            enterprisesId: [],
        }));
    }

    function onSearch(value: string) {
        setSearch(value);

        const searchValue = value.trim().toLowerCase();

        const filteredUsers = users.filter((item) =>
            `${item?.firstname ?? ""} ${item?.lastname ?? ""}`
                .toLowerCase()
                .includes(searchValue)
        );

        setUsersCloned(filteredUsers);
    }

    function addDate() {
        if (!selectedDate || inputs.dates.includes(selectedDate)) return;

        setInputs((prev) => ({
            ...prev,
            dates: [...prev.dates, selectedDate].sort(),
        }));

        setSelectedDate("");
    }

    function removeDate(date: string) {
        setInputs((prev) => ({
            ...prev,
            dates: prev.dates.filter((item) => item !== date),
        }));
    }

    const handleSubmit = async () => {
        if (inputs.dates.length === 0) {
            return toast.error(
                "Champs invalides",
                "Veuillez sélectionner au moins une date."
            );
        }

        if (inputs.usersId.length === 0) {
            return toast.error(
                "Aucun collaborateur",
                "Veuillez sélectionner au moins un collaborateur."
            );
        }

        try {
            setIsLoadingBtn(true);

            const res = await providers.API.post<AttendancesListDto>(
                providers.APIUrl,
                "attendances/from-admin",
                null,
                inputs
            );

            toast.success(
                "Bravo",
                "Horaires enregistrés avec succès"
            );

            const parsedRes = res.data.filter(
                (item) => item.mounth === new Date().getMonth()
            );

            localStorage.setItem(
                "presencesData",
                JSON.stringify(parsedRes)
            );

            setPresencesListCloned(parsedRes);
            setPresencesList(parsedRes);

            setInputs({ ...INITIAL_INPUTS });
            setSelectedDate("");
            setSearch("");
            setUsersCloned(users);

            onClose();
        } catch (error) {
            console.error(error);

            toast.error(
                "Erreur",
                error instanceof Error
                    ? error.message
                    : "Une erreur inconnue est survenue."
            );
        } finally {
            setIsLoadingBtn(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-slate-950/50 p-2 backdrop-blur-sm sm:p-4">
            <div className={`${RH_CARD} flex max-h-[96dvh] w-full max-w-4xl min-w-0 flex-col overflow-hidden shadow-2xl`}>
                <div className="flex h-1 w-full shrink-0 overflow-hidden rounded-t-2xl">
                    <div className="h-full w-1/3 bg-[#359ADE]" />
                    <div className="h-full w-1/3 bg-[#FFAB02]" />
                    <div className="h-full w-1/3 bg-[#359ADE]/40" />
                </div>

                <div className="shrink-0 bg-[#10243E] px-4 py-4 sm:px-7 sm:py-5">
                    <div className="flex min-w-0 items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFAB02] text-[#10243E] shadow-lg shadow-[#FFAB02]/20 sm:h-12 sm:w-12">
                                <FontAwesomeIcon icon={faClock} className="text-lg" />
                            </div>
                            <div className="min-w-0">
                                <h2 className="break-words text-base font-bold text-white sm:text-xl">
                                    Ajouter ou modifier une présence
                                </h2>
                                <p className="mt-1 text-xs text-slate-300/75 sm:text-sm">
                                    Configurez les horaires et sélectionnez les collaborateurs concernés.
                                </p>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Fermer la fenêtre"
                            title="Fermer"
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/10 text-white transition hover:bg-white/20 sm:h-10 sm:w-10"
                        >
                            <FontAwesomeIcon icon={faTimes} />
                        </button>
                    </div>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-7">
                    <div className="mb-5 flex items-center gap-2 rounded-xl border border-[#FFAB02]/25 bg-[#FFAB02]/10 px-3 py-3">
                        <span className="text-sm font-bold text-[#d18c00] dark:text-[#FFAB02]">*</span>
                        <p className="text-xs text-[#d18c00] dark:text-[#FFAB02]">
                            Les dates et les collaborateurs sont obligatoires.
                        </p>
                    </div>

                    <section className="mb-7">
                        <RHSectionTitle
                          eyebrow="Calendrier"
                          title="Dates de présence"
                          subtitle="Ajoutez une ou plusieurs dates."
                          aside={
                            <RHPill tone="blue">
                              {inputs.dates.length} date(s)
                            </RHPill>
                          }
                        />

                        <div className={`${RH_CARD} p-3 sm:p-4`}>
                            <div className="flex min-w-0 flex-col gap-2 sm:flex-row">
                                <input
                                    type="date"
                                    value={selectedDate}
                                    onChange={(e) => setSelectedDate(e.target.value)}
                                    className={RH_FIELD_BASE}
                                />

                                <button
                                    type="button"
                                    onClick={addDate}
                                    disabled={
                                        !selectedDate ||
                                        inputs.dates.includes(selectedDate)
                                    }
                                    className={`${RH_BTN_PRIMARY} w-full sm:w-auto`}
                                >
                                    <FontAwesomeIcon icon={faCalendarAlt} />
                                    Ajouter la date
                                </button>
                            </div>

                            {inputs.dates.length > 0 ? (
                                <div className="mt-4">
                                    <div className="mb-3 flex items-center justify-between gap-2">
                                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                                            Dates sélectionnées
                                        </p>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                setInputs((prev) => ({
                                                    ...prev,
                                                    dates: [],
                                                }))
                                            }
                                            className="text-xs font-semibold text-rose-500 transition hover:text-rose-700"
                                        >
                                            Tout effacer
                                        </button>
                                    </div>

                                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                        {inputs.dates.map((date) => (
                                            <div
                                                key={date}
                                                className="flex min-w-0 items-center justify-between gap-2 rounded-xl border border-[#359ADE]/20 bg-[#359ADE]/5 px-3 py-2.5 dark:border-[#359ADE]/20 dark:bg-[#359ADE]/10"
                                            >
                                                <div className="flex min-w-0 items-center gap-2">
                                                    <FontAwesomeIcon
                                                        icon={faCalendarAlt}
                                                        className="shrink-0 text-sm text-[#359ADE] dark:text-[#8ccfff]"
                                                    />
                                                    <span className="truncate text-xs font-semibold text-slate-700 dark:text-slate-200">
                                                        {new Date(`${date}T00:00:00`).toLocaleDateString(
                                                            "fr-FR",
                                                            {
                                                                weekday: "short",
                                                                day: "2-digit",
                                                                month: "long",
                                                                year: "numeric",
                                                            }
                                                        )}
                                                    </span>
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() => removeDate(date)}
                                                    aria-label={`Retirer la date ${date}`}
                                                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-600"
                                                >
                                                    <span className="text-xl leading-none">
                                                        ×
                                                    </span>
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ) : (
                                <div className="mt-3 rounded-xl border border-dashed border-slate-300 px-3 py-5 text-center dark:border-white/10">
                                    <FontAwesomeIcon
                                        icon={faCalendarAlt}
                                        className="mb-2 text-xl text-slate-400"
                                    />
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        Aucune date sélectionnée.
                                    </p>
                                </div>
                            )}
                        </div>
                    </section>

                    <section className="mb-7">
                        <RHSectionTitle
                          eyebrow="Horaires"
                          title="Horaires de présence"
                          subtitle="Définissez les heures applicables aux dates choisies."
                          tone="orange"
                        />

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                            {[
                                {
                                    label: "Arrivée",
                                    field: "arrivalTime" as const,
                                },
                                {
                                    label: "Début de pause",
                                    field: "breakStartTime" as const,
                                },
                                {
                                    label: "Reprise",
                                    field: "resumeTime" as const,
                                },
                                {
                                    label: "Départ",
                                    field: "departureTime" as const,
                                },
                            ].map((item) => (
                                <RHField key={item.field} label={item.label}>
                                    <input
                                        type="time"
                                        value={inputs[item.field] ?? ""}
                                        onChange={(e) =>
                                            updateInput(
                                                item.field,
                                                e.target.value || null
                                            )
                                        }
                                        className={RH_FIELD_BASE}
                                    />
                                </RHField>
                            ))}
                        </div>
                    </section>

                    <section className="mb-2">
                        <RHSectionTitle
                          eyebrow="Équipe"
                          title="Collaborateurs"
                          subtitle="Choisissez les personnes concernées."
                          aside={
                            <RHPill tone="blue">
                              {inputs.usersId.length} sélectionné(s)
                            </RHPill>
                          }
                        />

                        <div className="relative mb-3">
                            <input
                                type="text"
                                value={search}
                                placeholder="Rechercher un collaborateur..."
                                onChange={(e) => onSearch(e.target.value)}
                                className={`${RH_SEARCH_BASE} pr-11`}
                            />
                            <FontAwesomeIcon
                                icon={faSearch}
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                            />
                        </div>

                        <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <button
                                type="button"
                                onClick={selectAllUser}
                                disabled={isLoading || usersCloned.length === 0}
                                className={`${RH_BTN_PRIMARY} w-full`}
                            >
                                <FontAwesomeIcon icon={faUsers} />
                                Tout sélectionner
                            </button>

                            <button
                                type="button"
                                onClick={deselectAllUser}
                                disabled={inputs.usersId.length === 0}
                                className="inline-flex h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[#FFAB02] px-4 text-xs font-bold text-[#10243E] shadow-md shadow-[#FFAB02]/20 transition-all hover:bg-[#e09902] disabled:cursor-not-allowed disabled:opacity-40 active:scale-[0.98]"
                            >
                                <FontAwesomeIcon icon={faFolderOpen} />
                                Tout désélectionner
                            </button>
                        </div>

                        <div className={`${RH_CARD} overflow-hidden p-2 sm:p-3`}>
                            <div className="max-h-[350px] min-h-[160px] space-y-2 overflow-y-auto overscroll-contain pr-1">
                                {usersCloned.length > 0 && !isLoading && (
                                    usersCloned.map((user) => {
                                        const selected = inputs.usersId.includes(user.id);

                                        return (
                                            <label
                                                key={user.id}
                                                className={`flex min-w-0 cursor-pointer items-center justify-between gap-3 rounded-xl border p-3 transition-all ${
                                                    selected
                                                        ? "border-[#359ADE]/40 bg-[#359ADE]/10 dark:border-[#359ADE]/30"
                                                        : "border-transparent bg-slate-50 hover:border-[#359ADE]/30 hover:bg-[#359ADE]/5 dark:bg-white/[0.03] dark:hover:bg-[#359ADE]/10"
                                                }`}
                                            >
                                                <div className="flex min-w-0 items-center gap-3">
                                                    <img
                                                        src={
                                                            user.photo
                                                                ? `${providers.ImageUrl}/${user.photo}`
                                                                : "/images/clientProfile.png"
                                                        }
                                                        alt={`${user.firstname} ${user.lastname}`}
                                                        className="h-10 w-10 shrink-0 rounded-full border border-slate-200 object-cover dark:border-white/10 sm:h-11 sm:w-11"
                                                    />
                                                    <div className="min-w-0">
                                                        <h4 className="break-words text-sm font-semibold text-slate-800 dark:text-white">
                                                            {user.firstname} {user.lastname}
                                                        </h4>
                                                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                                            Collaborateur
                                                        </p>
                                                    </div>
                                                </div>

                                                <input
                                                    type="checkbox"
                                                    checked={selected}
                                                    onChange={() =>
                                                        onSelect(
                                                            user.id,
                                                            user.SalaryId,
                                                            user.PlanningId,
                                                            user.EnterpriseId
                                                        )
                                                    }
                                                    className="h-5 w-5 shrink-0 cursor-pointer accent-[#359ADE]"
                                                />
                                            </label>
                                        );
                                    })
                                )}

                                {usersCloned.length === 0 && isLoading && (
                                    <div className="flex min-h-[160px] flex-col items-center justify-center gap-3">
                                        <FontAwesomeIcon
                                            icon={faSpinner}
                                            className="animate-spin text-2xl text-[#359ADE]"
                                        />
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            Chargement des collaborateurs...
                                        </p>
                                    </div>
                                )}

                                {usersCloned.length === 0 && !isLoading && (
                                    <div className="flex min-h-[160px] flex-col items-center justify-center gap-3 text-center">
                                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#359ADE]/10 text-[#359ADE]">
                                            <FontAwesomeIcon icon={faFolderOpen} className="text-xl" />
                                        </div>
                                        <div>
                                            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                                                Aucun collaborateur trouvé
                                            </p>
                                            <p className="mt-1 text-xs text-slate-400">
                                                Essayez une autre recherche.
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </section>
                </div>

                <div className="shrink-0 border-t border-slate-200/80 bg-[#f8fafc]/60 px-4 py-3 dark:border-white/[0.07] dark:bg-white/[0.02] sm:px-7 sm:py-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="text-center sm:text-left">
                            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                                {inputs.usersId.length} collaborateur(s) sélectionné(s)
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                                {inputs.dates.length} date(s) programmée(s)
                            </p>
                        </div>

                        <button
                            type="button"
                            disabled={loadingBtn}
                            onClick={handleSubmit}
                            className={`${RH_BTN_PRIMARY} w-full sm:w-auto sm:min-w-[210px]`}
                        >
                            {loadingBtn ? (
                                <>
                                    <FontAwesomeIcon
                                        icon={faSpinner}
                                        className="animate-spin"
                                    />
                                    Traitement...
                                </>
                            ) : (
                                "Soumettre les modifications"
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
