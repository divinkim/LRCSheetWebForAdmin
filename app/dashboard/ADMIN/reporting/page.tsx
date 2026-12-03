"use client";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCalendarAlt,
  faChevronDown,
  faChevronLeft,
  faChevronRight,
  faChevronUp,
  faCommentDots,
  faFileAlt,
  faFolderOpen,
  faPaperclip,
  faSearch,
  faUserGroup,
} from "@fortawesome/free-solid-svg-icons";
import { ClipLoader } from "react-spinners";

import { providers } from "@/index";
import { cn } from "@/lib/utils";
import {
  RHAsideStat,
  RHHero,
  RHPill,
  RHSectionTitle,
  RHStatCard,
  RH_BTN_PRIMARY,
  RH_BTN_SECONDARY,
  RH_CARD,
  RH_CONTAINER,
  RH_FIELD_BASE,
  RH_PAGE,
  RH_SEARCH_BASE,
  RH_SKELETON,
} from "@/app/dashboard/ADMIN/_ui";
import { RepportsListHook } from "./hook";

export default function Repports() {
  const {
    itemIndex,
    setItemIndex,
    isVisible,
    setIsVisible,
    itemIndexOnWriting,
    setItemIndexOnWriting,
    setAdminResponse,
    setMonthIndice,
    monthIndice,
    repportsArrayCloned,
    EnterpriseId,
    ComponentModal,
    filterRepportsByUsersNames,
    navigateBetweenMonths,
    adminResponse,
    monthsOfYear,
    RepportsArray,
    adminReportComment,
    isLoading,
    setIsLoading,
    adminReportCommentArray,
    loader,
    getAdminResponse,
    adminId
  } = RepportsListHook();

  const handleSendResponse = async (repport: any) => {
    try {
      if (!adminResponse.trim()) return;

      setIsLoading(true);

      await adminReportComment(
        adminResponse,
        repport.id,
        repport.User.email,
        repport.UserId
      );

      await providers.API.post(
        providers.APIUrl,
        "notification-push",
        null,
        {
          title: "Retour suite à votre rapport",
          content: `Vous avez reçu un commentaire de la part de votre administrateur suite à votre rapport. </br> <<${adminResponse}>>`,
          EnterpriseId: String(repport.EnterpriseId ?? EnterpriseId),
          adminSectionIndex: "0",
          adminPageIndex: "0",
          senderId: String(adminId),
          receiverId: String(repport.UserId),
        }
      );

      await getAdminResponse();
      setAdminResponse("");
    } catch (error) {
      console.error("Erreur lors de l'envoi de la réponse:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const currentYear = new Date().getFullYear();

  const currentMonthReports = repportsArrayCloned.filter(
    (report) =>
      report.monthIndice === monthIndice &&
      new Date(report.createdAt).getFullYear() === currentYear
  );

  const toggleReport = (index: number) => {
    const isCurrentlyExpanded = itemIndex === index && isVisible;

    setItemIndex(index);
    setIsVisible(!isCurrentlyExpanded);
  };

  const navigateMonth = (direction: number) => {
    const nextMonth = monthIndice + direction;

    if (nextMonth < 0 || nextMonth >= monthsOfYear.length) return;

    setMonthIndice(nextMonth);

    navigateBetweenMonths(
      RepportsArray,
      nextMonth,
      parseInt(EnterpriseId ?? "0")
    );

    setIsVisible(false);
    setItemIndex(-1);
  };

  return (
    <main className={RH_PAGE}>
      <div
        aria-hidden
        className="pointer-events-none absolute -right-32 -top-40 h-[420px] w-[420px] rounded-full bg-[#359ADE]/[0.06] blur-[110px]"
      />

      <div className={RH_CONTAINER}>
        <RHHero
          label="Espace administration"
          title={
            ComponentModal?.[0]?.Repport?.titlePage ||
            "Rapports d'activités"
          }
          description="Centralisez les activités de vos collaborateurs, consultez leurs rapports et partagez vos observations directement depuis votre espace de gestion."
          icon={faFileAlt}
          chips={[
            { label: "Rapports", icon: faFileAlt },
            { label: "Collaborateurs", icon: faUserGroup, tone: "orange" },
          ]}
          aside={
            <RHAsideStat
              label="Période consultée"
              value={`${monthsOfYear[monthIndice]} ${currentYear}`}
              caption="Mois sélectionné"
              icon={faCalendarAlt}
              loading={loader}
            />
          }
        />

        <section className="space-y-4">
          <RHSectionTitle
            eyebrow="Vue d'ensemble"
            title="Rapports d'activités"
            subtitle="Suivi des soumissions et de la période consultée."
            tone="orange"
          />

          <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
            <RHStatCard
              label="Rapports de la période"
              value={currentMonthReports.length}
              icon={faFileAlt}
              tone="blue"
              loading={loader}
              caption={`${monthsOfYear[monthIndice]} ${currentYear}`}
            />
            <RHStatCard
              label="Mois sélectionné"
              value={monthIndice + 1}
              icon={faCalendarAlt}
              tone="orange"
              loading={loader}
              caption={monthsOfYear[monthIndice]}
            />
          </div>
        </section>

        <section className="min-w-0 space-y-4">
          <RHSectionTitle
            eyebrow="Consultation"
            title="Rapports soumis"
            subtitle="Consultez les différentes soumissions de vos équipes."
            aside={
              !loader ? (
                <RHPill tone="blue" dot>
                  {currentMonthReports.length} rapport(s)
                </RHPill>
              ) : undefined
            }
          />

          <div className={`${RH_CARD} min-w-0 p-3 sm:p-4`}>
            <div className="flex min-w-0 flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
              <div className="min-w-0 flex-1 xl:max-w-md">
                <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Rechercher un collaborateur
                </label>
                <div className="relative">
                  <FontAwesomeIcon
                    icon={faSearch}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400"
                  />
                  <input
                    type="text"
                    onChange={(e) =>
                      filterRepportsByUsersNames(
                        e.target.value,
                        monthIndice
                      )
                    }
                    placeholder="Nom, prénom du collaborateur..."
                    className={RH_SEARCH_BASE}
                  />
                </div>
              </div>

              <div className="min-w-0 xl:shrink-0">
                <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Navigation temporelle
                </label>
                <div className="flex min-w-0 items-center gap-2">
                  <button
                    type="button"
                    disabled={monthIndice <= 0}
                    onClick={() => navigateMonth(-1)}
                    className={cn(RH_BTN_SECONDARY, "w-11 px-0")}
                    aria-label="Mois précédent"
                  >
                    <FontAwesomeIcon icon={faChevronLeft} />
                  </button>

                  <div className="flex min-w-0 flex-1 items-center justify-center rounded-xl border border-[#359ADE]/20 bg-[#359ADE]/5 px-4 py-2 sm:min-w-[180px]">
                    <div className="min-w-0 text-center">
                      <p className="truncate text-sm font-extrabold capitalize text-[#287FB5] dark:text-[#8ccfff]">
                        {monthsOfYear[monthIndice]}
                      </p>
                      <p className="text-[10px] text-slate-400">{currentYear}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={monthIndice >= monthsOfYear.length - 1}
                    onClick={() => navigateMonth(1)}
                    className={cn(RH_BTN_PRIMARY, "w-11 px-0")}
                    aria-label="Mois suivant"
                  >
                    <FontAwesomeIcon icon={faChevronRight} />
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            {loader ? (
              <div className="space-y-4">
                {Array.from({ length: 3 }).map((_, index) => (
                  <div
                    key={index}
                    className={cn(
                      RH_CARD,
                      "relative min-w-0 overflow-hidden p-5 sm:p-6"
                    )}
                  >
                    <div className="absolute left-0 top-0 h-full w-1 bg-[#FFAB02]" />
                    <div className="flex items-center gap-3">
                      <div className={cn("h-12 w-12 rounded-xl", RH_SKELETON)} />
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className={cn("h-4 w-40", RH_SKELETON)} />
                        <div className={cn("h-3 w-28", RH_SKELETON)} />
                      </div>
                    </div>
                    <div className="mt-6 space-y-3">
                      <div className={cn("h-3 w-20", RH_SKELETON)} />
                      <div className={cn("h-5 w-2/3", RH_SKELETON)} />
                      <div className={cn("h-3 w-full", RH_SKELETON)} />
                      <div className={cn("h-3 w-5/6", RH_SKELETON)} />
                    </div>
                  </div>
                ))}
              </div>
            ) : currentMonthReports.length > 0 ? (
              <div className="space-y-4">
                {currentMonthReports.map((repport: any, index: number) => {
                  const isExpanded = itemIndex === index && isVisible;

                  const userName =
                    `${repport.User?.lastname ?? ""} ${repport.User?.firstname ?? ""}`.trim();

                  return (
                    <article
                      key={repport.id ?? index}
                      className={cn(
                        RH_CARD,
                        "relative min-w-0 overflow-hidden transition-all duration-300",
                        isExpanded
                          ? "border-[#359ADE]/50 shadow-lg shadow-[#359ADE]/5"
                          : "hover:border-[#359ADE]/30 hover:shadow-md"
                      )}
                    >
                      <div
                        className={cn(
                          "absolute left-0 top-0 h-full w-1 transition-colors",
                          isExpanded ? "bg-[#359ADE]" : "bg-[#FFAB02]"
                        )}
                      />

                      <div className="min-w-0 pl-4 sm:pl-6">
                        <div className="flex min-w-0 flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="relative shrink-0">
                              <img
                                src={
                                  repport.User?.photo
                                    ? `${providers.ImageUrl}/${repport.User.photo}`
                                    : "/images/clientProfile.png"
                                }
                                alt="Photo du collaborateur"
                                className="h-12 w-12 rounded-xl border border-slate-200 object-cover dark:border-white/10 sm:h-14 sm:w-14"
                              />
                              <span className="absolute -bottom-1 -right-1 h-4 w-4 rounded-full border-2 border-white bg-[#FFAB02] dark:border-[#101d32]" />
                            </div>

                            <div className="min-w-0">
                              <h3 className="truncate text-sm font-extrabold text-slate-900 dark:text-white sm:text-base">
                                {userName || "Collaborateur"}
                              </h3>
                              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                {new Date(repport.createdAt).toLocaleDateString(
                                  "fr-FR",
                                  {
                                    weekday: "long",
                                    day: "2-digit",
                                    month: "long",
                                    year: "numeric",
                                  }
                                )}
                              </p>
                              <p className="mt-1 text-[11px] font-semibold text-[#359ADE] dark:text-[#8ccfff]">
                                Soumis à{" "}
                                {new Date(repport.createdAt).toLocaleTimeString(
                                  "fr-FR",
                                  {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  }
                                )}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => toggleReport(index)}
                            className={cn(
                              isExpanded ? RH_BTN_PRIMARY : RH_BTN_SECONDARY,
                              "w-full sm:w-auto"
                            )}
                          >
                            {isExpanded ? "Réduire" : "Consulter"}
                            <FontAwesomeIcon
                              icon={isExpanded ? faChevronUp : faChevronDown}
                              className="text-xs"
                            />
                          </button>
                        </div>

                        <div className="mx-4 h-px bg-slate-100 dark:bg-white/[0.07] sm:mx-5" />

                        <div className="min-w-0 p-4 sm:p-5">
                          <div className="flex min-w-0 flex-col gap-2">
                            <div className="flex items-center gap-2">
                              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FFAB02]/10 text-xs font-bold text-[#d18c00] dark:text-[#FFAB02]">
                                01
                              </span>
                              <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 dark:text-slate-500 sm:text-xs">
                                Objet du rapport
                              </span>
                            </div>

                            <h4 className="break-words text-base font-extrabold leading-snug text-slate-900 dark:text-white sm:text-lg">
                              {repport.title || "Rapport sans titre"}
                            </h4>
                          </div>

                          <div className="mt-4 min-w-0 rounded-xl border border-slate-200/70 bg-slate-50/70 p-4 dark:border-white/[0.07] dark:bg-white/[0.03] sm:p-5">
                            <p className="mb-3 text-[10px] font-bold uppercase tracking-widest text-[#359ADE] dark:text-[#8ccfff]">
                              Contenu du rapport
                            </p>

                            <div
                              dangerouslySetInnerHTML={{
                                __html: isExpanded
                                  ? repport.content ?? ""
                                  : providers.reduceLengthOfText(
                                      repport.content,
                                      255
                                    ) ?? "",
                              }}
                              className="break-words text-sm leading-7 text-slate-600 [&_a]:text-[#359ADE] [&_a]:underline [&_li]:mb-1 [&_ol]:ml-5 [&_ol]:list-decimal [&_p]:mb-3 [&_strong]:font-bold [&_strong]:text-slate-900 [&_ul]:ml-5 [&_ul]:mb-3 [&_ul]:list-disc dark:text-slate-300 dark:[&_strong]:text-white"
                            />

                            {!isExpanded &&
                              repport.content?.length > 255 && (
                                <button
                                  type="button"
                                  onClick={() => toggleReport(index)}
                                  className="mt-2 text-xs font-bold text-[#359ADE] hover:underline dark:text-[#8ccfff]"
                                >
                                  Lire la suite
                                </button>
                              )}
                          </div>

                          {repport.files && (
                            <div className="mt-4">
                              <a
                                href={`${providers.ImageUrl}/${repport.files}`}
                                target="_blank"
                                rel="noreferrer"
                                className="group/file inline-flex min-w-0 items-center gap-3 rounded-xl border border-[#359ADE]/20 bg-[#359ADE]/5 p-3 transition-all hover:bg-[#359ADE]/10"
                              >
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-[#359ADE] shadow-sm dark:bg-[#101d32] dark:text-[#8ccfff]">
                                  <FontAwesomeIcon
                                    icon={faPaperclip}
                                    className="text-base"
                                  />
                                </div>

                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-slate-800 dark:text-white">
                                    Pièce jointe disponible
                                  </p>
                                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                                    Cliquer pour consulter le document
                                  </p>
                                </div>

                                <FontAwesomeIcon
                                  icon={faChevronRight}
                                  className="ml-2 shrink-0 text-xs text-[#359ADE] transition-transform group-hover/file:translate-x-1 dark:text-[#8ccfff]"
                                />
                              </a>
                            </div>
                          )}

                          {isExpanded && (
                            <div className="mt-6 space-y-5 border-t border-slate-200/80 pt-6 dark:border-white/[0.07]">
                              {adminReportCommentArray
                                .filter((item: any) =>
                                  item.id === repport.UserId
                                )
                                .map((item: any) => (
                                  <div
                                    key={item.id}
                                    className="min-w-0 rounded-xl border border-[#FFAB02]/25 bg-[#FFAB02]/5 p-4"
                                  >
                                    <div className="flex min-w-0 items-start gap-3">
                                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFAB02]/15 text-[#d18c00] dark:text-[#FFAB02]">
                                        <FontAwesomeIcon icon={faCommentDots} />
                                      </div>

                                      <div className="min-w-0 flex-1">
                                        <p className="text-xs font-extrabold uppercase tracking-wider text-[#d18c00] dark:text-[#FFAB02]">
                                          Retour de l'administration
                                        </p>
                                        <p className="mt-2 break-words text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                                          {item.content}
                                        </p>
                                      </div>
                                    </div>
                                  </div>
                                ))}

                              <div className="min-w-0 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-white/[0.07] dark:bg-white/[0.03] sm:p-5">
                                <div className="mb-4 flex items-center gap-3">
                                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#359ADE]/10 text-[#359ADE] dark:text-[#8ccfff]">
                                    <FontAwesomeIcon
                                      icon={faCommentDots}
                                      className="text-lg"
                                    />
                                  </div>

                                  <div className="min-w-0">
                                    <h5 className="break-words text-sm font-extrabold text-slate-900 dark:text-white">
                                      Répondre au collaborateur
                                    </h5>
                                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                      Votre retour sera transmis au
                                      collaborateur.
                                    </p>
                                  </div>
                                </div>

                                <textarea
                                  value={
                                    itemIndexOnWriting === index
                                      ? adminResponse
                                      : ""
                                  }
                                  onChange={(e) => {
                                    setAdminResponse(e.target.value);
                                    setItemIndexOnWriting(index);
                                  }}
                                  placeholder="Rédigez une observation, une appréciation ou une demande de complément..."
                                  rows={4}
                                  className={cn(
                                    RH_FIELD_BASE,
                                    "min-h-[110px] resize-y"
                                  )}
                                />

                                <div className="mt-4 flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                  <p className="text-[11px] text-slate-400 dark:text-slate-500">
                                    Assurez-vous de vérifier votre réponse avant
                                    l'envoi.
                                  </p>

                                  <button
                                    type="button"
                                    onClick={() => handleSendResponse(repport)}
                                    disabled={
                                      isLoading ||
                                      !(
                                        itemIndexOnWriting === index &&
                                        adminResponse.trim()
                                      )
                                    }
                                    className={`${RH_BTN_PRIMARY} w-full sm:w-auto`}
                                  >
                                    {isLoading ? (
                                      <>
                                        <ClipLoader size={16} color="#fff" />
                                        Envoi en cours...
                                      </>
                                    ) : (
                                      <>
                                        <FontAwesomeIcon
                                          icon={faCommentDots}
                                        />
                                        Envoyer le retour
                                      </>
                                    )}
                                  </button>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div
                className={cn(
                  RH_CARD,
                  "min-w-0 px-5 py-14 text-center sm:py-20"
                )}
              >
                <div className="mx-auto max-w-md">
                  <div className="relative mx-auto mb-6 h-24 w-24">
                    <div className="absolute inset-0 rotate-6 rounded-3xl bg-[#359ADE]/10" />
                    <div className="relative flex h-full w-full items-center justify-center rounded-3xl bg-[#359ADE]/10 ring-1 ring-inset ring-[#359ADE]/20">
                      <FontAwesomeIcon
                        icon={faFolderOpen}
                        className="text-3xl text-[#359ADE] dark:text-[#8ccfff]"
                      />
                    </div>
                  </div>

                  <h3 className="text-lg font-extrabold text-slate-900 dark:text-white sm:text-xl">
                    Aucun rapport disponible
                  </h3>

                  <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                    Aucun rapport d'activité n'a été trouvé pour cette période.
                    Les nouvelles soumissions de vos collaborateurs
                    apparaîtront automatiquement dans cet espace.
                  </p>

                  <div className="mt-6">
                    <RHPill tone="orange" dot>
                      {monthsOfYear[monthIndice]} {currentYear}
                    </RHPill>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        <footer className="flex flex-col items-center justify-between gap-3 border-t border-slate-200/80 py-5 text-[10px] text-slate-400 sm:flex-row dark:border-white/[0.07]">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#359ADE]" />
            <span className="font-semibold tracking-wide">
              LRCSheet · Gestion des rapports d'activités
            </span>
          </div>
          <span>Espace de gestion administrative</span>
        </footer>
      </div>
    </main>
  );
}
