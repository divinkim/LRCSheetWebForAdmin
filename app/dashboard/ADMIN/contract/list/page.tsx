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
    faFileContract,
    faFileDownload,
    faSpinner,
    faPlus,
    faLayerGroup,
    faBuilding,
} from "@fortawesome/free-solid-svg-icons";
import Swal from "sweetalert2";

import { providers } from "@/index";
import { useToast } from "@/components/toast";
import { Contract, ContractsResponseDto } from "@/types/global";
import {
    RHHero,
    RHAsideStat,
    RHSectionTitle,
    RHStatCard,
    RHPill,
    RHEmptyState,
    RHPagination,
    RHActionButton,
    RH_PAGE,
    RH_CONTAINER,
    RH_CARD,
    RH_SEARCH_BASE,
    RH_TABLE,
    RH_TABLE_HEAD,
    RH_TH,
    RH_TABLE_ROW,
    RH_TD,
    RH_SKELETON,
    RH_BTN_PRIMARY,
    RH_BTN_SECONDARY,
} from "@/app/dashboard/ADMIN/_ui";
import { REQUIRED_ADMIN_ROLES } from "@/index";

type ContractStatus = "ACTIVE" | "INACTIVE";

function StatusBadge({
    status,
    onClick,
    loading = false,
}: {
    status?: string;
    onClick?: () => void;
    loading?: boolean;
}) {
    const isActive = status?.toUpperCase() === "ACTIVE";

    return (
        <button
            type="button"
            onClick={onClick}
            disabled={loading}
            title="Cliquer pour modifier le statut"
            className="inline-flex items-center rounded-full outline-none transition-all disabled:cursor-wait disabled:opacity-60 focus-visible:ring-4 focus-visible:ring-[#359ADE]/15"
        >
            <RHPill tone={isActive ? "emerald" : "rose"} dot={!loading} className="gap-1.5">
                {loading && <FontAwesomeIcon icon={faSpinner} spin className="h-3 w-3" />}
                {isActive ? "En cours" : "Expiré"}
                <FontAwesomeIcon icon={faChevronDown} className="h-2.5 w-2.5 opacity-60" />
            </RHPill>
        </button>
    );
}

