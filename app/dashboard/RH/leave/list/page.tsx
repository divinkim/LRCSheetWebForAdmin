"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faSearch,
    faChevronDown,
    faTrashAlt,
    faPen,
    faCalendarDays,
    faFileDownload,
    faSpinner,
    faPlus,
    faClipboardList,
    faCircleCheck,
    faHourglassHalf,
} from "@fortawesome/free-solid-svg-icons";
import Swal from "sweetalert2";

import { providers } from "@/index";
import { useToast } from "@/components/toast";
import { LeaveListDto, LeaveListsResponseDto } from "@/types/global";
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

const REQUIRED_ADMIN_ROLES = ["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE", "ENTERPRISE_AMIN"];

// Adaptez ces valeurs à votre type `Status` si elles diffèrent
type LeaveStatus = "PENDING" | "APPROVED" | "REJECTED";

const STATUS_CONFIG: Record<LeaveStatus, { label: string; dot: string; classes: string }> = {
    PENDING: {
        label: "En attente",
        dot: "bg-amber-500",
        classes:
            "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100 focus-visible:ring-amber-500/20 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900 dark:hover:bg-amber-950/70",
    },
    APPROVED: {
        label: "Approuvé",
        dot: "bg-emerald-500",
        classes:
            "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 focus-visible:ring-emerald-500/20 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900 dark:hover:bg-emerald-950/70",
    },
    REJECTED: {
        label: "Refusé",
        dot: "bg-rose-500",
        classes:
            "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100 focus-visible:ring-rose-500/20 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-900 dark:hover:bg-rose-950/70",
    },
};

function normalizeStatus(status?: string | null): LeaveStatus {
    const s = String(status ?? "").toUpperCase();
    return s === "APPROVED" || s === "REJECTED" ? s : "PENDING";
}

function formatDate(value?: string | null) {
    if (!value) return "-";
    const d = new Date(value);
    return isNaN(d.getTime()) ? "-" : d.toLocaleDateString("fr-FR");
}

