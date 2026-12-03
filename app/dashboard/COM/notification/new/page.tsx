"use client";

import { useRef, useState } from "react";
import { ClipLoader } from "react-spinners";
import {
  faSearch,
  faTimes,
  faPaperPlane,
  faUsers,
  faBuilding,
  faFileAlt,
  faUserPlus,
  faCheck,
  faBell,
  faEnvelope,
  faArrowRight,
  faCloudUploadAlt,
  faTrash,
  faUserGroup,
  faCircleInfo,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { providers } from "@/index";
import useNotifications from "./hook";
import { UploadFileResponseDto } from "@/types/global";
import {
  RHHero,
  RHAsideStat,
  RHSectionTitle,
  RHPill,
  RH_PAGE,
  RH_CONTAINER,
  RH_CARD,
  RH_SEARCH_BASE,
  RH_FIELD_BASE,
  RH_SKELETON,
  RH_BTN_PRIMARY,
  RH_BTN_SECONDARY,
  RH_BLUE,
} from "@/app/dashboard/COM/_ui";

function NotificationsSkeleton() {
  return (
    <main className={`${RH_PAGE} animate-pulse`}>
      <div className={`${RH_CONTAINER} space-y-7`}>
        <div className={`h-40 w-full rounded-[24px] bg-slate-200 dark:bg-white/[0.07]`} />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className={`${RH_CARD} space-y-5 p-5 lg:col-span-4`}>
            <div className={`h-6 w-44 ${RH_SKELETON}`} />
            <div className={`h-11 w-full ${RH_SKELETON}`} />
            {[...Array(7)].map((_, i) => (
              <div key={i} className="flex items-center gap-3 py-2">
                <div className={`h-10 w-10 rounded-full ${RH_SKELETON}`} />
                <div className="flex-1 space-y-2">
                  <div className={`h-3 w-32 ${RH_SKELETON}`} />
                  <div className={`h-3 w-44 ${RH_SKELETON}`} />
                </div>
              </div>
            ))}
          </div>
          <div className={`${RH_CARD} space-y-6 p-6 lg:col-span-8`}>
            <div className={`h-6 w-48 ${RH_SKELETON}`} />
            <div className={`h-12 w-full ${RH_SKELETON}`} />
            <div className={`h-72 w-full ${RH_SKELETON}`} />
            <div className={`h-16 w-full ${RH_SKELETON}`} />
          </div>
        </div>
      </div>
    </main>
  );
}

export default function Notifications() {
  const {
    isLoading,
    handleSubmit,
    inputs,
    setInputs,
    showModal,
    setShowModal,
    users,
    filterUsersByFullName,
    onCheck,
    files,
    setFiles,
    filterUsersByDepartment,
    loader,
  } = useNotifications();

  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (loader) return <NotificationsSkeleton />;

  const selectedCount = inputs.emails.length;

  const handleSearch = (value: string) => {
    setSearch(value);
    filterUsersByFullName(value);
  };

  const handleDepartment = (value: string) => {
    setDepartment(value);
    filterUsersByDepartment(value);
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploading(true);
      const result = await providers.API.post<UploadFileResponseDto>(
        providers.APIUrl,
        "media/upload-single",
        null,
        { file }
      );
      setFiles(result.filename);
    } catch (error) {
      console.error("Erreur lors du téléversement :", error);
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const collaborators = users.filter((item) => item.id !== 66);

  const CollaboratorsList = () => (
    <div className="flex h-full min-h-0 flex-col">
      <div className="border-b border-slate-200/80 p-5 dark:border-white/[0.07]">
        <div className="mb-4 flex items-center justify-between gap-3">
          <RHSectionTitle
            eyebrow="Copie"
            title="Destinataires"
            subtitle="Sélectionnez les collaborateurs"
          />
          <RHPill tone="blue">{selectedCount} sélectionné{selectedCount > 1 ? "s" : ""}</RHPill>
        </div>

        <div className="relative">
          <FontAwesomeIcon
            icon={faSearch}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400"
          />
          <input
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
            type="text"
            placeholder="Rechercher un collaborateur..."
            className={RH_SEARCH_BASE}
          />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {collaborators.length > 0 ? (
          <div className="space-y-1">
            {collaborators.map((item) => {
              const checked = inputs.emails.includes(item.email);

              return (
                <label
                  key={item.id}
                  className={`group flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition-all ${
                    checked
                      ? "border-[#359ADE]/30 bg-[#359ADE]/[0.07]"
                      : "border-transparent hover:bg-slate-50 dark:hover:bg-white/[0.04]"
                  }`}
                >
                  <div className="relative shrink-0">
                    <img
                      src={
                        item.photo
                          ? `${providers.ImageUrl}/${item.photo}`
                          : "/images/clientProfile.png"
                      }
                      alt={`${item.firstname} ${item.lastname}`}
                      className="h-11 w-11 rounded-full border border-slate-200 object-cover dark:border-white/10"
                    />
                    {checked && (
                      <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-[#359ADE] dark:border-[#101d32]">
                        <FontAwesomeIcon icon={faCheck} className="text-[9px] text-white" />
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p
                      className={`truncate text-sm font-semibold transition-colors ${
                        checked
                          ? "text-[#359ADE] dark:text-[#8ccfff]"
                          : "text-slate-800 dark:text-slate-100"
                      }`}
                    >
                      {item.lastname} {item.firstname}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-slate-400">
                      {item.email}
                    </p>
                  </div>

                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onCheck(item.email, item.id)}
                    className="h-4 w-4 cursor-pointer rounded border-slate-300 text-[#359ADE] focus:ring-[#359ADE]"
                  />
                </label>
              );
            })}
          </div>
        ) : (
          <div className="flex h-full min-h-40 flex-col items-center justify-center px-5 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-white/[0.05]">
              <FontAwesomeIcon icon={faUsers} />
            </div>
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
              Aucun collaborateur
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Essayez une autre recherche.
            </p>
          </div>
        )}
      </div>

      <div className="border-t border-slate-200/80 bg-[#f8fafc]/60 px-5 py-3 dark:border-white/[0.07] dark:bg-white/[0.02]">
        <p className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <FontAwesomeIcon icon={faCircleInfo} className="text-[#359ADE] dark:text-[#8ccfff]" />
          Les collaborateurs sélectionnés seront ajoutés en copie.
        </p>
      </div>
    </div>
  );

  return (
    <main className={RH_PAGE}>
      <div
        aria-hidden
        className="pointer-events-none absolute -right-32 -top-40 h-[420px] w-[420px] rounded-full bg-[#359ADE]/[0.06] blur-[110px]"
      />
      <div className={`${RH_CONTAINER} space-y-6`}>
        <RHHero
          label="Communication interne"
          title="Nouvelle notification"
          description="Préparez et diffusez vos communications auprès des collaborateurs de votre entreprise."
          icon={faBell}
          chips={[
            { label: "Notifications", icon: faBell },
            { label: "Diffusion", icon: faPaperPlane, tone: "orange" },
          ]}
          aside={
            <RHAsideStat
              label="Destinataires"
              value={selectedCount}
              caption="en copie"
              icon={faUserGroup}
            />
          }
        />

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <FontAwesomeIcon
              icon={faBuilding}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400"
            />
            <input
              value={department}
              onChange={(e) => handleDepartment(e.target.value)}
              placeholder="Filtrer par département"
              className={RH_SEARCH_BASE}
            />
          </div>

          <button
            type="button"
            onClick={() => setShowModal(true)}
            className={`${RH_BTN_SECONDARY} lg:hidden`}
          >
            <FontAwesomeIcon icon={faUserPlus} />
            Destinataires
            {selectedCount > 0 && (
              <span className="rounded-full bg-[#359ADE]/10 px-2 py-0.5 text-[10px] text-[#359ADE] dark:text-[#8ccfff]">
                {selectedCount}
              </span>
            )}
          </button>
        </div>

        {selectedCount > 0 && (
          <div className={`${RH_CARD} px-4 py-3.5`}>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex shrink-0 items-center gap-2 text-sm font-bold text-slate-700 dark:text-slate-200">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFAB02]/15 text-[#d18c00] dark:text-[#FFAB02]">
                  <FontAwesomeIcon icon={faUserGroup} />
                </span>
                En copie
                <span className="text-xs font-medium text-slate-400">
                  ({selectedCount})
                </span>
              </div>

              <div className="hidden h-7 w-px bg-slate-200 dark:bg-white/10 sm:block" />

              <div className="flex flex-1 flex-wrap gap-2">
                {inputs.emails.map((email, index) => (
                  <RHPill key={`${email}-${index}`} tone="orange">
                    <FontAwesomeIcon icon={faEnvelope} className="text-[10px]" />
                    <span className="max-w-[220px] truncate">{email}</span>
                  </RHPill>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
          <div className={`${RH_CARD} hidden min-h-[680px] max-h-[760px] flex-col overflow-hidden lg:col-span-4 lg:flex`}>
            <CollaboratorsList />
          </div>

          <div className={`${RH_CARD} flex min-h-[680px] flex-col overflow-hidden lg:col-span-8`}>
            <div className="border-b border-slate-200/80 p-5 dark:border-white/[0.07] sm:p-7">
              <div className="flex items-center justify-between gap-3">
                <RHSectionTitle
                  eyebrow="Message"
                  title="Rédiger une notification"
                  subtitle="Composez votre message avant sa diffusion."
                />
                <span className="hidden items-center gap-2 rounded-full bg-slate-100 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:bg-white/[0.05] dark:text-slate-400 sm:inline-flex">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#FFAB02]" />
                  Nouveau
                </span>
              </div>
            </div>

            <div className="flex flex-1 flex-col gap-6 p-5 dark:bg-transparent sm:p-7">
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#359ADE]/10 text-[#359ADE] dark:text-[#8ccfff]">
                    <FontAwesomeIcon icon={faEnvelope} className="text-[10px]" />
                  </span>
                  Objet de la notification
                </label>
                <input
                  value={inputs.title}
                  onChange={(e) => setInputs({ ...inputs, title: e.target.value })}
                  placeholder="Ex. : Information importante, réunion d'équipe..."
                  className={`${RH_FIELD_BASE} h-14`}
                />
              </div>

              <div className="flex flex-1 flex-col space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#FFAB02]/15 text-[#d18c00] dark:text-[#FFAB02]">
                      <FontAwesomeIcon icon={faPaperPlane} className="text-[10px]" />
                    </span>
                    Contenu du message
                  </label>
                  <span className="text-[11px] text-slate-400">Message interne</span>
                </div>
                <textarea
                  value={inputs.content}
                  onChange={(e) => setInputs({ ...inputs, content: e.target.value })}
                  placeholder={`Bonjour à tous,\n\nRédigez ici votre communication...\n\nPensez à préciser les informations importantes et les éventuelles consignes.`}
                  className={`${RH_FIELD_BASE} min-h-[280px] flex-1 resize-y p-5 leading-7`}
                />
              </div>

              <div className="space-y-3">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Pièce jointe
                </label>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <input
                    ref={fileInputRef}
                    type="file"
                    className="hidden"
                    onChange={handleUpload}
                  />

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="flex min-h-[62px] items-center justify-center gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-5 text-left transition hover:border-[#359ADE] hover:bg-[#359ADE]/5 disabled:opacity-60 dark:border-white/10 dark:bg-white/[0.03]"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#359ADE]/10 text-[#359ADE] dark:text-[#8ccfff]">
                      {uploading ? (
                        <ClipLoader size={17} color={RH_BLUE} />
                      ) : (
                        <FontAwesomeIcon icon={faCloudUploadAlt} />
                      )}
                    </span>
                    <span>
                      <span className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                        {uploading ? "Téléversement en cours..." : "Ajouter un fichier"}
                      </span>
                      <span className="mt-1 block text-[11px] text-slate-400">
                        Cliquez pour parcourir vos fichiers
                      </span>
                    </span>
                  </button>

                  {files && (
                    <div className="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-[#FFAB02]/25 bg-[#FFAB02]/10 px-4 py-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FFAB02]/15 text-[#d18c00] dark:text-[#FFAB02]">
                        <FontAwesomeIcon icon={faFileAlt} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                          Fichier ajouté
                        </p>
                        <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                          {files}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFiles("")}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-500/10"
                        title="Retirer le fichier"
                      >
                        <FontAwesomeIcon icon={faTrash} className="text-xs" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-4 border-t border-slate-200/80 bg-[#f8fafc]/60 p-5 dark:border-white/[0.07] dark:bg-white/[0.02] sm:flex-row sm:items-center sm:justify-between sm:px-7">
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#359ADE]/10 text-[#359ADE] dark:text-[#8ccfff]">
                  <FontAwesomeIcon icon={faCircleInfo} />
                </span>
                Vérifiez votre message avant l'envoi.
              </div>

              <button
                type="button"
                onClick={handleSubmit}
                disabled={isLoading || uploading}
                className={`${RH_BTN_PRIMARY} w-full sm:w-auto`}
              >
                {isLoading ? (
                  <>
                    <ClipLoader color="#ffffff" size={17} />
                    Envoi en cours...
                  </>
                ) : (
                  <>
                    <FontAwesomeIcon icon={faPaperPlane} />
                    Envoyer la notification
                    <FontAwesomeIcon icon={faArrowRight} className="text-xs" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {showModal && (
        <div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-5"
          onClick={() => setShowModal(false)}
        >
          <div
            className="flex h-[88vh] w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl dark:bg-[#101d32] sm:h-[650px] sm:max-w-xl sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200/80 p-5 dark:border-white/[0.07]">
              <RHSectionTitle
                eyebrow="Copie"
                title="Destinataires"
                subtitle="Choisissez les collaborateurs"
              />
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-500 transition hover:text-rose-500 dark:bg-white/[0.05] dark:text-slate-400"
              >
                <FontAwesomeIcon icon={faTimes} />
              </button>
            </div>
            <div className="flex min-h-0 flex-1 flex-col">
              <CollaboratorsList />
            </div>
            <div className="border-t border-slate-200/80 p-4 dark:border-white/[0.07]">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className={`${RH_BTN_PRIMARY} w-full`}
              >
                Confirmer ({selectedCount})
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
