"use client";

import frLocale from "@fullcalendar/core/locales/fr";
import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid/index.js";
import timeGridPlugin from "@fullcalendar/timegrid/index.js";
import interactionPlugin from "@fullcalendar/interaction/index.js";
import { EventInput } from "@fullcalendar/core/index.js";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faUserCheck,
  faClock,
  faUserXmark,
  faWallet,
  faCreditCard,
  faBuilding,
  faChevronDown,
  faCheck,
  faMagnifyingGlass,
  faEdit,
  faCalendarDays,
  faUsers,
} from "@fortawesome/free-solid-svg-icons";
import { providers } from "@/index";
import { AttendanceListDto, AttendancesResponseDto, User, UserResponseDto } from "@/types/global";
import useUserProfile from "./hook";
import { UpdatePresenceModal } from "../../../presences/edit/modal";
import { RH_PAGE, RH_CONTAINER, RH_CARD } from "@/app/dashboard/RH/_ui";

type Confirmation = null | "PENDING" | "DENIED" | "ACCEPTED";

interface CalendarEvent extends EventInput {
  extendedProps: {
    calendar: string;
    name: string;
    status: string;
    arrivalTime: string;
    departureTime: string;
    dailySalary: string;
    startTime: string;
    endTime: string;
    isConfirmedReason: Confirmation;
  };
}

const CALENDAR_CSS = `
.fc-premium { --fc-border-color: #e2e8f0; --fc-today-bg-color: rgba(53,154,222,0.08); --fc-page-bg-color: transparent; --fc-neutral-bg-color: #f8fafc; font-size: 0.875rem; }
.dark .fc-premium { --fc-border-color: rgba(255,255,255,0.07); --fc-today-bg-color: rgba(53,154,222,0.12); --fc-neutral-bg-color: rgba(255,255,255,0.03); color: #cbd5e1; }
.fc-premium .fc-toolbar { gap: 0.75rem; flex-wrap: wrap; margin-bottom: 1.25rem !important; }
.fc-premium .fc-toolbar-title { font-size: 1.35rem !important; font-weight: 700; text-transform: capitalize; color: #0f172a; }
.dark .fc-premium .fc-toolbar-title { color: #fff; }
.fc-premium .fc-button { background: #fff !important; border: 1px solid #e2e8f0 !important; color: #475569 !important; border-radius: 0.75rem !important; padding: 0.45rem 1rem !important; font-weight: 600; text-transform: capitalize; box-shadow: none !important; transition: border-color .2s, color .2s, background .2s; }
.dark .fc-premium .fc-button { background: rgba(255,255,255,0.03) !important; border-color: rgba(255,255,255,0.1) !important; color: #cbd5e1 !important; }
.fc-premium .fc-button:hover { border-color: #359ADE !important; color: #359ADE !important; background: rgba(53,154,222,0.05) !important; }
.dark .fc-premium .fc-button:hover { color: #8ccfff !important; background: rgba(53,154,222,0.1) !important; }
.fc-premium .fc-button:focus-visible { outline: 2px solid #359ADE; outline-offset: 2px; }
.fc-premium .fc-button-primary:not(:disabled).fc-button-active, .fc-premium .fc-button-primary:not(:disabled):active { background: #359ADE !important; border-color: #359ADE !important; color: #fff !important; }
.fc-premium .fc-button:disabled { opacity: .4; }
.fc-premium .fc-col-header-cell { padding: 0.75rem 0; background: transparent; }
.fc-premium .fc-col-header-cell-cushion { font-weight: 600; font-size: 0.72rem; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; }
.fc-premium .fc-daygrid-day-number { font-size: 0.75rem; font-weight: 600; color: #64748b; padding: 0.5rem 0.65rem; }
.fc-premium .fc-day-today .fc-daygrid-day-number { color: #359ADE; font-weight: 800; }
.fc-premium .fc-theme-standard td, .fc-premium .fc-theme-standard th, .fc-premium .fc-theme-standard .fc-scrollgrid { border-color: var(--fc-border-color); }
.fc-premium .fc-scrollgrid { border-radius: 1rem; overflow: hidden; }
.fc-premium .fc-event { background: transparent !important; border: none !important; box-shadow: none !important; }
.fc-premium .fc-daygrid-event-harness { margin: 2px 4px; }
`;

