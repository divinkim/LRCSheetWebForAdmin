"use client";

import { useEffect, useState, useCallback, useMemo } from "react";

import socket from "@/socket";

import { getFirebaseMessaging } from "@/firebase/firebaseConfig";

import { onMessage } from "firebase/messaging";

import {
  faComments,
  faBullhorn,
  faCalendarPlus,
  faClipboardList,
  faUserPlus,
  faUsers,
  faUserCheck,
  faCalendarDays,
  faFileLines,
  faFileContract,
  faBuilding,
  faBriefcase,
  faCity,
  faLandmark,
  faBell,
  faCalculator,
  faFileInvoice,
  faMoneyBillWave,
  faReceipt,
  faBoxesStacked,
  faWarehouse,
  faTruck,
  faCartShopping,
  faHandshake,
  faChartPie,
  faGears,
  faBuildingFlag,
  faBriefcaseClock,
  faCalendarCheck,
  faFolderPlus,
  faFolderOpen,
  faGlobe,
  faMapLocationDot,
  faLocationDot,
  faList,
  faUsersGear,
  faLayerGroup,
  faScaleBalanced,
} from "@fortawesome/free-solid-svg-icons";

import { useSession } from "next-auth/react";

export interface AppNotification {
  path?: string;
  adminSectionIndex?: number | string;
  adminPageIndex?: number | string;
  senderId?: number | string;
  receiverId?: number | string;
  messagingType?: string;
}

const STORAGE_KEY = "storedNotificationsArray";

/* ================= INDEXED DB (identique au service worker) ================= */
const DB_NAME = "NotificationDB";
const DB_VERSION = 3; // doit être identique au service worker
const STORE_NAME = "notifications";

function openNotificationDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    // IDENTIQUE au SW : crée le store quelle que soit la partie qui ouvre en premier
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { autoIncrement: true });
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
    req.onerror = () => reject(req.error);
  });
}

async function getAndClearIndexedDBNotifications(): Promise<AppNotification[]> {
  const db = await openNotificationDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    let items: AppNotification[] = [];

    const req = store.getAll();
    req.onsuccess = () => {
      items = req.result || [];
      store.clear();
    };
    tx.oncomplete = () => {
      db.close();
      resolve(items);
    };
    tx.onerror = tx.onabort = () => {
      db.close();
      reject(tx.error);
    };
  });
}

// "" / undefined / null => -1 (ne matche aucune section/page)
export const toIndex = (v: unknown): number =>
  v === undefined || v === null || v === "" ? -1 : Number(v);

