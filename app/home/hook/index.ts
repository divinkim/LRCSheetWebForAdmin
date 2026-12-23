"use client";

import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import {
  faBoxOpen,
  faBuilding,
  faCalendarCheck,
  faCartShopping,
  faFileCircleCheck,
  faHandHoldingDollar,
  faHandshake,
  faTriangleExclamation,
  faUsers,
} from "@fortawesome/free-solid-svg-icons";
import { providers } from "@/index";
import {
  AttendanceListDto,
  AttendancesResponseDto,
  CrmContactsResponseDto,
  Enterprise,
  EnterprisesResponseDto,
  LeaveListsResponseDto,
  SalesOrdersResponseDto,
  StockProductsResponseDto,
  User,
  UsersResponseDto,
} from "@/types/global";

type Data = {
  usersArray: User[];
  enterprisesArray: Enterprise[];
};

export type StatCard = {
  icon: any;
  backgroundColor: string;
  path: string;
  title: string;
  value: number;
  hint?: string;
  series?: number[];
};

export default function HomeComponent() {
  const { data: session } = useSession();
  const [attendances, setAttendances] = useState<AttendanceListDto[]>([]);
  const [enterprise, setEnterprise] = useState({
    subscriptionStatus: "",
    subscriptionType: "",
  });
  const [loader, setLoader] = useState(true);
  const [ordersCount, setOrdersCount] = useState(0);
  const [ordersAmount, setOrdersAmount] = useState(0);
  const [productsCount, setProductsCount] = useState(0);
  const [lowStockCount, setLowStockCount] = useState(0);
  const [contactsCount, setContactsCount] = useState(0);
  const [pendingLeavesCount, setPendingLeavesCount] = useState(0);
  const [todayPresencesCount, setTodayPresencesCount] = useState(0);
  const [series, setSeries] = useState<Record<string, number[]>>({});
  const monthValue = new Date().getMonth();

  const [data, setData] = useState<Data>({
    usersArray: [],
    enterprisesArray: [],
  });

  function getTotalAttendanceDeductions(attendances: AttendanceListDto[]) {
    let totalLates: number = 0;
    let totalAbsences: number = 0;

    for (const attendance of attendances) {
      const status = attendance.status;
      const minutes = attendance.arrivalTime.split(":")?.pop() || "0";
      const finalMinutes = Number(minutes);
      let deductionAmount = 0;
      const finalDailySalary = Number(attendance?.Salary?.dailySalary) || 0;

      if (status === "En retard" && finalMinutes <= 15) {
        deductionAmount = Math.round(0.1 * finalDailySalary);
        totalLates += deductionAmount;
      } else if (status === "En retard" && finalMinutes > 15 && finalMinutes <= 30) {
        deductionAmount = Math.round(0.15 * finalDailySalary);
        totalLates += deductionAmount;
      } else if (status === "En retard" && finalMinutes > 30) {
        deductionAmount = Math.round(0.5 * finalDailySalary);
        totalLates += deductionAmount;
      } else if (status === "Absent") {
        totalAbsences += finalDailySalary;
      } else if (status === "A temps" && !attendance.departureTime) {
        deductionAmount = Math.round(0.1 * finalDailySalary);
        totalLates += deductionAmount;
      }
    }
    return totalLates + totalAbsences;
  }

  useEffect(() => {
    (async () => {
      if (!session?.user) return;
      const adminEnterpriseId = Number((session?.user as any)?.EnterpriseId);
      const userId = Number(session?.user.id);
      const MainEnterpriseId = Number((session?.user as any)?.MainEnterpriseId);
      const adminRole = (session?.user as any)?.adminRole;
      
      try {
        setLoader(true);
        const users = await providers.API.getAll<UsersResponseDto>(providers.APIUrl, "users", null);

        let filteredUsers: User[] = users.data;
        const isPlatform = adminRole === "SUPER_ADMIN_PLATFORM";
        const isMain = adminRole === "SUPER_ADMIN_ENTERPRISE";

        if (!isPlatform && !isMain) {
          filteredUsers = users.data.filter((u: { EnterpriseId: number }) => u.EnterpriseId === adminEnterpriseId);
        } else if (isMain) {
          filteredUsers = users.data.filter((u) => u.MainEnterpriseId === MainEnterpriseId);
        }

        const enterprises = await providers.API.getAll<EnterprisesResponseDto>(providers.APIUrl, "enterprises", null);
        let filteredEnterprises: Enterprise[] = enterprises.data;
        if (isMain) {
          filteredEnterprises = enterprises.data.filter((item) => item.MainEnterpriseId === MainEnterpriseId);
        }

        const allowedEnterpriseIds = new Set<number>();
        if (isPlatform) {
          filteredEnterprises.forEach((e) => allowedEnterpriseIds.add(e.id));
        } else if (isMain) {
          filteredEnterprises.forEach((e) => allowedEnterpriseIds.add(e.id));
          if (adminEnterpriseId) allowedEnterpriseIds.add(adminEnterpriseId);
          if (MainEnterpriseId) allowedEnterpriseIds.add(MainEnterpriseId);
        } else if (adminEnterpriseId) {
          allowedEnterpriseIds.add(adminEnterpriseId);
        }

        setData({
          usersArray: filteredUsers,
          enterprisesArray: isPlatform || isMain ? filteredEnterprises : enterprises.data.filter((e) => e.id === adminEnterpriseId),
        });

        const fcmToken = localStorage.getItem("adminFcmToken");
        if (fcmToken) {
          await providers.API.update(providers.APIUrl, "fcm-tokens", null, {
            UserId: userId,
            AdminEnterpriseId: adminEnterpriseId,
            adminRole,
            fcmToken,
          }, null);
        }

        const [allAttendancesRes, ordersRes, productsRes, contactsRes, leavesRes] = await Promise.allSettled([
          providers.API.getAll<AttendancesResponseDto>(providers.APIUrl, "attendances", null),
          providers.API.getAll<SalesOrdersResponseDto>(providers.APIUrl, "sales-orders", null),
          providers.API.getAll<StockProductsResponseDto>(providers.APIUrl, "stock-products", null),
          providers.API.getAll<CrmContactsResponseDto>(providers.APIUrl, "crm-contacts", null),
          providers.API.getAll<LeaveListsResponseDto>(providers.APIUrl, "leaves", null),
        ]);

        const inScope = (id?: number | null) => {
          if (isPlatform) return true;
          return allowedEnterpriseIds.has(Number(id));
        };

        const currentYear = new Date().getFullYear();
        const today = new Date().toISOString().slice(0, 10);

        const monthKeys: string[] = [];
        for (let i = 5; i >= 0; i--) {
          const d = new Date(currentYear, monthValue - i, 1);
          monthKeys.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
        }
        const keyOf = (dateLike?: string) => {
          if (!dateLike) return "";
          const d = new Date(dateLike);
          if (Number.isNaN(d.getTime())) return "";
          return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        };
        const seriesFor = (items: any[], dateField: string, value?: (x: any) => number) =>
          monthKeys.map((k) => items.filter((it) => keyOf(it?.[dateField]) === k).reduce((s, it) => s + (value ? value(it) : 1), 0));

        let scopedAttendances: any[] = [];
        let scopedOrders: any[] = [];
        let scopedProducts: any[] = [];
        let scopedContacts: any[] = [];
        let scopedLeaves: any[] = [];

        if (allAttendancesRes.status === "fulfilled") {
          const all = allAttendancesRes.value.data ?? [];
          const scoped = all.filter((a) => inScope(a.EnterpriseId));
          scopedAttendances = scoped;
          const month = scoped.filter((a) => a.mounth === monthValue && new Date(a.createdAt).getFullYear() === currentYear);
          setAttendances(month);
          setTodayPresencesCount(
            scoped.filter((a) => String(a.createdAt).slice(0, 10) === today && (a.status === "A temps" || a.status === "En retard")).length
          );
        }

        if (ordersRes.status === "fulfilled") {
          scopedOrders = (ordersRes.value.data ?? []).filter((o) => inScope(o.EnterpriseId));
          setOrdersCount(scopedOrders.length);
          setOrdersAmount(Math.round(scopedOrders.reduce((s, o) => s + Number(o.totalAmount || 0), 0)));
        }

        if (productsRes.status === "fulfilled") {
          scopedProducts = (productsRes.value.data ?? []).filter((p) => inScope(p.EnterpriseId));
          setProductsCount(scopedProducts.length);
          setLowStockCount(
            scopedProducts.filter((p) => Number(p.minStockLevel ?? 0) > 0 && Number(p.stockQuantity ?? 0) <= Number(p.minStockLevel ?? 0)).length
          );
        }

        if (contactsRes.status === "fulfilled") {
          scopedContacts = (contactsRes.value.data ?? []).filter((c) => inScope(c.EnterpriseId));
          setContactsCount(scopedContacts.length);
        }

        if (leavesRes.status === "fulfilled") {
          scopedLeaves = (leavesRes.value.data ?? []).filter((l: any) => inScope(l.EnterpriseId ?? l.Enterprise?.id));
          setPendingLeavesCount(scopedLeaves.filter((l) => String(l.status).toUpperCase() === "PENDING").length);
        }

        const deductionFor = (a: any) => {
          const statusA = a.status;
          const minutes = Number(String(a.arrivalTime || "0").split(":").pop() || 0);
          const daily = Number(a?.Salary?.dailySalary || 0);
          if (statusA === "En retard" && minutes <= 15) return Math.round(0.1 * daily);
          if (statusA === "En retard" && minutes > 15 && minutes <= 30) return Math.round(0.15 * daily);
          if (statusA === "En retard" && minutes > 30) return Math.round(0.5 * daily);
          if (statusA === "Absent") return daily;
          if (statusA === "A temps" && !a.departureTime) return Math.round(0.1 * daily);
          return 0;
        };

        setSeries({
          users: seriesFor(filteredUsers as any[], "createdAt"),
          enterprises: seriesFor((isPlatform || isMain ? filteredEnterprises : enterprises.data.filter((e) => e.id === adminEnterpriseId)) as any[], "createdAt"),
          deductions: seriesFor(scopedAttendances, "createdAt", deductionFor),
          orders: seriesFor(scopedOrders, "issueDate"),
          revenue: seriesFor(scopedOrders, "issueDate", (o) => Number(o.totalAmount || 0)),
          contacts: seriesFor(scopedContacts, "createdAt"),
          products: seriesFor(scopedProducts, "createdAt"),
          lowStock: monthKeys.map(() => scopedProducts.filter((p) => Number(p.minStockLevel ?? 0) > 0 && Number(p.stockQuantity ?? 0) <= Number(p.minStockLevel ?? 0)).length),
          pendingLeaves: seriesFor(scopedLeaves.filter((l: any) => String(l.status).toUpperCase() === "PENDING"), "createdAt"),
          presences: seriesFor(scopedAttendances.filter((a: any) => a.status === "A temps" || a.status === "En retard"), "createdAt"),
        });

        if (adminEnterpriseId) {
          const enterpriseRes = await providers.API.getOne<any>(providers.APIUrl, "enterprises", adminEnterpriseId);
          setEnterprise({
            subscriptionStatus: enterpriseRes?.data?.subscriptionStatus || "",
            subscriptionType: enterpriseRes?.data?.subscriptionType || "",
          });
        }
      } catch (error) {
        console.error("Erreur de chargement des données :", error);
      } finally {
        setLoader(false);
      }
    })()

  }, [session]);

  const gains = getTotalAttendanceDeductions(attendances);

  const cardComponent: StatCard[] = [
    { icon: faUsers, backgroundColor: "#1D6FF2", path: "/dashboard/RH/users", title: "Collaborateurs", value: data.usersArray?.length || 0, hint: "Effectif géré", series: series.users || [] },
    { icon: faBuilding, backgroundColor: "#0F6E56", path: "/dashboard/OTHERS/enterprise/list", title: "Entreprises", value: data.enterprisesArray?.length || 0, hint: "Périmètre actif", series: series.enterprises || [] },
    { icon: faHandHoldingDollar, backgroundColor: "#D97706", path: "/dashboard/RH/presences", title: "Déductions du mois", value: gains, hint: "Retards & absences", series: series.deductions || [] },
    { icon: faCartShopping, backgroundColor: "#534AB7", path: "/dashboard/SALES/orders", title: "Ventes / Devis", value: ordersCount, hint: "Documents commerciaux", series: series.orders || [] },
    { icon: faFileCircleCheck, backgroundColor: "#0F766E", path: "/dashboard/SALES/orders", title: "Montant des ventes", value: ordersAmount, hint: "Total cumulé (FCFA)", series: series.revenue || [] },
    { icon: faHandshake, backgroundColor: "#2563EB", path: "/dashboard/CRM/clients", title: "Clients & leads", value: contactsCount, hint: "Portefeuille CRM", series: series.contacts || [] },
    { icon: faBoxOpen, backgroundColor: "#B45309", path: "/dashboard/STOCK/products", title: "Produits en stock", value: productsCount, hint: "Catalogue", series: series.products || [] },
    { icon: faTriangleExclamation, backgroundColor: "#DC2626", path: "/dashboard/STOCK/products", title: "Stocks faibles", value: lowStockCount, hint: "À réapprovisionner", series: series.lowStock || [] },
    { icon: faCalendarCheck, backgroundColor: "#059669", path: "/dashboard/RH/leave/list", title: "Congés en attente", value: pendingLeavesCount, hint: "Demandes à traiter", series: series.pendingLeaves || [] },
  ];

  const quickStats = { todayPresencesCount, ordersAmount, lowStockCount };

  return { cardComponent, enterprise, loader, quickStats, gains, monthAttendancesCount: attendances.length };
}