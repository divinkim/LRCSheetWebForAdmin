"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faSearch,
    faTrashAlt,
    faPen,
    faTags,
    faFileDownload,
    faPlus,
    faBuilding,
    faLayerGroup,
} from "@fortawesome/free-solid-svg-icons";
import Swal from "sweetalert2";

import { providers } from "@/index";
import { useToast } from "@/components/toast";
import { LeaveTypeListDto, LeaveTypeListsResponseDto } from "@/types/global";
import {
    RHHero,
    RHAsideStat,
    RHSectionTitle,
    RHStatCard,
    RH_CARD,
    RH_PAGE,
    RH_CONTAINER,
    RH_SEARCH_BASE,
    RH_TABLE,
    RH_TABLE_HEAD,
    RH_TH,
    RH_TABLE_ROW,
    RH_TD,
    RH_SKELETON,
    RHEmptyState,
    RHPagination,
    RHActionButton,
    RH_BTN_PRIMARY,
    RH_BTN_SECONDARY,
} from "@/app/dashboard/RH/_ui";

const REQUIRED_ADMIN_ROLES = ["Super_Admin_Platform", "Super_Admin_Enterprise", "Enterprise_Admin"];

/** Nom d'affichage de l'entreprise (EnterpriseDto : adaptez le champ si besoin) */
function getEnterpriseName(leaveType: LeaveTypeListDto): string {
    const e = leaveType.Enterprise as any;
    return e?.name ?? e?.title ?? (leaveType.EnterpriseId ? `#${leaveType.EnterpriseId}` : "-");
}