const STATUS_PILL: Record<string, string> = {
  "A temps": "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  "En retard": "bg-amber-500/10 text-amber-700 dark:text-amber-400",
};
const STATUS_DOT: Record<string, string> = {
  "A temps": "bg-emerald-500",
  "En retard": "bg-amber-500",
};
const PILL_FALLBACK = "bg-rose-500/10 text-rose-700 dark:text-rose-400";
const DOT_FALLBACK = "bg-rose-500";

const EARLY_DEPARTURE: Record<
  "PENDING" | "ACCEPTED" | "DENIED",
  { label: string; pill: string; dot: string }
> = {
  PENDING: {
    label: "Départ anticipé en attente",
    pill: "bg-slate-500/10 text-slate-600 dark:text-slate-300",
    dot: "bg-slate-400",
  },
  ACCEPTED: {
    label: "Départ anticipé accepté",
    pill: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    dot: "bg-emerald-500",
  },
  DENIED: {
    label: "Départ anticipé refusé",
    pill: "bg-rose-500/10 text-rose-700 dark:text-rose-400",
    dot: "bg-rose-500",
  },
};

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN_PLATFORM: "Super admin plateforme",
  SUPER_ADMIN_ENTERPRISE: "Super admin entreprise",
  ENTERPRISE_ADMIN: "Admin entreprise",
  Employee: "Employé",
};

const ROLE_BADGE: Record<string, string> = {
  SUPER_ADMIN_PLATFORM: "border-[#FFAB02]/40 bg-[#FFAB02]/15 text-[#FFD27A]",
  SUPER_ADMIN_ENTERPRISE: "border-[#359ADE]/40 bg-[#359ADE]/15 text-[#8ccfff]",
  ENTERPRISE_ADMIN: "border-emerald-400/40 bg-emerald-400/15 text-emerald-200",
  Employee: "border-white/20 bg-white/10 text-white/80",
};
const ROLE_BADGE_FALLBACK = "border-white/20 bg-white/10 text-white/80";

function computeDailySalary(
  netSalary: string | number | undefined | null,
  workingDays: number
): number {
  const net = Number(netSalary);
  const days = Number(workingDays);
  if (!Number.isFinite(net) || !Number.isFinite(days) || net <= 0 || days <= 0) return 0;
  return net / days;
}

function toHHmm(value?: string | null, fallback = ""): string {
  if (!value) return fallback;
  return value.slice(0, 5);
}

function getDeductionPercent(
  status: string,
  arrivalTime: string,
  departureTime: string,
  startTime: string,
  endTime: string,
  monthIndex: number,
  confirmation: Confirmation
): number {
  if (status === "Absent") return 100;

  const arrival = toHHmm(arrivalTime);
  const departure = toHHmm(departureTime);
  const start = toHHmm(startTime, "00:00");
  const end = toHHmm(endTime, "00:00");

  const minutes = Number(arrival.split(":")[1] || 0);
  const startHour = start.slice(0, 2);
  const limit = `${startHour}:30`;

  if (status === "En retard") {
    if (arrival > limit) return 50;
    if (minutes <= 15) return 10;
    return 15;
  }

  const leftEarly = !departure || departure < end;
  if (monthIndex >= 4 && status === "A temps" && leftEarly && confirmation !== "ACCEPTED") {
    return 10;
  }

  return 0;
}