export function useNotifications() {
  const [notifications, setNotifications] = useState<AppNotification[]>(() => {
    if (typeof window === "undefined") return [];
    const local = localStorage.getItem(STORAGE_KEY);
    return local ? JSON.parse(local) : [];
  });
  const { data: session } = useSession();

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notifications));
  }, [notifications]);

  // Synchronisation des notifs reçues en arrière-plan (SW -> IndexedDB -> état)
  useEffect(() => {
    let busy = false;

    const sync = async () => {
      if (busy) return;
      busy = true;
      try {
        const bgNotifs = await getAndClearIndexedDBNotifications();
        if (bgNotifs.length > 0) {
          setNotifications((prev) => [...prev, ...bgNotifs]);
        }
      } catch (err) {
        console.error("Erreur IndexedDB:", err);
      } finally {
        busy = false;
      }
    };

    const onVisible = () => {
      if (document.visibilityState === "visible") sync();
    };
    const onSwMessage = (e: MessageEvent) => {
      if (e.data?.type === "NOTIF_SAVED") sync();
    };

    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel("notif-sync");
      bc.onmessage = (e) => {
        if (e.data?.type === "NOTIF_SAVED") sync();
      };
    } catch { }

    sync();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", sync);
    window.addEventListener("pageshow", sync);
    navigator.serviceWorker?.addEventListener("message", onSwMessage);

    return () => {
      bc?.close();
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", sync);
      window.removeEventListener("pageshow", sync);
      navigator.serviceWorker?.removeEventListener("message", onSwMessage);
    };
  }, []);

  useEffect(() => {
    const messaging = getFirebaseMessaging();
    console.log(messaging)
    if (!messaging) return;

    const unsubscribe = onMessage(messaging, (remoteMessage) => {
      console.log(remoteMessage);
      const newNotif: AppNotification = {
        path: remoteMessage.data?.path,
        adminSectionIndex: remoteMessage.data?.adminSectionIndex,
        adminPageIndex: remoteMessage.data?.adminPageIndex,
        senderId: remoteMessage.data?.senderId,
        receiverId: remoteMessage.data?.receiverId,
        messagingType: remoteMessage.data?.messagingType,
      };
      setNotifications((prev) => [...prev, newNotif]);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const userId = Number(session?.user?.id);

    const handleChatData = (data: AppNotification) => {
      if (String(data.receiverId) === String(userId)) {
        setNotifications((prev) => [...prev, data]);
      }
    };

    const handleRemoveNotifications = (data: { senderId: number; receiverId: number }) => {
      setNotifications((prev) =>
        prev.filter(
          (item) =>
            String(item.senderId) !== String(data.senderId) ||
            String(item.receiverId) !== String(data.receiverId)
        )
      );
    };

    socket.on("getChatData", handleChatData);
    socket.on("removeNotificationsCount", handleRemoveNotifications);

    return () => {
      socket.off("getChatData", handleChatData);
      socket.off("removeNotificationsCount", handleRemoveNotifications);
    };
  }, [session]);

  const getSectionCount = useCallback(
    (sectionIndex: number) =>
      notifications.filter((n) => toIndex(n.adminSectionIndex) === sectionIndex).length,
    [notifications]
  );

  const getPageCount = useCallback(
    (pageIndex: number) =>
      notifications.filter((n) => toIndex(n.adminPageIndex) === pageIndex).length,
    [notifications]
  );

  const getUserCount = useCallback(
    (userId: string) =>
      notifications.filter((n) => String(n.senderId) === String(userId)).length,
    [notifications]
  );

  return {
    notifications,
    setNotifications,
    getSectionCount,
    getPageCount,
    getUserCount,
  };
}

export function SidebarHook() {
  const {
    notifications: storedNotificationsArray,
    setNotifications: setStoredNotificationsArray,
    getSectionCount: getSectionNotificationsCount,
    getPageCount: getPageNotificationsCount,
  } = useNotifications();

  const { data: session } = useSession();
  const adminRole = String((session?.user as any)?.adminRole || "");

  const accessToPage = useCallback(
    (adminRoles: string[]) => {
      return adminRoles.includes(adminRole);
    },
    [adminRole]
  );

  const ItemAside = useMemo(() => {
    return [
      {
        title: "💬 Communication",
        ItemLists: [
          { title: "Messagerie & Chat", href: "/dashboard/COM/chat", icon: faComments, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE", "ENTERPRISE_ADMIN"]) },
          { title: "Notifications générales", href: "/dashboard/COM/notification/list", icon: faBell, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE", "ENTERPRISE_ADMIN", "Reception_Admin"]) },
          { title: "Notifications groupées", href: "/dashboard/COM/notification/new", icon: faBullhorn, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE", "ENTERPRISE_ADMIN"]) },
        ],
      },
      {
        title: "🪪 Réception & RDV",
        ItemLists: [
          { title: "Nouveau rendez-vous", href: "/dashboard/APPOINTMENT/new", icon: faCalendarPlus, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE", "ENTERPRISE_ADMIN", "Reception_Admin"]) },
          { title: "Liste des rendez-vous", href: "/dashboard/APPOINTMENT/list", icon: faClipboardList, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE", "ENTERPRISE_ADMIN", "Reception_Admin"]) },
        ],
      },
      {
        title: "👥 Gestion RH",
        ItemLists: [
          { title: "Ajouter un collaborateur", href: "/dashboard/RH/user/new", icon: faUserPlus, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
          { title: "Liste des collaborateurs", href: "/dashboard/RH/users", icon: faUsers, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
          { title: "Présences", href: "/dashboard/RH/presences", icon: faUserCheck, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
          { title: "Nouveau planning", href: "/dashboard/RH/planning/new", icon: faCalendarPlus, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
          { title: "Plannings horaires", href: "/dashboard/RH/roster", icon: faCalendarDays, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE", "ENTERPRISE_ADMIN", "Reception_Admin"]) },
          { title: "Ajouter un congé", href: "/dashboard/RH/leave/new", icon: faCalendarCheck, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
          { title: "Liste des congés", href: "/dashboard/RH/leave/list", icon: faClipboardList, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE", "ENTERPRISE_ADMIN", "Reception_Admin"]) },
          { title: "ajouter un type de congé", href: "/dashboard/RH/leave-type/new", icon: faFolderPlus, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
          { title: "Liste des types de congés", href: "/dashboard/RH/leave-type/list", icon: faFolderOpen, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE", "ENTERPRISE_ADMIN", "Reception_Admin"]) },
        ],
      },
      {
        title: "⚙️ Administration",
        ItemLists: [
          { title: "Rapports", href: "/dashboard/ADMIN/reporting", icon: faFileLines, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
          { title: "Nouveau compte admin", href: "/dashboard/ADMIN/admins/new", icon: faUserPlus, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
          { title: "Comptes administrateurs", href: "/dashboard/ADMIN/admins", icon: faUsersGear, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
          { title: "Types de services", href: "/dashboard/ADMIN/serviceTypes", icon: faLayerGroup, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
          { title: "Nouveau type de contrat", href: "/dashboard/ADMIN/contractType/new", icon: faFileContract, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
          { title: "Liste des types de contrat", href: "/dashboard/ADMIN/contractType/list", icon: faFileLines, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
          { title: "Nouveau contrat", href: "/dashboard/ADMIN/contract/new", icon: faFileContract, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
          { title: "List des contrats", href: "/dashboard/ADMIN/contract/list", icon: faFileLines, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
          { title: "Nouveau Département", href: "/dashboard/ADMIN/department/new", icon: faBuilding, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
          { title: "liste des Départements", href: "/dashboard/ADMIN/department/list", icon: faBuildingFlag, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
          { title: "Nouveau Poste", href: "/dashboard/ADMIN/post/new", icon: faBriefcase, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
          { title: "List des Postes", href: "/dashboard/ADMIN/post/list", icon: faBriefcaseClock, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
        ],
      },
      {
        title: "💰 Comptabilité",
        ItemLists: [
          { title: "Synthèse comptable & fiscale", href: "/dashboard/COMPTA/overview", icon: faScaleBalanced, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
          { title: "Journal comptable", href: "/dashboard/COMPTA/journal", icon: faCalculator, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
          { title: "Paie & charges sociales", href: "/dashboard/COMPTA/payroll", icon: faMoneyBillWave, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE", "ENTERPRISE_ADMIN"]) },
          { title: "Variables du mois", href: "/dashboard/COMPTA/payroll/variables", icon: faCalendarDays, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE", "ENTERPRISE_ADMIN"]) },
          { title: "Ajouter un salaire", href: "/dashboard/COMPTA/salary/new", icon: faMoneyBillWave, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
          { title: "Liste des salaires", href: "/dashboard/COMPTA/salary/list", icon: faFileInvoice, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
          { title: "Bulletin de paie", href: "/dashboard/COMPTA/salary/details", icon: faReceipt, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
          { title: "Déclaration / clôture", href: "/dashboard/COMPTA/payroll/closing", icon: faReceipt, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
          { title: "Journal des dépenses", href: "/dashboard/COMPTA/expenses", icon: faCalculator, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
        ],
      },
      {
        title: "📊 Fiscalité",
        ItemLists: [
          { title: "Échéancier fiscal", href: "/dashboard/FISCAL/calendar", icon: faCalendarDays, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
          { title: "Rapports & bilan", href: "/dashboard/FISCAL/reports", icon: faChartPie, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
          { title: "Déclarations fiscales", href: "/dashboard/FISCAL/declarations", icon: faFileInvoice, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
          { title: "Taxes & obligations", href: "/dashboard/FISCAL/taxes", icon: faLandmark, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
        ],
      },
      {
        title: "🛒 Ventes & CRM",
        ItemLists: [
          { title: "Clients & Leads", href: "/dashboard/CRM/clients", icon: faHandshake, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE", "ENTERPRISE_ADMIN"]) },
          { title: "Devis & Commandes", href: "/dashboard/SALES/orders", icon: faCartShopping, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE", "ENTERPRISE_ADMIN"]) },
        ],
      },
      {
        title: "📦 Stocks & Logistique",
        ItemLists: [
          { title: "Gestion des produits", href: "/dashboard/STOCK/products", icon: faBoxesStacked, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
          { title: "Entrepôts", href: "/dashboard/STOCK/warehouses", icon: faWarehouse, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
          { title: "Mouvements de stock", href: "/dashboard/STOCK/movements", icon: faTruck, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
        ],
      },
      {
        title: "📍 Localité",
        ItemLists: [
          { title: "Ajouter un pays", href: "/dashboard/LOCALITY/country/new", icon: faGlobe, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
          { title: "Liste des pays", href: "/dashboard/LOCALITY/country/list", icon: faList, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
          { title: "Ajouter une ville", href: "/dashboard/LOCALITY/city/new", icon: faCity, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
          { title: "Liste des villes", href: "/dashboard/LOCALITY/city/list", icon: faList, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
          { title: "Ajouter un arrondissement", href: "/dashboard/LOCALITY/district/new", icon: faMapLocationDot, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
          { title: "Liste des arrondissements", href: "/dashboard/LOCALITY/district/list", icon: faList, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
          { title: "Ajouter un quartier", href: "/dashboard/LOCALITY/quarter/new", icon: faLocationDot, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
          { title: "Liste des quartiers", href: "/dashboard/LOCALITY/quarter/list", icon: faList, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
        ],
      },
      {
        title: "🏢 Autres",
        ItemLists: [
          { title: "Ajouter une entreprise", href: "/dashboard/OTHERS/enterprise/new", icon: faCity, access: accessToPage(["SUPER_ADMIN_PLATFORM"]) },
          { title: "Liste des entreprises", href: "/dashboard/OTHERS/enterprise/list", icon: faLandmark, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
          { title: "Paramètres généraux", href: "/dashboard/OTHERS/settings", icon: faGears, access: accessToPage(["SUPER_ADMIN_PLATFORM", "SUPER_ADMIN_ENTERPRISE"]) },
        ],
      },
    ];
  }, [accessToPage]);

  return {
    ItemAside,
    getSectionNotificationsCount,
    getPageNotificationsCount,
    storedNotificationsArray,
    setStoredNotificationsArray,
  };
}