export default function ContractList() {
    const router = useRouter();
    const { data: session, status } = useSession();
    const toast = useToast();

    // Configuration & constantes
    const limit = 8;

    // 1. Données de session
    // 2. États locaux
    const [contracts, setContracts] = useState<Contract[]>([]);
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [updatingStatusId, setUpdatingStatusId] = useState<number | null>(null);
    const [hasAdminAccess, setHasAdminAccess] = useState(false)
    // 3. Récupération des contrats
    useEffect(() => {
        async function fetchContracts() {
            if (!session?.user) return;

            const adminRole = String((session?.user as any)?.adminRole);
            const enterpriseId = Number((session?.user as any)?.EnterpriseId);
            const hasAdminAccess = REQUIRED_ADMIN_ROLES.includes(adminRole);

            if (!REQUIRED_ADMIN_ROLES.includes(adminRole)) {
                window.location.href = "/home";
                return;
            }

            try {
                setLoading(true);
                const response = await providers.API.getAll<ContractsResponseDto>(providers.APIUrl, "contracts", null);
                const rawContracts: Contract[] = response.data;

                let filtered: Contract[] = [];

                if (adminRole === REQUIRED_ADMIN_ROLES[0]) {
                    filtered = rawContracts;
                } else if (adminRole === REQUIRED_ADMIN_ROLES[1]) {
                    filtered = rawContracts.filter(
                        (c) => c.Enterprise?.MainEnterpriseId === enterpriseId
                    );
                } else {
                    filtered = rawContracts.filter(
                        (c) => c.EnterpriseId === enterpriseId
                    );
                }

                setContracts(filtered);
                setHasAdminAccess(hasAdminAccess)
            } catch (error) {
                toast.error("Erreur", "Erreur lors de la récupération des contrats");
                console.error("Erreur fetchContracts:", error);
            } finally {
                setLoading(false);
            }
        }

        fetchContracts();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [session]);

    // 4. Filtrage & recherche
    const filteredContracts = useMemo(() => {
        const query = search.trim().toLowerCase();
        if (Array.isArray(contracts)) {
            return contracts?.filter((contract) => {
                return (
                    !query ||
                    contract.ContractType?.title?.toLowerCase().includes(query) ||
                    contract.ContractType?.description?.toLowerCase().includes(query) ||
                    contract.Enterprise?.name?.toLowerCase().includes(query)
                );
            });
        } else {
            return []
        }
    }, [contracts, search]);

    // Pagination
    const maxPage = Math.max(1, Math.ceil(filteredContracts.length / limit));

    const currentData = useMemo(() => {
        const startIdx = (page - 1) * limit;
        return filteredContracts.slice(startIdx, startIdx + limit);
    }, [filteredContracts, page, limit]);

    // Gestionnaires d'événements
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
                        "bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg px-5 py-2.5 shadow-sm transition-colors",
                },
            });
            return;
        }
        action();
    };

    // Export CSV
    const exportToCSV = useCallback(() => {
        const headers = ["ID", "Type de contrat", "Description", "Entreprise", "Date de début", "Date de fin", "Statut"];
        const rows = filteredContracts.map((contract) => [
            contract.id,
            `"${contract.ContractType?.title || ""}"`,
            `"${(contract.ContractType?.description || "").replace(/"/g, '""')}"`,
            `"${contract.Enterprise?.name || ""}"`,
            `"${contract.startDate || ""}"`,
            `"${contract.endDate || ""}"`,
            `"${contract.status || ""}"`,
        ]);

        const csvContent =
            "data:text/csv;charset=utf-8," +
            [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `contrats_export_${new Date().toISOString().slice(0, 10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }, [filteredContracts]);

    // Modification du statut (ACTIVE / INACTIVE)
    const handleChangeStatus = (contract: Contract) => {
        checkAccessAndExecute(async () => {
            const currentStatus: ContractStatus =
                contract.status?.toUpperCase() === "ACTIVE" ? "ACTIVE" : "INACTIVE";

            const result = await Swal.fire({
                title: "Modifier le statut",
                text: contract.ContractType?.title ?? "",
                input: "radio",
                inputOptions: {
                    ACTIVE: "ACTIVE",
                    INACTIVE: "INACTIVE",
                },
                inputValue: currentStatus,
                showCancelButton: true,
                cancelButtonText: "Annuler",
                confirmButtonText: "Enregistrer",
                confirmButtonColor: "#2563eb",
                cancelButtonColor: "#64748b",
                customClass: {
                    popup: "dark:bg-slate-800 dark:text-white rounded-xl border dark:border-slate-700",
                },
            });

            if (!result.isConfirmed || !result.value) return;

            const newStatus = result.value as ContractStatus;
            if (newStatus === currentStatus) return;

            const previousStatus = contract.status;

            try {
                setUpdatingStatusId(contract.id);

                // Mise à jour optimiste
                setContracts((prev) =>
                    prev.map((c) => (c.id === contract.id ? { ...c, status: newStatus } : c))
                );

                await providers.API.update(providers.APIUrl, "contracts", null, {
                    status: newStatus,
                }, contract.id);

                toast.success("Bravo", `Statut modifié : ${newStatus}`);
            } catch (err) {
                // Annulation en cas d'erreur
                setContracts((prev) =>
                    prev.map((c) => (c.id === contract.id ? { ...c, status: previousStatus } : c))
                );
                toast.error("Erreur", err instanceof Error ? err.message : "Impossible de modifier le statut");
            } finally {
                setUpdatingStatusId(null);
            }
        });
    };

    // Suppression d'un contrat
    const handleDeleteContract = (id: number) => {
        checkAccessAndExecute(() => {
            Swal.fire({
                icon: "warning",
                title: "Confirmer la suppression",
                text: "Êtes-vous sûr de vouloir supprimer ce contrat ?",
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
                        await providers.API.delete(providers.APIUrl, "contracts", id, {});
                        toast.success("Bravo", "Contrat supprimé avec succès");
                        setContracts((prev) => prev.filter((c) => c.id !== id));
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
                    label="Gestion des contrats"
                    title="Contrats"
                    description="Gestion centralisée et suivi des contrats."
                    icon={faFileContract}
                    chips={[
                        { label: "Administration", icon: faFileContract },
                        { label: "Contrats", icon: faLayerGroup },
                    ]}
                    aside={
                        <RHAsideStat
                            label="Contrats"
                            value={contracts.length}
                            caption="Enregistrés"
                            icon={faFileContract}
                            loading={loading}
                        />
                    }
                />

                <section className="space-y-4">
                    <RHSectionTitle
                        eyebrow="Vue d'ensemble"
                        title="Statistiques des contrats"
                        subtitle="Suivi des contrats et des entreprises couvertes."
                    />
                    <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        <RHStatCard
                            label="Total contrats"
                            value={contracts.length}
                            icon={faFileContract}
                            tone="blue"
                            loading={loading}
                            caption="Tous statuts"
                        />
                        <RHStatCard
                            label="Entreprises"
                            value={new Set(contracts.map((contract) => contract.Enterprise?.name ?? "-")).size}
                            icon={faBuilding}
                            tone="orange"
                            loading={loading}
                        />
                        <RHStatCard
                            label="Contrats en cours"
                            value={contracts.filter((contract) => contract.status?.toUpperCase() === "ACTIVE").length}
                            icon={faLayerGroup}
                            tone="emerald"
                            loading={loading}
                        />
                    </div>
                </section>

                <section className="min-w-0 space-y-4">
                    <RHSectionTitle
                        eyebrow="Répertoire"
                        title="Liste des contrats"
                        subtitle="Consultez et gérez les contrats enregistrés."
                        aside={
                            <div className="flex items-center gap-2 text-xs text-slate-400">
                                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                                {filteredContracts.length} résultat(s)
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
                                    placeholder="Rechercher par type, description ou entreprise..."
                                    value={search}
                                    onChange={(e) => handleSearchChange(e.target.value)}
                                    className={RH_SEARCH_BASE}
                                />
                            </div>

                            <div className="flex min-w-0 flex-col gap-2 sm:flex-row lg:shrink-0">
                                <button
                                    type="button"
                                    onClick={exportToCSV}
                                    disabled={filteredContracts.length === 0}
                                    className={RH_BTN_SECONDARY}
                                    title="Exporter au format CSV"
                                >
                                    <FontAwesomeIcon icon={faFileDownload} />
                                    <span>Exporter CSV</span>
                                </button>

                                <Link href="/dashboard/ADMIN/contract/new" className={RH_BTN_PRIMARY}>
                                    <FontAwesomeIcon icon={faPlus} />
                                    <span>Ajouter un contrat</span>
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
                                    <th className={`${RH_TH} px-5`}>Type de contrat</th>
                                    <th className={`${RH_TH} px-5`}>Description</th>
                                    <th className={`${RH_TH} px-5`}>Entreprise</th>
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
                                                <div className={`h-4 w-32 ${RH_SKELETON}`} />
                                            </td>
                                            <td className={RH_TD}>
                                                <div className={`h-4 w-48 ${RH_SKELETON}`} />
                                            </td>
                                            <td className={RH_TD}>
                                                <div className="flex items-center gap-3">
                                                    <div className={`h-8 w-8 rounded-lg ${RH_SKELETON}`} />
                                                    <div className={`h-4 w-24 ${RH_SKELETON}`} />
                                                </div>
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
                                    currentData.map((contract) => (
                                        <tr key={contract.id} className={RH_TABLE_ROW}>
                                            <td className={`${RH_TD} whitespace-nowrap font-semibold text-slate-900 dark:text-slate-100`}>
                                                {contract.ContractType?.title ?? ""}
                                            </td>

                                            <td className={`${RH_TD} text-slate-600 dark:text-slate-400`}>
                                                {contract.ContractType?.description
                                                    ? `${contract.ContractType.description.slice(0, 30)}...`
                                                    : "-"}
                                            </td>

                                            <td className={`${RH_TD} whitespace-nowrap text-slate-600 dark:text-slate-400`}>
                                                <div className="flex items-center gap-3">
                                                    {contract.Enterprise?.logo && (
                                                        <img
                                                            src={`${providers.ImageUrl}/${contract.Enterprise.logo}`}
                                                            alt={`Logo ${contract.Enterprise?.name ?? ""}`}
                                                            width={32}
                                                            height={32}
                                                            className="h-8 w-8 rounded-lg border border-slate-200 bg-white object-contain p-0.5 dark:border-white/10"
                                                        />
                                                    )}
                                                    <span>{contract.Enterprise?.name ?? "-"}</span>
                                                </div>
                                            </td>

                                            <td className={`${RH_TD} whitespace-nowrap text-slate-600 dark:text-slate-400`}>
                                                {contract.startDate
                                                    ? new Date(contract.startDate).toLocaleDateString("fr-FR")
                                                    : "-"}
                                            </td>

                                            <td className={`${RH_TD} whitespace-nowrap text-slate-600 dark:text-slate-400`}>
                                                {contract.endDate
                                                    ? new Date(contract.endDate).toLocaleDateString("fr-FR")
                                                    : "-"}
                                            </td>

                                            <td className={`${RH_TD} whitespace-nowrap`}>
                                                <StatusBadge
                                                    status={contract.status}
                                                    loading={updatingStatusId === contract.id}
                                                    onClick={() => handleChangeStatus(contract)}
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
                                                                router.push(`/dashboard/ADMIN/contract/edit/${contract.id}`);
                                                            })
                                                        }
                                                    />

                                                    <RHActionButton
                                                        icon={faTrashAlt}
                                                        title="Supprimer"
                                                        tone="rose"
                                                        onClick={() => handleDeleteContract(contract.id)}
                                                    />
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <RHEmptyState
                                        icon={faFileContract}
                                        title="Aucun contrat trouvé."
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
                        total={filteredContracts.length}
                        from={filteredContracts.length === 0 ? 0 : (page - 1) * limit + 1}
                        to={Math.min(page * limit, filteredContracts.length)}
                        onPageChange={setPage}
                    />
                </div>
            </div>
        </main>
    );
}