function getData(
  arrivalTime: string,
  departureTime: string,
  startTime: string,
  endTime: string,
  status: string,
  dailySalary: number,
  monthIndex: number,
  confirmation: Confirmation = null
) {
  const safeSalary = Number.isFinite(dailySalary) ? dailySalary : 0;

  const deductionPercent = getDeductionPercent(
    status,
    arrivalTime,
    departureTime,
    startTime,
    endTime,
    monthIndex,
    confirmation
  );

  const deductionAmount = Math.round((deductionPercent / 100) * safeSalary);

  return {
    deductionAmount,
    deductionPercent,
    dailySalary: safeSalary - deductionAmount,
  };
}

const renderEventContent = (eventInfo: any, currentMonth: number) => {
  const props = eventInfo.event.extendedProps;

  const arrivalTime = props.arrivalTime || "";
  const departureTime = props.departureTime || "";
  const endTime = props.endTime || "";
  const status = props.status || "";
  const startTime = props.startTime || "";
  const dailySalary = Number(props.dailySalary) || 0;
  const confirmation: Confirmation = props.isConfirmedReason ?? null;

  const result = getData(
    arrivalTime,
    departureTime,
    startTime,
    endTime,
    status,
    dailySalary,
    currentMonth,
    confirmation
  );

  const arrival = ["00:00", ""].includes(toHHmm(arrivalTime)) ? "--" : toHHmm(arrivalTime);

  const rows: [string, string][] = [
    ["Arrivée", arrival],
    ["Départ", toHHmm(departureTime) || "--"],
    ["Début", toHHmm(startTime) || "--"],
    ["Fin", toHHmm(endTime) || "--"],
  ];
  const early = confirmation ? EARLY_DEPARTURE[confirmation] : null;

  return (
    <div className="w-full rounded-2xl border border-slate-200/80 bg-white p-3 shadow-[0_4px_16px_-8px_rgba(15,23,42,0.18)] dark:border-white/10 dark:bg-[#16233a]">
      <span
        className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ${STATUS_PILL[status] ?? PILL_FALLBACK
          }`}
      >
        <span className={`mr-1.5 h-1.5 w-1.5 rounded-full ${STATUS_DOT[status] ?? DOT_FALLBACK}`} />
        {status}
      </span>

      <dl className="mt-3 space-y-1.5 text-xs">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between">
            <dt className="text-slate-400">{label}</dt>
            <dd className="font-medium text-slate-800 dark:text-white">{value}</dd>
          </div>
        ))}
      </dl>

      {early && (
        <span
          className={`mt-3 inline-flex items-center relative right-2.5 rounded-full py-1 text-[11px] font-semibold ${early.pill}`}
        >
          <span className={`mr-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${early.dot}`} />
          {early.label}
        </span>
      )}

      {currentMonth >= 4 && (
        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs dark:border-white/10">
          <span className="font-semibold text-rose-600 dark:text-rose-400">
            {result.deductionAmount.toLocaleString("fr-FR")} XAF
            <span className="ml-1 font-normal text-slate-400">({result.deductionPercent}%)</span>
          </span>
        </div>
      )}

      <div className="mt-2.5 flex items-center justify-between rounded-xl bg-[#10243E] px-3 py-2 text-xs text-white">
        <span className="text-white/60">Solde</span>
        <span className="font-semibold text-[#FFAB02]">
          {result.dailySalary.toLocaleString("fr-FR")} XAF
        </span>
      </div>
    </div>
  );
};

function UserAvatar({ user, className = "h-10 w-10" }: { user: User; className?: string }) {
  const [failed, setFailed] = useState(false);

  const initials = `${user?.lastname?.[0] ?? ""}${user?.firstname?.[0] ?? ""}`.toUpperCase();

  if (user?.photo && !failed) {
    return (
      <img
        src={`${providers.ImageUrl}/${user.photo}`}
        alt=""
        onError={() => setFailed(true)}
        className={`${className} shrink-0 rounded-full object-cover ring-2 ring-[#359ADE]/40`}
      />
    );
  }

  return (
    <div
      aria-hidden
      className={`${className} flex shrink-0 items-center justify-center rounded-full bg-[#359ADE] text-xs font-semibold text-white ring-2 ring-[#359ADE]/40`}
    >
      {initials || "?"}
    </div>
  );
}