export default function LeaveTypeList() {
    const router = useRouter();
    const { data: session, status: sessionStatus } = useSession();
    const toast = useToast();

    const limit = 8;

    const [leaveTypes, setLeaveTypes] = useState<LeaveTypeListDto[]>([]);
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [hasAdminAccess, setHasAdminAccess] = useState(false);

    // Récupération des types de congé
    useEffect(() => {
        if (sessionStatus === "loading") return;

        async function fetchLeaveTypes() {
            const adminRole = String((session?.user as any)?.adminRole);
            const enterpriseId = Number((session?.user as any)?.EnterpriseId);
            const isAdmin = REQUIRED_ADMIN_ROLES.includes(adminRole);

            if (!isAdmin) {
                window.location.href = "/home";
                return;
            }

            try {
                setLoading(true);
                const response = await providers.API.getAll<LeaveTypeListsResponseDto>(
                    providers.APIUrl,
                    "leave-types",
                    null
                );
                const rawLeaveTypes: LeaveTypeListDto[] = Array.isArray(response.data) ? response.data : [];

                let filtered: LeaveTypeListDto[] = [];

                if (adminRole === "Super_Admin_Platform" || adminRole === "Super_Admin_Enterprise") {
                    filtered = rawLeaveTypes;
                } else if (adminRole === "Enterprise_Admin") {
                    filtered = rawLeaveTypes.filter((t) => Number(t.EnterpriseId) === enterpriseId);
                }

                setLeaveTypes(filtered);
                setHasAdminAccess(isAdmin);
            } catch (error) {
                toast.error("Erreur", "Erreur lors de la récupération des types de congé");
                console.error("Erreur fetchLeaveTypes:", error);
            } finally {
                setLoading(false);
            }
        }

        fetchLeaveTypes();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [session, sessionStatus]);

    // Filtrage & recherche
    const filteredLeaveTypes = useMemo(() => {
        const query = search.trim().toLowerCase();
        if (!query) return leaveTypes;

        return leaveTypes.filter(
            (t) =>
                t.title?.toLowerCase().includes(query) ||
                t.description?.toLowerCase().includes(query) ||
                getEnterpriseName(t).toLowerCase().includes(query)
        );
    }, [leaveTypes, search]);

    // Pagination
    const maxPage = Math.max(1, Math.ceil(filteredLeaveTypes.length / limit));

    // Évite de rester sur une page inexistante (après suppression, par exemple)
    useEffect(() => {
        if (page > maxPage) setPage(maxPage);
    }, [page, maxPage]);

    const currentData = useMemo(() => {
        const startIdx = (page - 1) * limit;
        return filteredLeaveTypes.slice(startIdx, startIdx + limit);
    }, [filteredLeaveTypes, page]);

    const handleSearchChange = (value: string) => {
        setSearch(value);
        setPage(1);
    };

    const checkAccessAndExecute = (action: () => void) => {
        if (!hasAdminAccess) {
            Swal.fire({
                icon: "warning",
                title: "Accès restreint",
                text: "Vous n'avez pas les droits nécessaires pour effectuer cette action.",
                customClass: {
                    confirmButton:
                        "rounded-xl bg-[#359ADE] px-5 py-2.5 font-medium text-white shadow-sm transition-colors hover:bg-[#2387c8]",
                },
            });
            return;
        }
        action();
    };

    // Export CSV
    const exportToCSV = useCallback(() => {
        const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
        const headers = ["ID", "Titre", "Description", "Entreprise"];
        const rows = filteredLeaveTypes.map((t) => [
            t.id,
            esc(t.title),
            esc(t.description),
            esc(getEnterpriseName(t)),
        ]);

        const csvContent =
            "data:text/csv;charset=utf-8,\uFEFF" +
            [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
        const link = document.createElement("a");
        link.setAttribute("href", encodeURI(csvContent));
        link.setAttribute("download", `types_conges_export_${new Date().toISOString().slice(0, 10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }, [filteredLeaveTypes]);

    // Suppression d'un type de congé
    const handleDeleteLeaveType = (id: number) => {
        checkAccessAndExecute(() => {
            Swal.fire({
                icon: "warning",
                title: "Confirmer la suppression",
                text: "Êtes-vous sûr de vouloir supprimer ce type de congé ?",
                showCancelButton: true,
                cancelButtonText: "Annuler",
                confirmButtonText: "Oui, supprimer",
                confirmButtonColor: "#ef4444",
                cancelButtonColor: "#64748b",
                customClass: {
                    popup: "dark:bg-slate-800 dark:text-white rounded-xl border dark:border-slate-700",
                },
            }).then(async (confirmed) => {
                if (confirmed.isConfirmed) {
                    try {
                        await providers.API.delete(providers.APIUrl, "leave-types", id, {});
                        toast.success("Bravo", "Type de congé supprimé avec succès");
                        setLeaveTypes((prev) => prev.filter((t) => t.id !== id));
                    } catch (err) {
                        toast.error("Erreur", err instanceof Error ? err.message : "Erreur réseau");
                    }
                }
            });
        });
    };

    return (
        <main className={RH_PAGE}>
            <div
                aria-hidden
                className="pointer-events-none absolute -right-32 -top-40 h-[420px] w-[420px] rounded-full bg-[#359ADE]/[0.06] blur-[110px]"
            />
            <div className={RH_CONTAINER}>
                <RHHero
                    label="Gestion des congés"
                    title="Types de congé"
                    description="Gestion des catégories de congé disponibles pour vos employés."
                    icon={faTags}
                    chips={[
                        { label: "Ressources humaines", icon: faTags },
                        { label: "Catégories", icon: faLayerGroup },
                    ]}
                    aside={
                        <RHAsideStat
                            label="Types"
                            value={leaveTypes.length}
                            caption="Enregistrés"
                            icon={faTags}
                            loading={loading}
                        />
                    }
                />

                <section className="space-y-4">
                    <RHSectionTitle
                        eyebrow="Vue d'ensemble"
                        title="Statistiques des types de congé"
                        subtitle="Suivi des catégories et des entreprises couvertes."
                    />
                    <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        <RHStatCard
                            label="Total types"
                            value={leaveTypes.length}
                            icon={faTags}
                            tone="blue"
                            loading={loading}
                            caption="Toutes catégories"
                        />
                        <RHStatCard
                            label="Entreprises"
                            value={new Set(leaveTypes.map((leaveType) => getEnterpriseName(leaveType))).size}
                            icon={faBuilding}
                            tone="orange"
                            loading={loading}
                        />
                        <RHStatCard
                            label="Résultats affichés"
                            value={filteredLeaveTypes.length}
                            icon={faLayerGroup}
                            tone="emerald"
                            loading={loading}
                        />
                    </div>
                </section>

                <section className="min-w-0 space-y-4">
                    <RHSectionTitle
                        eyebrow="Répertoire"
                        title="Liste des types de congé"
                        subtitle="Consultez et gérez les catégories de congé enregistrées."
                        aside={
                            <div className="flex items-center gap-2 text-xs text-slate-400">
                                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                                {filteredLeaveTypes.length} résultat(s)
                            </div>
                        }
                    />

                    <div className={`${RH_CARD} min-w-0 p-3 sm:p-4`}>
                        <div className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                            <div className="relative min-w-0 flex-1">
                                <FontAwesomeIcon
                                    icon={faSearch}
                                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400"
                                />
                                <input
                                    type="text"
                                    placeholder="Rechercher par titre, description ou entreprise..."
                                    value={search}
                                    onChange={(e) => handleSearchChange(e.target.value)}
                                    className={RH_SEARCH_BASE}
                                />
                            </div>

                            <div className="flex min-w-0 flex-col gap-2 sm:flex-row lg:shrink-0">
                                <button
                                    type="button"
                                    onClick={exportToCSV}
                                    disabled={filteredLeaveTypes.length === 0}
                                    className={RH_BTN_SECONDARY}
                                    title="Exporter au format CSV"
                                >
                                    <FontAwesomeIcon icon={faFileDownload} />
                                    <span>Exporter CSV</span>
                                </button>

                                <Link href="/dashboard/RH/leave-type/new" className={RH_BTN_PRIMARY}>
                                    <FontAwesomeIcon icon={faPlus} />
                                    <span>Ajouter un type</span>
                                </Link>
                            </div>
                        </div>
                    </div>
                </section>

                <div className={`${RH_CARD} min-w-0 overflow-hidden`}>
                    <div className="w-full min-w-0 max-w-full overflow-x-auto">
                        <table className={RH_TABLE}>
                            <thead className={RH_TABLE_HEAD}>
                                <tr>
                                    <th className={`${RH_TH} px-5`}>Titre</th>
                                    <th className={`${RH_TH} px-5`}>Description</th>
                                    <th className={`${RH_TH} px-5`}>Entreprise</th>
                                    <th className={`${RH_TH} px-5 text-right`}>Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {loading ? (
                                    Array.from({ length: limit }).map((_, index) => (
                                        <tr key={index} className="animate-pulse">
                                            <td className={RH_TD}>
                                                <div className={`h-4 w-28 ${RH_SKELETON}`} />
                                            </td>
                                            <td className={RH_TD}>
                                                <div className={`h-4 w-64 ${RH_SKELETON}`} />
                                            </td>
                                            <td className={RH_TD}>
                                                <div className={`h-4 w-28 ${RH_SKELETON}`} />
                                            </td>
                                            <td className={RH_TD}>
                                                <div className="flex items-center gap-2">
                                                    <div className={`h-8 w-8 rounded-lg ${RH_SKELETON}`} />
                                                    <div className={`h-8 w-8 rounded-lg ${RH_SKELETON}`} />
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                ) : currentData.length > 0 ? (
                                    currentData.map((leaveType) => (
                                        <tr key={leaveType.id} className={RH_TABLE_ROW}>
                                            <td className={`${RH_TD} whitespace-nowrap font-semibold text-slate-900 dark:text-slate-100`}>
                                                {leaveType.title}
                                            </td>

                                            <td className={`${RH_TD} text-slate-600 dark:text-slate-400`}>
                                                <div
                                                    className="max-w-[360px] truncate"
                                                    title={leaveType.description || undefined}
                                                >
                                                    {leaveType.description || "-"}
                                                </div>
                                            </td>

                                            <td className={`${RH_TD} whitespace-nowrap text-slate-600 dark:text-slate-400`}>
                                                {getEnterpriseName(leaveType)}
                                            </td>

                                            <td className={RH_TD}>
                                                <div className="flex items-center justify-end gap-1">
                                                    <RHActionButton
                                                        icon={faPen}
                                                        title="Modifier"
                                                        tone="orange"
                                                        onClick={() =>
                                                            checkAccessAndExecute(() => {
                                                                router.push(`/dashboard/RH/leave-type/edit/${leaveType.id}`);
                                                            })
                                                        }
                                                    />

                                                    <RHActionButton
                                                        icon={faTrashAlt}
                                                        title="Supprimer"
                                                        tone="rose"
                                                        onClick={() => handleDeleteLeaveType(leaveType.id)}
                                                    />
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <RHEmptyState
                                        icon={faTags}
                                        title="Aucun type de congé trouvé"
                                        description="Aucun résultat ne correspond à votre recherche."
                                        colSpan={4}
                                    />
                                )}
                            </tbody>
                        </table>
                    </div>

                    <RHPagination
                        page={page}
                        maxPage={maxPage}
                        total={filteredLeaveTypes.length}
                        from={filteredLeaveTypes.length === 0 ? 0 : (page - 1) * limit + 1}
                        to={Math.min(page * limit, filteredLeaveTypes.length)}
                        onPageChange={setPage}
                    />
                </div>
            </div>
        </main>
    );
}