/* -------------------------------------------------------------------------- */
/*  Badge de statut (cliquable pour modifier)                                 */
/* -------------------------------------------------------------------------- */
function StatusBadge({
    status,
    onClick,
    loading = false,
}: {
    status?: string;
    onClick?: () => void;
    loading?: boolean;
}) {
    const cfg = STATUS_CONFIG[normalizeStatus(status)];

    return (
        <button
            type="button"
            onClick={onClick}
            disabled={loading}
            title="Cliquer pour modifier le statut"
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold border transition-all disabled:opacity-60 disabled:cursor-wait focus:outline-none focus-visible:ring-4 ${cfg.classes}`}
        >
            {loading ? (
                <FontAwesomeIcon icon={faSpinner} spin className="h-3 w-3" />
            ) : (
                <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
            )}
            {cfg.label}
            <FontAwesomeIcon icon={faChevronDown} className="h-2.5 w-2.5 opacity-60" />
        </button>
    );
}

export default function LeaveList() {
    const router = useRouter();
    const { data: session, status: sessionStatus } = useSession();
    const toast = useToast();

    const limit = 8;

    const [leaves, setLeaves] = useState<LeaveListDto[]>([]);
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [updatingStatusId, setUpdatingStatusId] = useState<number | null>(null);
    const [hasAdminAccess, setHasAdminAccess] = useState(false);

    // Récupération des congés
    useEffect(() => {
        if (sessionStatus === "loading") return;

        async function fetchLeaves() {
            const adminRole = String((session?.user as any)?.adminRole);
            const enterpriseId = Number((session?.user as any)?.EnterpriseId);
            const isAdmin = REQUIRED_ADMIN_ROLES.includes(adminRole);

            if (!isAdmin) {
                window.location.href = "/home";
                return;
            }

            try {
                setLoading(true);
                const response = await providers.API.getAll<LeaveListsResponseDto>(providers.APIUrl, "leaves", null);
                const rawLeaves: LeaveListDto[] = Array.isArray(response.data) ? response.data : [];

                let filtered: LeaveListDto[] = [];

                if (adminRole === "SUPER_ADMIN_PLATFORM" || adminRole === "SUPER_ADMIN_ENTERPRISE") {
                    filtered = rawLeaves;
                } else if (adminRole === "ENTERPRISE_AMIN") {
                    // EnterpriseId n'est pas dans le type : il passe par l'index signature
                    filtered = rawLeaves.filter((l) => Number(l.EnterpriseId) === enterpriseId);
                }

                setLeaves(filtered);
                setHasAdminAccess(isAdmin);
            } catch (error) {
                toast.error("Erreur", "Erreur lors de la récupération des congés");
                console.error("Erreur fetchLeaves:", error);
            } finally {
                setLoading(false);
            }
        }

        fetchLeaves();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [session, sessionStatus]);

    // Filtrage & recherche
    const filteredLeaves = useMemo(() => {
        const query = search.trim().toLowerCase();
        if (!query) return leaves;

        return leaves.filter((leave) => {
            const statusLabel = STATUS_CONFIG[normalizeStatus(leave.status)].label.toLowerCase();
            return (
                leave.reason?.toLowerCase().includes(query) ||
                leave.rejectedReason?.toLowerCase().includes(query) ||
                statusLabel.includes(query) ||
                String(leave.UserId).includes(query) ||
                String(leave.LeaveTypeId).includes(query)
            );
        });
    }, [leaves, search]);

    // Pagination
    const maxPage = Math.max(1, Math.ceil(filteredLeaves.length / limit));

    // Évite de rester sur une page inexistante (après suppression, par exemple)
    useEffect(() => {
        if (page > maxPage) setPage(maxPage);
    }, [page, maxPage]);

    const currentData = useMemo(() => {
        const startIdx = (page - 1) * limit;
        return filteredLeaves.slice(startIdx, startIdx + limit);
    }, [filteredLeaves, page]);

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
        const headers = [
            "ID",
            "Employé (ID)",
            "Type de congé (ID)",
            "Motif",
            "Date de début",
            "Date de fin",
            "Statut",
            "Motif du refus",
        ];
        const rows = filteredLeaves.map((leave) => [
            leave.id,
            esc(leave.UserId),
            esc(leave.LeaveTypeId),
            esc(leave.reason),
            esc(leave.startDate),
            esc(leave.endDate),
            esc(leave.status),
            esc(leave.rejectedReason),
        ]);

        const csvContent =
            "data:text/csv;charset=utf-8,\uFEFF" +
            [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
        const link = document.createElement("a");
        link.setAttribute("href", encodeURI(csvContent));
        link.setAttribute("download", `conges_export_${new Date().toISOString().slice(0, 10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }, [filteredLeaves]);

    function buildLeaveNotification(
        leave: LeaveListDto,
        newStatus: LeaveStatus,
        rejectedReason?: string | null
    ): { title: string; content: string } | null {
        const period = `du ${formatDate(leave.startDate)} au ${formatDate(leave.endDate)}`;
        switch (newStatus) {
            case "APPROVED":
                return {
                    title: "Demande de congé approuvée",
                    content: `Votre demande de congé ${period} a été approuvée.`,
                };
            case "REJECTED":
                return {
                    title: "Demande de congé refusée",
                    content: `Votre demande de congé ${period} a été refusée. Motif : ${rejectedReason}.`,
                };
            default:
                // PENDING : pas de notification
                return null;
        }
    }

    // Modification du statut (PENDING / APPROVED / REJECTED)
    const handleChangeStatus = (leave: LeaveListDto) => {
        checkAccessAndExecute(async () => {
            const currentStatus = normalizeStatus(leave.status);

            const result = await Swal.fire({
                title: "Modifier le statut",
                text: `Demande de congé #${leave.id}`,
                input: "radio",
                inputOptions: {
                    PENDING: STATUS_CONFIG.PENDING.label,
                    APPROVED: STATUS_CONFIG.APPROVED.label,
                    REJECTED: STATUS_CONFIG.REJECTED.label,
                },
                inputValue: currentStatus,
                showCancelButton: true,
                cancelButtonText: "Annuler",
                confirmButtonText: "Enregistrer",
                confirmButtonColor: "#359ADE",
                cancelButtonColor: "#64748b",
                customClass: {
                    popup: "dark:bg-slate-800 dark:text-white rounded-xl border dark:border-slate-700",
                },
            });

            if (!result.isConfirmed || !result.value) return;

            const newStatus = result.value as LeaveStatus;
            if (newStatus === currentStatus) return;

            // Un refus doit être justifié
            let rejectedReason: string | null = null;
            if (newStatus === "REJECTED") {
                const reasonResult = await Swal.fire({
                    title: "Motif du refus",
                    input: "textarea",
                    inputValue: leave.rejectedReason ?? "",
                    inputPlaceholder: "Expliquez pourquoi cette demande est refusée...",
                    showCancelButton: true,
                    cancelButtonText: "Annuler",
                    confirmButtonText: "Confirmer le refus",
                    confirmButtonColor: "#ef4444",
                    cancelButtonColor: "#64748b",
                    inputValidator: (value) => (!value?.trim() ? "Le motif du refus est obligatoire" : null),
                    customClass: {
                        popup: "dark:bg-slate-800 dark:text-white rounded-xl border dark:border-slate-700",
                    },
                });
                if (!reasonResult.isConfirmed) return;
                rejectedReason = String(reasonResult.value).trim();
            }

            const previous = { status: leave.status, rejectedReason: leave.rejectedReason };

            try {
                setUpdatingStatusId(leave.id);

                // Mise à jour optimiste
                setLeaves((prev) =>
                    prev.map((l) =>
                        l.id === leave.id ? { ...l, status: newStatus, rejectedReason } : l
                    )
                );

                await providers.API.update(
                    providers.APIUrl,
                    "leaves",
                    null,
                    { status: newStatus, rejectedReason },
                    leave.id
                );
            } catch (err) {
                // Annulation si la mise à jour échoue
                setLeaves((prev) => prev.map((l) => (l.id === leave.id ? { ...l, ...previous } : l)));
                toast.error("Erreur", err instanceof Error ? err.message : "Impossible de modifier le statut");
                setUpdatingStatusId(null);
                return;
            }

            // Notification : séparée pour ne pas annuler le statut si elle échoue
            const notification = buildLeaveNotification(leave, newStatus, rejectedReason);
            if (notification) {
                try {
                    await providers.API.post(providers.APIUrl, "notification-push", null, {
                        senderId: "40",
                        receiverId: String(leave.UserId),
                        messagingType: "leave",
                        title: notification.title,
                        content: notification.content,
                    });
                } catch (notifErr) {
                    console.error("Erreur notification-push:", notifErr);
                    toast.error("Attention", "Statut modifié, mais la notification n'a pas pu être envoyée");
                    setUpdatingStatusId(null);
                    return;
                }
            }

            toast.success("Bravo", `Statut modifié : ${STATUS_CONFIG[newStatus].label}`);
            setUpdatingStatusId(null);
        });
    };

    // Suppression d'une demande de congé
    const handleDeleteLeave = (id: number) => {
        checkAccessAndExecute(() => {
            Swal.fire({
                icon: "warning",
                title: "Confirmer la suppression",
                text: "Êtes-vous sûr de vouloir supprimer cette demande de congé ?",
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
                        await providers.API.delete(providers.APIUrl, "leaves", id, {});
                        toast.success("Bravo", "Demande de congé supprimée avec succès");
                        setLeaves((prev) => prev.filter((l) => l.id !== id));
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
                    title="Demandes de congé"
                    description="Suivi et validation des demandes de congé de vos collaborateurs."
                    icon={faCalendarDays}
                    chips={[
                        { label: "Ressources humaines", icon: faCalendarDays },
                        { label: "Validation", icon: faCircleCheck },
                    ]}
                    aside={
                        <RHAsideStat
                            label="Demandes"
                            value={leaves.length}
                            caption="Enregistrées"
                            icon={faCalendarDays}
                            loading={loading}
                        />
                    }
                />

                <section className="space-y-4">
                    <RHSectionTitle
                        eyebrow="Vue d'ensemble"
                        title="Statistiques des congés"
                        subtitle="Répartition des demandes enregistrées par statut."
                    />
                    <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        <RHStatCard
                            label="Total demandes"
                            value={leaves.length}
                            icon={faClipboardList}
                            tone="blue"
                            loading={loading}
                            caption="Toutes périodes"
                        />
                        <RHStatCard
                            label="En attente"
                            value={leaves.filter((leave) => normalizeStatus(leave.status) === "PENDING").length}
                            icon={faHourglassHalf}
                            tone="orange"
                            loading={loading}
                        />
                        <RHStatCard
                            label="Approuvées"
                            value={leaves.filter((leave) => normalizeStatus(leave.status) === "APPROVED").length}
                            icon={faCircleCheck}
                            tone="emerald"
                            loading={loading}
                        />
                    </div>
                </section>

                <section className="min-w-0 space-y-4">
                    <RHSectionTitle
                        eyebrow="Répertoire"
                        title="Liste des demandes"
                        subtitle="Consultez et gérez les demandes de congé enregistrées."
                        aside={
                            <div className="flex items-center gap-2 text-xs text-slate-400">
                                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                                {filteredLeaves.length} résultat(s)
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
                                    placeholder="Rechercher par motif, statut ou employé..."
                                    value={search}
                                    onChange={(e) => handleSearchChange(e.target.value)}
                                    className={RH_SEARCH_BASE}
                                />
                            </div>

                            <div className="flex min-w-0 flex-col gap-2 sm:flex-row lg:shrink-0">
                                <button
                                    type="button"
                                    onClick={exportToCSV}
                                    disabled={filteredLeaves.length === 0}
                                    className={RH_BTN_SECONDARY}
                                    title="Exporter au format CSV"
                                >
                                    <FontAwesomeIcon icon={faFileDownload} />
                                    <span>Exporter CSV</span>
                                </button>

                                <Link href="/dashboard/RH/leave/new" className={RH_BTN_PRIMARY}>
                                    <FontAwesomeIcon icon={faPlus} />
                                    <span>Ajouter un congé</span>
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
                                    <th className={`${RH_TH} px-5`}>Employé</th>
                                    <th className={`${RH_TH} px-5`}>Type de congé</th>
                                    <th className={`${RH_TH} px-5`}>Motif</th>
                                    <th className={`${RH_TH} px-5`}>Date de début</th>
                                    <th className={`${RH_TH} px-5`}>Date de fin</th>
                                    <th className={`${RH_TH} px-5`}>Statut</th>
                                    <th className={`${RH_TH} px-5 text-right`}>Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {loading ? (
                                    Array.from({ length: limit }).map((_, index) => (
                                        <tr key={index} className="animate-pulse">
                                            <td className={RH_TD}>
                                                <div className={`h-4 w-20 ${RH_SKELETON}`} />
                                            </td>
                                            <td className={RH_TD}>
                                                <div className={`h-4 w-24 ${RH_SKELETON}`} />
                                            </td>
                                            <td className={RH_TD}>
                                                <div className={`h-4 w-48 ${RH_SKELETON}`} />
                                            </td>
                                            <td className={RH_TD}>
                                                <div className={`h-4 w-20 ${RH_SKELETON}`} />
                                            </td>
                                            <td className={RH_TD}>
                                                <div className={`h-4 w-20 ${RH_SKELETON}`} />
                                            </td>
                                            <td className={RH_TD}>
                                                <div className={`h-6 w-24 rounded-full ${RH_SKELETON}`} />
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
                                    currentData.map((leave) => (
                                        <tr key={leave.id} className={RH_TABLE_ROW}>
                                            <td className={`${RH_TD} whitespace-nowrap font-semibold text-slate-900 dark:text-slate-100`}>
                                                {leave.User?.firstname ?? ""} {leave.User?.lastname ?? ""}
                                            </td>

                                            <td className={`${RH_TD} whitespace-nowrap text-slate-600 dark:text-slate-400`}>
                                                {leave.LeaveType.title}
                                            </td>

                                            <td className={`${RH_TD} text-slate-600 dark:text-slate-400`}>
                                                <div
                                                    className="max-w-[260px] truncate"
                                                    title={leave.reason || undefined}
                                                >
                                                    {leave.reason || "-"}
                                                </div>
                                                {normalizeStatus(leave.status) === "REJECTED" && leave.rejectedReason && (
                                                    <div
                                                        className="mt-0.5 max-w-[260px] truncate text-xs text-rose-600 dark:text-rose-400"
                                                        title={leave.rejectedReason}
                                                    >
                                                        Refus : {leave.rejectedReason}
                                                    </div>
                                                )}
                                            </td>

                                            <td className={`${RH_TD} whitespace-nowrap text-slate-600 dark:text-slate-400`}>
                                                {formatDate(leave.startDate)}
                                            </td>

                                            <td className={`${RH_TD} whitespace-nowrap text-slate-600 dark:text-slate-400`}>
                                                {formatDate(leave.endDate)}
                                            </td>

                                            <td className={`${RH_TD} whitespace-nowrap`}>
                                                <StatusBadge
                                                    status={leave.status}
                                                    loading={updatingStatusId === leave.id}
                                                    onClick={() => handleChangeStatus(leave)}
                                                />
                                            </td>

                                            <td className={RH_TD}>
                                                <div className="flex items-center justify-end gap-1">
                                                    <RHActionButton
                                                        icon={faPen}
                                                        title="Modifier"
                                                        tone="orange"
                                                        onClick={() =>
                                                            checkAccessAndExecute(() => {
                                                                router.push(`/dashboard/RH/leave/edit/${leave.id}`);
                                                            })
                                                        }
                                                    />

                                                    <RHActionButton
                                                        icon={faTrashAlt}
                                                        title="Supprimer"
                                                        tone="rose"
                                                        onClick={() => handleDeleteLeave(leave.id)}
                                                    />
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <RHEmptyState
                                        icon={faCalendarDays}
                                        title="Aucune demande de congé trouvée"
                                        description="Aucun résultat ne correspond à votre recherche."
                                        colSpan={7}
                                    />
                                )}
                            </tbody>
                        </table>
                    </div>

                    <RHPagination
                        page={page}
                        maxPage={maxPage}
                        total={filteredLeaves.length}
                        from={filteredLeaves.length === 0 ? 0 : (page - 1) * limit + 1}
                        to={Math.min(page * limit, filteredLeaves.length)}
                        onPageChange={setPage}
                    />
                </div>
            </div>
        </main>
    );
}
