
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

    const inputClass =
        "w-full min-w-0 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white";

    const updateInput = (
        field: "arrivalTime" | "breakStartTime" | "resumeTime" | "departureTime",
        value: string | null
    ) => {
        setInputs((prev) => ({
            ...prev,
            [field]: value,
        }));
    };

    // Sélection / désélection d'un collaborateur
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

    // Sélectionner tous les collaborateurs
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

    // Désélectionner tous les collaborateurs
    function deselectAllUser() {
        setInputs((prev) => ({
            ...prev,
            usersId: [],
            salariesId: [],
            planningsId: [],
            enterprisesId: [],
        }));
    }

    // Recherche des collaborateurs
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

    // Ajouter une date
    function addDate() {
        if (!selectedDate || inputs.dates.includes(selectedDate)) return;

        setInputs((prev) => ({
            ...prev,
            dates: [...prev.dates, selectedDate].sort(),
        }));

        setSelectedDate("");
    }

    // Supprimer une date
    function removeDate(date: string) {
        setInputs((prev) => ({
            ...prev,
            dates: prev.dates.filter((item) => item !== date),
        }));
    }

    // Soumission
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
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-slate-950/70 p-2 backdrop-blur-sm sm:p-4">

            {/* FENÊTRE MODALE */}
            <div className="flex max-h-[96dvh] w-full max-w-4xl min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900 sm:rounded-3xl">

                {/* HEADER FIXE */}
                <div className="shrink-0 border-b border-slate-100 bg-white px-4 py-4 dark:border-slate-700 dark:bg-slate-900 sm:px-7 sm:py-5">
                    <div className="flex min-w-0 items-center justify-between gap-3">

                        <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-700 text-white shadow-md shadow-blue-700/20 sm:h-12 sm:w-12">
                                <FontAwesomeIcon
                                    icon={faClock}
                                    className="text-lg"
                                />
                            </div>

                            <div className="min-w-0">
                                <h2 className="text-base font-bold text-slate-800 dark:text-white sm:text-xl">
                                    Ajouter ou modifier une présence
                                </h2>

                                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
                                    Configurez les horaires et sélectionnez les collaborateurs concernés.
                                </p>
                            </div>
                        </div>

                        {/* BOUTON FERMER */}
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Fermer la fenêtre"
                            title="Fermer"
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-red-500/30 dark:hover:bg-red-500/10 dark:hover:text-red-400 sm:h-10 sm:w-10"
                        >
                            <FontAwesomeIcon icon={faTimes} />
                        </button>
                    </div>
                </div>

                {/* CONTENU SCROLLABLE */}
                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-7">

                    <div className="mb-5 flex items-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-3 py-3 dark:border-orange-500/20 dark:bg-orange-500/10">
                        <span className="text-sm font-bold text-orange-600">*</span>
                        <p className="text-xs text-orange-700 dark:text-orange-300">
                            Les dates et les collaborateurs sont obligatoires.
                        </p>
                    </div>

                    {/* DATES */}
                    <section className="mb-7">
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-700/10 text-blue-700 dark:text-blue-400">
                                    <FontAwesomeIcon icon={faCalendarAlt} />
                                </div>

                                <div>
                                    <h3 className="text-sm font-bold text-slate-800 dark:text-white">
                                        Dates de présence
                                    </h3>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        Ajoutez une ou plusieurs dates.
                                    </p>
                                </div>
                            </div>

                            <span className="rounded-full bg-blue-700/10 px-3 py-1.5 text-xs font-bold text-blue-700 dark:text-blue-400">
                                {inputs.dates.length} date(s)
                            </span>
                        </div>

                        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/50 sm:p-4">
                            <div className="flex min-w-0 flex-col gap-2 sm:flex-row">
                                <input
                                    type="date"
                                    value={selectedDate}
                                    onChange={(e) => setSelectedDate(e.target.value)}
                                    className={inputClass}
                                />

                                <button
                                    type="button"
                                    onClick={addDate}
                                    disabled={
                                        !selectedDate ||
                                        inputs.dates.includes(selectedDate)
                                    }
                                    className="shrink-0 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-40"
                                >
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
                                            className="text-xs font-semibold text-red-500 transition hover:text-red-700"
                                        >
                                            Tout effacer
                                        </button>
                                    </div>

                                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                        {inputs.dates.map((date) => (
                                            <div
                                                key={date}
                                                className="flex min-w-0 items-center justify-between gap-2 rounded-xl border border-blue-200 bg-white px-3 py-2.5 dark:border-blue-500/30 dark:bg-slate-900"
                                            >
                                                <div className="flex min-w-0 items-center gap-2">
                                                    <FontAwesomeIcon
                                                        icon={faCalendarAlt}
                                                        className="shrink-0 text-sm text-blue-700 dark:text-blue-400"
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
                                                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"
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
                                <div className="mt-3 rounded-xl border border-dashed border-slate-300 px-3 py-5 text-center dark:border-slate-600">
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

                    {/* HORAIRES */}
                    <section className="mb-7">
                        <div className="mb-3 flex items-center gap-2">
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-500/10 text-orange-500">
                                <FontAwesomeIcon icon={faClock} />
                            </div>

                            <div>
                                <h3 className="text-sm font-bold text-slate-800 dark:text-white">
                                    Horaires de présence
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    Définissez les heures applicables aux dates choisies.
                                </p>
                            </div>
                        </div>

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
                                <div
                                    key={item.field}
                                    className="min-w-0 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800/40"
                                >
                                    <label className="mb-2 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                                        {item.label}
                                    </label>

                                    <input
                                        type="time"
                                        value={inputs[item.field] ?? ""}
                                        onChange={(e) =>
                                            updateInput(
                                                item.field,
                                                e.target.value || null
                                            )
                                        }
                                        className={inputClass}
                                    />
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* COLLABORATEURS */}
                    <section className="mb-2">
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-2">
                                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-700/10 text-blue-700 dark:text-blue-400">
                                    <FontAwesomeIcon icon={faUsers} />
                                </div>

                                <div>
                                    <h3 className="text-sm font-bold text-slate-800 dark:text-white">
                                        Collaborateurs
                                    </h3>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        Choisissez les personnes concernées.
                                    </p>
                                </div>
                            </div>

                            <span className="rounded-full bg-blue-700 px-3 py-1.5 text-xs font-bold text-white">
                                {inputs.usersId.length} sélectionné(s)
                            </span>
                        </div>

                        {/* RECHERCHE */}
                        <div className="relative mb-3">
                            <input
                                type="text"
                                value={search}
                                placeholder="Rechercher un collaborateur..."
                                onChange={(e) => onSearch(e.target.value)}
                                className={`${inputClass} pr-11`}
                            />

                            <FontAwesomeIcon
                                icon={faSearch}
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                            />
                        </div>

                        {/* ACTIONS DE SÉLECTION */}
                        <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <button
                                type="button"
                                onClick={selectAllUser}
                                disabled={isLoading || usersCloned.length === 0}
                                className="flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-3 text-xs font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <FontAwesomeIcon icon={faUsers} />
                                Tout sélectionner
                            </button>

                            <button
                                type="button"
                                onClick={deselectAllUser}
                                disabled={inputs.usersId.length === 0}
                                className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-semibold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-red-500/10"
                            >
                                <FontAwesomeIcon icon={faFolderOpen} />
                                Tout désélectionner
                            </button>
                        </div>

                        {/* LISTE DES COLLABORATEURS */}
                        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 p-2 dark:border-slate-700 dark:bg-slate-800/50 sm:p-3">
                            <div className="max-h-[350px] min-h-[160px] space-y-2 overflow-y-auto overscroll-contain pr-1">
                                {usersCloned.length > 0 && !isLoading && (
                                    usersCloned.map((user) => {
                                        const selected = inputs.usersId.includes(user.id);

                                        return (
                                            <label
                                                key={user.id}
                                                className={`flex min-w-0 cursor-pointer items-center justify-between gap-3 rounded-xl border p-3 transition ${
                                                    selected
                                                        ? "border-blue-500 bg-blue-50 dark:border-blue-500/50 dark:bg-blue-500/10"
                                                        : "border-transparent bg-white hover:border-slate-300 dark:bg-slate-900 dark:hover:border-slate-600"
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
                                                        className="h-10 w-10 shrink-0 rounded-full border border-slate-200 object-cover sm:h-11 sm:w-11"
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
                                                    className="h-5 w-5 shrink-0 cursor-pointer accent-blue-700"
                                                />
                                            </label>
                                        );
                                    })
                                )}

                                {usersCloned.length === 0 && isLoading && (
                                    <div className="flex min-h-[160px] flex-col items-center justify-center gap-3">
                                        <FontAwesomeIcon
                                            icon={faSpinner}
                                            className="animate-spin text-2xl text-blue-700"
                                        />
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            Chargement des collaborateurs...
                                        </p>
                                    </div>
                                )}

                                {usersCloned.length === 0 && !isLoading && (
                                    <div className="flex min-h-[160px] flex-col items-center justify-center gap-3 text-center">
                                        <FontAwesomeIcon
                                            icon={faFolderOpen}
                                            className="text-3xl text-slate-400"
                                        />

                                        <div>
                                            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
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

                {/* FOOTER FIXE */}
                <div className="shrink-0 border-t border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900 sm:px-7 sm:py-4">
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
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-700/20 transition hover:bg-blue-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:min-w-[210px]"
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
