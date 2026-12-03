'use client';

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSearch, faSpinner, faCalendarAlt, faUsers, faCheck } from "@fortawesome/free-solid-svg-icons";
import { providers } from "@/index";
import useAddUserInPlanningOfWeek from "./hook";
import {
  RHHero,
  RHAsideStat,
  RHFormCard,
  RHField,
  RHNavLink,
  RH_PAGE,
  RH_CONTAINER,
  RH_SEARCH_BASE,
  RH_FIELD_BASE,
  RH_BTN_PRIMARY,
} from "@/app/dashboard/RH/_ui";

export default function New() {
    const {
        handleSubmit,
        onSearch,
        usersArrayCloned = [],
        addEditUserPlanningOfWeek,
        weekDays = [],
        plannings = [],
        isLoading,
        datas = [],
        getFormatTime,
        handleToggleUser,
        handleSelectPlanning,
        handleToggleWeekDay,
        onLoad
    } = useAddUserInPlanningOfWeek();

    const selectedPlannings = datas[0]?.planningsId || [];
    const selectedWeekDays = datas[0]?.weekDaysId || [];

    return (
        <main className={RH_PAGE}>
            <div className={RH_CONTAINER}>

                <RHHero
                    label="Gestion RH"
                    title="Gestion du planning"
                    description="Assignez des créneaux horaires et des jours de travail à vos collaborateurs."
                    icon={faCalendarAlt}
                    chips={[
                        { label: "Planning", icon: faCalendarAlt },
                        { label: "Collaborateurs", icon: faUsers, tone: "orange" },
                    ]}
                    aside={
                        <RHAsideStat
                            label="Collaborateurs"
                            value={usersArrayCloned.length}
                            caption="Disponibles"
                            icon={faUsers}
                            loading={isLoading}
                        />
                    }
                />

                <div className="flex flex-wrap gap-3">
                    {addEditUserPlanningOfWeek?.addUserInPlanningOfWeek.links.map((elm) => (
                        <RHNavLink key={elm.path} href={elm.path} icon={elm.icon}>
                            {elm.title}
                        </RHNavLink>
                    ))}
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">

                    <RHFormCard
                        title="Collaborateurs"
                        icon={faUsers}
                        requiredHint={false}
                        className="flex flex-col"
                    >
                        <div className="mb-5 flex items-center justify-between">
                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                Sélection du personnel
                            </p>
                            {isLoading ? (
                                <div className="h-6 w-24 animate-pulse rounded-full bg-slate-200 dark:bg-white/[0.07]"></div>
                            ) : (
                                <span className="rounded-full border border-[#FFAB02]/20 bg-[#FFAB02]/10 px-3 py-1 text-xs font-semibold text-[#d18c00] dark:border-[#FFAB02]/25 dark:text-[#FFAB02]">
                                    {usersArrayCloned.length} membre(s)
                                </span>
                            )}
                        </div>

                        <div className="relative mb-4">
                            <FontAwesomeIcon icon={faSearch} className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-slate-400 dark:text-slate-500" />
                            <input
                                type="text"
                                disabled={isLoading}
                                onChange={(e) => onSearch(e.target.value)}
                                placeholder="Rechercher par nom, prénom..."
                                className={`${RH_SEARCH_BASE} disabled:opacity-60`}
                            />
                        </div>

                        <div className="max-h-[420px] flex-1 space-y-2.5 overflow-y-auto pr-1.5">
                            {onLoad ? (
                                Array.from({ length: 6 }).map((_, idx) => (
                                    <div
                                        key={idx}
                                        className="flex animate-pulse items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-3.5 dark:border-white/[0.07] dark:bg-white/[0.03]"
                                    >
                                        <div className="flex items-center gap-3.5">
                                            <div className="h-11 w-11 shrink-0 rounded-full bg-slate-200 dark:bg-white/[0.07]"></div>
                                            <div className="space-y-2">
                                                <div className="h-3.5 w-32 rounded bg-slate-200 dark:bg-white/[0.07]"></div>
                                                <div className="h-2.5 w-20 rounded bg-slate-200 dark:bg-white/[0.07]"></div>
                                            </div>
                                        </div>
                                        <div className="h-5 w-5 rounded bg-slate-200 dark:bg-white/[0.07]"></div>
                                    </div>
                                ))
                            ) : (
                                usersArrayCloned.map((user) => {
                                    const isSelected = datas.some((item) => item.userId === user.id);
                                    return (
                                        <label
                                            key={user.id}
                                            onClick={() => handleToggleUser(user)}
                                            className={`group flex cursor-pointer items-center justify-between rounded-xl border p-3.5 transition-all duration-200 ${isSelected
                                                ? "border-[#FFAB02] bg-[#FFAB02]/10 shadow-sm"
                                                : "border-slate-100 bg-slate-50/50 hover:border-[#FFAB02]/40 hover:bg-slate-100/80 dark:border-white/[0.07] dark:bg-white/[0.03] dark:hover:bg-white/[0.06]"
                                                }`}
                                        >
                                            <div className="flex items-center gap-3.5">
                                                <div className="relative">
                                                    <img
                                                        src={user.photo ? `${providers.ImageUrl}/${user.photo}` : "/images/clientProfile.png"}
                                                        alt={`${user.firstname} ${user.lastname}`}
                                                        className="h-11 w-11 rounded-full border-2 border-slate-200 object-cover transition-colors group-hover:border-[#FFAB02] dark:border-slate-700"
                                                    />
                                                    {isSelected && (
                                                        <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#FFAB02] text-[10px] font-bold text-[#10243E]">
                                                            <FontAwesomeIcon icon={faCheck} />
                                                        </span>
                                                    )}
                                                </div>
                                                <div>
                                                    <p className="text-sm font-semibold text-slate-800 transition-colors group-hover:text-[#d18c00] dark:text-slate-100 dark:group-hover:text-[#FFAB02]">
                                                        {user.lastname} {user.firstname}
                                                    </p>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">Collaborateur</p>
                                                </div>
                                            </div>

                                            <input
                                                type="checkbox"
                                                checked={isSelected}
                                                onChange={() => { }}
                                                className="h-5 w-5 rounded border-slate-300 bg-white text-[#FFAB02] focus:ring-[#FFAB02] dark:border-slate-600 dark:bg-slate-700 dark:focus:ring-offset-slate-900"
                                            />
                                        </label>
                                    );
                                })
                            )}
                        </div>
                    </RHFormCard>

                    <RHFormCard
                        title="Planning hebdomadaire"
                        icon={faCalendarAlt}
                        requiredHint={false}
                        footer={
                            <button
                                type="button"
                                onClick={handleSubmit}
                                disabled={isLoading}
                                className={`${RH_BTN_PRIMARY} w-full min-w-[150px] sm:w-auto`}
                            >
                                {isLoading ? (
                                    <>
                                        <FontAwesomeIcon icon={faSpinner} className="animate-spin text-white" />
                                        <span>Enregistrement...</span>
                                    </>
                                ) : (
                                    <span>Valider le planning</span>
                                )}
                            </button>
                        }
                    >
                        <div className="mb-5 flex items-center justify-between">
                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                Configuration de la semaine
                            </p>
                            {isLoading ? (
                                <div className="h-6 w-32 animate-pulse rounded-full bg-slate-200 dark:bg-white/[0.07]"></div>
                            ) : (
                                <span className="rounded-full border border-[#359ADE]/20 bg-[#359ADE]/10 px-3 py-1 text-xs font-semibold text-[#359ADE] dark:border-[#359ADE]/25 dark:text-[#8ccfff]">
                                    {weekDays.length} jours configurables
                                </span>
                            )}
                        </div>

                        <div className="mb-6">
                            <RHField label="Créneau Horaire">
                                {isLoading ? (
                                    <div className="h-11 w-full animate-pulse rounded-xl bg-slate-200 dark:bg-white/[0.07]"></div>
                                ) : (
                                    <select
                                        value={selectedPlannings[0] || ""}
                                        onChange={(e) => handleSelectPlanning(Number(e.target.value))}
                                        className={`${RH_FIELD_BASE} cursor-pointer`}
                                    >
                                        <option value="" className="bg-white text-slate-400 dark:bg-slate-900">Sélectionnez un horaire type...</option>
                                        {plannings.map((planning) => (
                                            <option key={planning.id} value={planning.id} className="bg-white text-slate-800 dark:bg-slate-900 dark:text-slate-200">
                                                {getFormatTime(planning.startTime)} - {getFormatTime(planning.breakingStartTime)} | {getFormatTime(planning.resumeEndTime)} - {getFormatTime(planning.endTime)}
                                            </option>
                                        ))}
                                    </select>
                                )}
                            </RHField>
                        </div>

                        <RHField label="Jours d'application">
                            <div className="max-h-[250px] space-y-2 overflow-y-auto pr-1.5">
                                {onLoad ? (
                                    Array.from({ length: 5 }).map((_, idx) => (
                                        <div
                                            key={idx}
                                            className="flex animate-pulse items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-3 dark:border-white/[0.07] dark:bg-white/[0.03]"
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className="h-8 w-8 rounded-lg bg-slate-200 dark:bg-white/[0.07]"></div>
                                                <div className="h-3.5 w-24 rounded bg-slate-200 dark:bg-white/[0.07]"></div>
                                            </div>
                                            <div className="h-5 w-5 rounded bg-slate-200 dark:bg-white/[0.07]"></div>
                                        </div>
                                    ))
                                ) : (
                                    weekDays.map((weekDay) => {
                                        const isChecked = selectedWeekDays.includes(weekDay.id);
                                        return (
                                            <label
                                                key={weekDay.id}
                                                onClick={() => handleToggleWeekDay(weekDay.id)}
                                                className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 transition-all duration-200 ${isChecked
                                                    ? "border-[#359ADE] bg-[#359ADE]/10 shadow-sm"
                                                    : "border-slate-100 bg-slate-50/50 hover:border-[#359ADE]/40 hover:bg-slate-100/80 dark:border-white/[0.07] dark:bg-white/[0.03] dark:hover:bg-white/[0.06]"
                                                    }`}
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold transition-colors ${isChecked
                                                        ? "bg-[#359ADE] text-white"
                                                        : "bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                                                        }`}>
                                                        {weekDay.day.substring(0, 3).toUpperCase()}
                                                    </div>
                                                    <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{weekDay.day}</span>
                                                </div>

                                                <input
                                                    type="checkbox"
                                                    checked={isChecked}
                                                    onChange={() => { }}
                                                    className="h-5 w-5 rounded border-slate-300 bg-white text-[#359ADE] focus:ring-[#359ADE] dark:border-slate-600 dark:bg-slate-700 dark:focus:ring-offset-slate-900"
                                                />
                                            </label>
                                        );
                                    })
                                )}
                            </div>
                        </RHField>
                    </RHFormCard>

                </div>
            </div>
        </main>
    );
}