interface EmployeeSelectProps {
  users: User[];
  value: number;
  onChange: (id: number) => void;
}

function EmployeeSelect({ users, value, onChange }: EmployeeSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const selected = users.find((u) => Number(u.id) === Number(value)) ?? users[0];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) =>
      `${u.lastname} ${u.firstname} ${u.firstname} ${u.lastname}`.toLowerCase().includes(q)
    );
  }, [users, query]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  useEffect(() => {
    if (open) {
      const t = setTimeout(() => inputRef.current?.focus(), 0);
      return () => clearTimeout(t);
    }
    setQuery("");
  }, [open]);

  useEffect(() => setActive(0), [query]);

  useEffect(() => {
    if (!open) return;
    listRef.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const choose = (user: User) => {
    onChange(Number(user.id));
    setOpen(false);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setOpen(false);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, filtered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (filtered[active]) choose(filtered[active]);
    }
  };

  if (!selected) return null;

  return (
    <div ref={rootRef} className="relative w-full">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`flex w-full items-center gap-3 rounded-2xl border bg-white/5 py-2.5 pl-3 pr-4 text-left shadow-lg shadow-black/10 backdrop-blur transition-colors hover:border-[#359ADE]/60 hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#359ADE]/40 ${open ? "border-[#359ADE]" : "border-white/10"
          }`}
      >
        <UserAvatar user={selected} className="h-9 w-9" />

        <span className="min-w-0 flex-1 truncate text-sm font-medium text-white">
          {selected.lastname} {selected.firstname}
        </span>

        <FontAwesomeIcon
          icon={faChevronDown}
          className={`text-xs text-[#8ccfff] transition-transform duration-200 ${open ? "rotate-180" : ""
            }`}
        />
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-full overflow-hidden rounded-2xl border border-white/10 bg-[#10243E]/95 shadow-[0_24px_50px_-12px_rgba(0,0,0,0.6)] backdrop-blur-xl">
          <div className="relative border-b border-white/10 p-3">
            <FontAwesomeIcon
              icon={faMagnifyingGlass}
              className="pointer-events-none absolute left-6 top-1/2 -translate-y-1/2 text-xs text-[#8ccfff]"
            />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="Rechercher par nom ou prénom…"
              className="w-full rounded-xl border border-white/10 bg-white/5 py-2 pl-9 pr-3 text-sm text-white placeholder:text-white/40 focus:border-[#359ADE] focus:outline-none focus:ring-2 focus:ring-[#359ADE]/30"
            />
          </div>

          <ul
            ref={listRef}
            role="listbox"
            className="max-h-64 overflow-y-auto p-2 [scrollbar-color:#359ADE55_transparent] [scrollbar-width:thin]"
          >
            {filtered.length === 0 && (
              <li className="px-3 py-6 text-center text-sm text-white/50">
                Aucun collaborateur trouvé
              </li>
            )}

            {filtered.map((user, i) => {
              const isSelected = Number(user.id) === Number(selected.id);

              return (
                <li
                  key={user.id}
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => choose(user)}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 transition-colors ${i === active ? "bg-white/10" : ""
                    } ${isSelected ? "bg-[#359ADE]/20" : ""}`}
                >
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-white">
                    {user.lastname} {user.firstname}
                  </span>

                  {isSelected && (
                    <FontAwesomeIcon icon={faCheck} className="text-xs text-[#8ccfff]" />
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

const CalendarPage = () => {
  const [loading, setLoading] = useState(true);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [showUpdatePresenceModal, setShowUpdatePresenceModal] = useState(false);

  const [data, setData] = useState({
    firstname: "",
    lastname: "",
    dailySalary: "0",
    workingDaysCount: 0,
    netSalary: "0",
    photo: "",
    poste: "",
    role: "",
    Enterprise: { name: "", logo: "", id: 0 },
  });
  const { users } = useUserProfile();
  const [userId, setUserId] = useState<number>();
  const [presences, setPresences] = useState<number>(0);
  const [lates, setLates] = useState<number>(0);
  const [absences, setAbsences] = useState<number>(0);
  const [attendances, setAttendances] = useState<AttendanceListDto[]>([]);
  const [totalSalary, setTotalSalary] = useState<string>("0");
  const [currentMonth, setCurrentMonth] = useState<number>(new Date().getMonth());
  const [currentYear, setCurrentYear] = useState<number>(new Date().getFullYear());

  const calendarRef = useRef<FullCalendar>(null);

  const calculateMonthStats = useCallback(
    (attendanceData: any[], monthIndex: number, year: number, dailySalaryVal: number) => {
      const monthlyAttendances = attendanceData.filter((item: { createdAt: string }) => {
        if (!item.createdAt) return false;
        const date = new Date(item.createdAt);
        return date.getMonth() === monthIndex && date.getFullYear() === year;
      });

      const presCount = monthlyAttendances.filter((a) => a.status === "A temps").length;
      const latesCount = monthlyAttendances.filter((a) => a.status === "En retard").length;
      const absCount = monthlyAttendances.filter((a) => a.status === "Absent").length;

      setPresences(presCount);
      setLates(latesCount);
      setAbsences(absCount);

      let totalSalaryCalculated = 0;

      for (const attendance of monthlyAttendances) {
        const status = attendance.status || "";
        const arrivalTime = attendance.arrivalTime || "";
        const departureTime = attendance.departureTime || "";
        const startTime = attendance?.Planning?.startTime?.split("T")[1]?.slice(0, 5) || "00:00";
        const endTime = attendance?.Planning?.endTime?.split("T")[1]?.slice(0, 5) || "00:00";
        const confirmation: Confirmation = attendance.isConfirmedReason ?? null;

        const result = getData(
          arrivalTime,
          departureTime,
          startTime,
          endTime,
          status,
          dailySalaryVal,
          monthIndex,
          confirmation
        );

        totalSalaryCalculated += result.dailySalary;
      }

      setTotalSalary(String(totalSalaryCalculated));
    },
    []
  );

  const fetchEvents = async (id: number) => {
    try {
      setLoading(true);

      const user = await providers.API.getOne<UserResponseDto>(providers.APIUrl, "users", id);
      const response = await providers.API.getAll<AttendancesResponseDto>(
        providers.APIUrl,
        "attendances/me",
        id
      );

      const userDailySalary = computeDailySalary(
        user?.data?.Salary?.netSalary,
        Number(user?.data?.working_days_count)
      );

      setData({
        firstname: user.data.firstname,
        lastname: user.data.lastname,
        dailySalary: String(userDailySalary),
        workingDaysCount: Number(user.data.working_days_count) || 0,
        netSalary: user.data.Salary?.netSalary || "0",
        photo: user.data.photo,
        poste: user.data.Post?.title || "",
        role: user.data.role || "",
        Enterprise: {
          name: user.data.Enterprise?.name || "",
          logo: user.data.Enterprise?.logo || "",
          id: user.data.EnterpriseId || 0,
        },
      });

      const attendanceList = response?.data || [];
      setAttendances(attendanceList);

      const formatted: CalendarEvent[] = attendanceList.map((item: any) => {
        const {
          id: attendanceId,
          arrivalTime,
          departureTime,
          createdAt,
          status,
          User,
          Planning,
          isConfirmedReason,
        } = item;

        const dateOnly = createdAt.split("T")[0];
        const start = `${dateOnly}T${arrivalTime || "00:00:00"}`;
        const end = `${dateOnly}T${departureTime || "00:00:00"}`;

        let calendarColor = "Primary";
        if (status === "A temps") calendarColor = "Success";
        else if (status === "En retard") calendarColor = "Warning";
        else if (status === "Absent") calendarColor = "Danger";

        const startTime = Planning?.startTime?.split("T")[1]?.slice(0, 5);
        const endTime = Planning?.endTime?.split("T")[1]?.slice(0, 5);

        return {
          id: attendanceId.toString(),
          start,
          end,
          allDay: false,
          extendedProps: {
            calendar: calendarColor,
            name: `${User?.lastname?.toUpperCase() ?? ""} ${User?.firstname ?? ""}`,
            status: status || "",
            arrivalTime: arrivalTime || "",
            departureTime: departureTime || "",
            dailySalary: String(userDailySalary),
            startTime,
            endTime,
            isConfirmedReason: isConfirmedReason ?? null,
          },
        };
      });

      setEvents(formatted);

      const now = new Date();
      setCurrentMonth(now.getMonth());
      setCurrentYear(now.getFullYear());
      calculateMonthStats(attendanceList, now.getMonth(), now.getFullYear(), userDailySalary);
    } catch (error) {
      console.error("Erreur événements :", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const idFromUrl = window.location.href.split("/").pop();
    setUserId(Number(idFromUrl));
  }, []);

  useEffect(() => {
    if (userId) fetchEvents(Number(userId));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [calculateMonthStats, userId]);

  if (loading) {
    const bar = "bg-slate-200 dark:bg-white/10";
    return (
      <main className={RH_PAGE}>
        <div className={`${RH_CONTAINER} animate-pulse`}>
          <div className="overflow-hidden rounded-[24px] bg-[#10243E] px-8 py-10">
            <div className="flex flex-col gap-8 xl:flex-row xl:items-center xl:justify-between">
              <div className="flex items-center gap-6">
                <div className="h-32 w-32 rounded-full bg-white/10" />
                <div className="space-y-3">
                  <div className="h-8 w-56 rounded-lg bg-white/10" />
                  <div className="h-4 w-32 rounded-lg bg-white/10" />
                  <div className="mt-5 flex gap-3">
                    <div className="h-16 w-40 rounded-2xl bg-white/10" />
                    <div className="h-16 w-40 rounded-2xl bg-white/10" />
                  </div>
                </div>
              </div>
              <div className="h-20 w-56 rounded-2xl bg-white/10" />
            </div>
          </div>
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className={`${RH_CARD} h-32 p-6`}>
                <div className={`h-3 w-20 rounded ${bar}`} />
                <div className={`mt-4 h-9 w-16 rounded ${bar}`} />
              </div>
            ))}
          </div>
          <div className={`${RH_CARD} h-[560px] p-6`}>
            <div className={`h-10 w-48 rounded-xl ${bar}`} />
            <div className="mt-6 h-[440px] w-full rounded-2xl bg-slate-100 dark:bg-white/5" />
          </div>
        </div>
      </main>
    );
  }

  const kpis = [
    {
      label: "Présences",
      value: presences,
      icon: faUserCheck,
      tone: "text-emerald-600 bg-emerald-500/10 ring-emerald-500/25 dark:text-emerald-400",
      valueTone: "text-emerald-700 dark:text-emerald-400",
      bar: "bg-emerald-500",
    },
    {
      label: "Retards",
      value: lates,
      icon: faClock,
      tone: "text-amber-600 bg-amber-500/10 ring-amber-500/25 dark:text-amber-400",
      valueTone: "text-amber-700 dark:text-amber-400",
      bar: "bg-amber-500",
    },
    {
      label: "Absences",
      value: absences,
      icon: faUserXmark,
      tone: "text-rose-600 bg-rose-500/10 ring-rose-500/25 dark:text-rose-400",
      valueTone: "text-rose-700 dark:text-rose-400",
      bar: "bg-rose-500",
    },
  ];

  return (
    <div className="min-h-screen bg-[#f5f6fa] p-4 transition-colors dark:bg-[#070e20] sm:p-6 lg:p-8">
      {
        showUpdatePresenceModal && (
          <UpdatePresenceModal onClose={() => {
             setShowUpdatePresenceModal(false);
             fetchEvents(Number(userId))
            }} />
        )
      }
      <style>{CALENDAR_CSS}</style>

      <div
        aria-hidden
        className="pointer-events-none absolute -right-32 -top-40 h-[420px] w-[420px] rounded-full bg-[#359ADE]/[0.06] blur-[110px]"
      />

      <div className={RH_CONTAINER}>
        <section
          className="relative isolate z-20 overflow-visible rounded-[24px] pb-16 text-white shadow-[0_20px_55px_-25px_rgba(16,36,62,0.45)]"
          style={{
            background:
              "radial-gradient(120% 160% at 0% 0%, #1a3557 0%, #10243E 55%, #091525 100%)",
          }}
        >
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 overflow-hidden rounded-[24px]"
          >
            <div className="absolute -right-24 -top-28 h-80 w-80 rounded-full bg-[#359ADE]/20 blur-3xl" />
            <div className="absolute -bottom-24 -left-20 h-72 w-72 rounded-full bg-[#FFAB02]/10 blur-3xl" />
          </div>

          <div className="relative flex flex-col gap-8 px-6 py-8 sm:px-10 sm:py-10 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
              <img
                src={
                  data.photo
                    ? `${providers.ImageUrl}/${data.photo}`
                    : "/images/clientProfile.png"
                }
                alt="Profil"
                className="h-32 w-32 shrink-0 rounded-full object-cover shadow-2xl ring-4 ring-[#359ADE]/50 ring-offset-4 ring-offset-[#10243E] sm:h-36 sm:w-36"
              />

              <div className="min-w-0">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-2 rounded-full border border-[#359ADE]/30 bg-[#359ADE]/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#8ccfff]">
                    <FontAwesomeIcon icon={faCalendarDays} />
                    Présences
                  </span>
                  <span className="inline-flex items-center gap-2 rounded-full border border-[#FFAB02]/25 bg-[#FFAB02]/10 px-3 py-1.5 text-[10px] font-bold text-[#FFD27A]">
                    <FontAwesomeIcon icon={faUsers} />
                    Suivi collaborateur
                  </span>
                </div>

                <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
                  {data.lastname} {data.firstname}
                </h1>

                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <p className="text-sm text-[#8ccfff]">{data.poste}</p>

                  {data.role && (
                    <span
                      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${ROLE_BADGE[data.role] ?? ROLE_BADGE_FALLBACK
                        }`}
                    >
                      {ROLE_LABELS[data.role] ?? data.role.replace(/_/g, " ")}
                    </span>
                  )}
                </div>

                <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="rounded-2xl border border-white/10 bg-white/5 px-5 py-3.5 backdrop-blur">
                    <p className="text-xs text-white/55">Jours travaillés par mois</p>
                    <p className="mt-1 text-lg font-semibold">
                      {data.workingDaysCount}{" "}
                      <span className="text-sm font-normal text-white/60">
                        {data.workingDaysCount > 1 ? "jours" : "jour"}
                      </span>
                    </p>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-white/5 px-5 py-3.5 backdrop-blur">
                    <p className="text-xs text-white/55">Salaire journalier</p>
                    <p className="mt-1 text-lg font-semibold">
                      {Math.round(Number(data.dailySalary) || 0).toLocaleString("fr-FR")} FCFA
                    </p>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-white/5 px-5 py-3.5 backdrop-blur">
                    <p className="text-xs text-white/55">Salaire net</p>
                    <p className="mt-1 text-lg font-semibold">
                      {Number(data.netSalary || 0).toLocaleString("fr-FR")} FCFA
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur xl:min-w-[260px]">
              {data.Enterprise.logo ? (
                <img
                  src={`${providers.ImageUrl}/${data.Enterprise.logo}`}
                  alt="Logo Entreprise"
                  className="h-14 w-14 shrink-0 rounded-full object-cover ring-2 ring-[#359ADE]/50"
                />
              ) : (
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#359ADE] text-white">
                  <FontAwesomeIcon icon={faBuilding} />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs text-white/55">Entreprise</p>
                <h3 className="mt-0.5 truncate font-semibold">{data.Enterprise.name}</h3>
              </div>
            </div>
          </div>

          <div className="absolute bottom-6 left-6 right-6 sm:bottom-10 sm:left-auto sm:right-10 sm:w-[320px]">
            <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-white/55">
              Sélectionnez un collaborateur
            </label>

            <EmployeeSelect users={users} value={userId ?? 0} onChange={setUserId} />
          </div>

          <div className="absolute bottom-0 left-0 flex h-1 w-full overflow-hidden rounded-b-[24px]">
            <div className="w-1/3 bg-[#359ADE]" />
            <div className="w-1/3 bg-[#FFAB02]" />
            <div className="w-1/3 bg-[#359ADE]/40" />
          </div>
        </section>

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {kpis.map((kpi) => (
            <div key={kpi.label} className={`${RH_CARD} relative flex min-w-0 items-center justify-between overflow-hidden p-6`}>
              <div className={`absolute left-0 top-0 h-full w-[3px] ${kpi.bar}`} />
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">{kpi.label}</p>
                <p
                  className={`mt-1.5 text-4xl font-extrabold tracking-tight ${kpi.valueTone}`}
                >
                  {kpi.value}
                </p>
              </div>
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ring-1 ${kpi.tone}`}
              >
                <FontAwesomeIcon icon={kpi.icon} />
              </div>
            </div>
          ))}

          <div
            className="relative flex min-w-0 items-center justify-between overflow-hidden rounded-2xl p-6 text-white shadow-[0_20px_40px_-16px_rgba(16,36,62,0.45)]"
            style={{ background: "linear-gradient(135deg, #173454 0%, #10243E 100%)" }}
          >
            <div
              aria-hidden
              className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-[#FFAB02]/20 blur-2xl"
            />
            <div className="relative min-w-0">
              <p className="text-sm text-white/60">Salaire calculé</p>
              <p
                className="mt-1.5 truncate text-3xl font-extrabold tracking-tight"
              >
                {Math.round(Number(totalSalary) || 0).toLocaleString("fr-FR")}
                <span className="ml-1.5 text-sm font-semibold text-[#FFAB02]">FCFA</span>
              </p>
            </div>
            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FFAB02]/15 text-[#FFAB02] ring-1 ring-[#FFAB02]/30">
              <FontAwesomeIcon icon={faWallet} />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
          <button
            onClick={() => {
              setShowUpdatePresenceModal(true);
            }}
            type="button"
            className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-[#359ADE] px-6 py-3 text-sm font-bold text-white shadow-md shadow-[#359ADE]/20 transition-all hover:bg-[#2387c8] hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#359ADE] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#091525]"
          >
            <FontAwesomeIcon icon={faEdit} />
            Ajouter ou modifier une présence
          </button>
          <button
            type="button"
            className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-green-600 px-6 py-3 text-sm font-bold text-[#10243E] shadow-md shadow-[#FFAB02]/20 transition-all hover:bg-green-700 hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFAB02] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#091525]"
          >
            <FontAwesomeIcon icon={faCreditCard} />
            Payer via DTMoney
          </button>
        </div>

        <div className={`${RH_CARD} fc-premium p-4 sm:p-6`}>
          <FullCalendar
            ref={calendarRef}
            plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
            locale={frLocale}
            eventContent={(eventInfo) => renderEventContent(eventInfo, currentMonth)}
            initialView="dayGridMonth"
            headerToolbar={{
              left: "prev,next today",
              center: "title",
              right: "dayGridMonth,timeGridWeek,timeGridDay",
            }}
            events={events}
            hiddenDays={[]}
            datesSet={() => {
              const calendarApi = calendarRef.current?.getApi();
              if (!calendarApi) return;

              const month = calendarApi.getDate().getMonth();
              const year = calendarApi.getDate().getFullYear();

              setCurrentMonth(month);
              setCurrentYear(year);

              calculateMonthStats(
                attendances,
                month,
                year,
                computeDailySalary(data.netSalary, data.workingDaysCount)
              );
            }}
          />
        </div>
      </div>
    </main>
  );
};

export default CalendarPage;
