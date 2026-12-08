"use client";

import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";

import { providers, REQUIRED_ADMIN_ROLES } from "@/index";
import type {
  AttendanceListDto,
  AttendancesResponseDto,
  LeaveListDto,
  LeaveListsResponseDto,
  SalariesResponseDto,
  Salary,
  User,
  UsersResponseDto,
} from "@/types/global";

export type PayslipLine = {
  id: number;
  date: string;
  status: string;
  arrivalTime: string;
  departureTime: string;
  dailySalary: number;
  deductionPercent: number;
  deductionAmount: number;
  netDailySalary: number;
};

export type PayslipSummary = {
  grossSalary: number;
  dailySalary: number;
  workingDays: number;
  presentDays: number;
  lateDays: number;
  absentDays: number;
  earlyDepartureDays: number;
  lateDeduction: number;
  absenceDeduction: number;
  earlyDeduction: number;
  totalDeduction: number;
  netToPay: number;
  approvedLeaveDays: number;
};

export const PAYSLIP_CURRENCY = "FCFA";

export const PAYSLIP_MONTHS = [
  "Janvier",
  "Février",
  "Mars",
  "Avril",
  "Mai",
  "Juin",
  "Juillet",
  "Août",
  "Septembre",
  "Octobre",
  "Novembre",
  "Décembre",
];

const toNumber = (value: string | number | null | undefined) => {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : 0;
};

const toHHmm = (value?: string | null, fallback = "--") => {
  if (!value) return fallback;
  return value.slice(0, 5);
};

const getDeductionPercent = (attendance: AttendanceListDto, monthIndex: number) => {
  if (attendance.status === "Absent") return 100;

  const arrival = toHHmm(attendance.arrivalTime, "");
  const departure = toHHmm(attendance.departureTime, "");
  const start = toHHmm(attendance.Planning?.startTime, "00:00");
  const end = toHHmm(attendance.Planning?.endTime, "00:00");
  const arrivalMinutes = Number(arrival.split(":")[1] || 0);
  const lateLimit = `${start.slice(0, 2)}:30`;

  if (attendance.status === "En retard") {
    if (arrival > lateLimit) return 50;
    if (arrivalMinutes <= 15) return 10;
    return 15;
  }

  const leftEarly = !departure || departure < end;
  // if (
  //   monthIndex >= 4 &&
  //   attendance.status === "A temps" &&
  //   leftEarly
  //   // attendance.isConfirmedReason !== "ACCEPTED"
  // ) {
  //   return 10;
  // }

  return 0;
};

export const getLeaveOverlapDays = (leave: LeaveListDto, monthIndex: number, year: number) => {
  if (!leave.startDate || !leave.endDate) return 0;

  const start = new Date(`${String(leave.startDate).slice(0, 10)}T00:00:00`);
  const end = new Date(`${String(leave.endDate).slice(0, 10)}T00:00:00`);
  const periodStart = new Date(year, monthIndex, 1);
  const periodEnd = new Date(year, monthIndex + 1, 0);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;

  const overlapStart = start > periodStart ? start : periodStart;
  const overlapEnd = end < periodEnd ? end : periodEnd;
  if (overlapStart > overlapEnd) return 0;

  return Math.floor((overlapEnd.getTime() - overlapStart.getTime()) / 86400000) + 1;
};

export function usePaySlip() {
  const { data: session, status } = useSession();

  const [users, setUsers] = useState<User[]>([]);
  const [salaries, setSalaries] = useState<Salary[]>([]);
  const [attendances, setAttendances] = useState<AttendanceListDto[]>([]);
  const [leaves, setLeaves] = useState<LeaveListDto[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (status === "loading") return;

    if (status !== "authenticated" || !session?.user) {
      setLoading(false);
      return;
    }

    const sessionUser = session.user as any;
    const adminRole = String(sessionUser?.adminRole ?? "");

    if (!REQUIRED_ADMIN_ROLES.includes(adminRole)) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    async function fetchData() {
      try {
        setLoading(true);
        setError("");

        const [usersResponse, salariesResponse, attendancesResponse, leavesResponse] =
          await Promise.all([
            providers.API.getAll<UsersResponseDto>(providers.APIUrl, "users", null),
            providers.API.getAll<SalariesResponseDto>(providers.APIUrl, "salaries", null),
            providers.API.getAll<AttendancesResponseDto>(providers.APIUrl, "attendances", null),
            providers.API.getAll<LeaveListsResponseDto>(providers.APIUrl, "leaves", null),
          ]);

        if (cancelled) return;

        const enterpriseId = Number(sessionUser?.EnterpriseId ?? 0);
        const mainEnterpriseId = Number(sessionUser?.MainEnterpriseId ?? enterpriseId);
        const rawUsers = usersResponse.data || [];
        const rawSalaries = salariesResponse.data || [];

        const scopedUsers =
          adminRole === REQUIRED_ADMIN_ROLES[0]
            ? rawUsers
            : rawUsers.filter(
              (user) =>
                user.EnterpriseId === enterpriseId ||
                user.Enterprise?.MainEnterpriseId === mainEnterpriseId
            );

        const scopedSalaries =
          adminRole === REQUIRED_ADMIN_ROLES[0]
            ? rawSalaries
            : rawSalaries.filter(
              (salary) =>
                salary.EnterpriseId === enterpriseId ||
                salary.Enterprise?.MainEnterpriseId === mainEnterpriseId
            );

        const salaryIds = new Set(scopedSalaries.map((salary) => salary.id));
        const eligibleUsers = scopedUsers.filter((user) => {
          const salaryId = Number(user.SalaryId ?? user.Salary?.id ?? 0);
          return salaryIds.has(salaryId);
        });
        const eligibleUserIds = new Set(eligibleUsers.map((user) => user.id));

        setUsers(eligibleUsers);
        setSalaries(scopedSalaries);
        setAttendances(
          (attendancesResponse.data || []).filter((attendance) =>
            eligibleUserIds.has(attendance.UserId)
          )
        );
        setLeaves(
          (leavesResponse.data || []).filter((leave) => eligibleUserIds.has(leave.UserId))
        );
        setSelectedUserId((current) =>
          current && eligibleUserIds.has(current) ? current : eligibleUsers[0]?.id ?? null
        );
      } catch (fetchError) {
        if (!cancelled) {
          setError(
            fetchError instanceof Error
              ? fetchError.message
              : "Erreur lors de la génération du bulletin de paie"
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchData();

    return () => {
      cancelled = true;
    };
  }, [status, session]);

  const selectedUser = useMemo(
    () => users.find((user) => user.id === selectedUserId) ?? null,
    [users, selectedUserId]
  );

  const selectedSalaryId = Number(selectedUser?.SalaryId ?? selectedUser?.Salary?.id ?? 0);

  const selectedSalary = useMemo(
    () =>
      salaries.find((salary) => salary.id === selectedSalaryId) ??
      selectedUser?.Salary ??
      null,
    [salaries, selectedSalaryId, selectedUser]
  );

  const periodAttendances = useMemo(
    () =>
      attendances.filter(
        (attendance) =>
          attendance.UserId === selectedUserId &&
          new Date(attendance.createdAt).getMonth() === selectedMonth - 1 &&
          new Date(attendance.createdAt).getFullYear() === selectedYear
      ),
    [attendances, selectedUserId, selectedMonth, selectedYear]
  );

  const periodLeaves = useMemo(
    () =>
      leaves.filter(
        (leave) =>
          leave.UserId === selectedUserId &&
          leave.status === "APPROVED" &&
          getLeaveOverlapDays(leave, selectedMonth - 1, selectedYear) > 0
      ),
    [leaves, selectedUserId, selectedMonth, selectedYear]
  );

  const workingDays =
    Number(selectedUser?.working_days_count) > 0 ? Number(selectedUser?.working_days_count) : 26;
  const grossSalary = toNumber(
    selectedSalary?.grossSalary ?? selectedSalary?.netSalary ?? selectedUser?.Salary?.netSalary
  );
  const defaultDailySalary =
    toNumber(selectedSalary?.dailySalary) || (workingDays > 0 ? grossSalary / workingDays : 0);

  const payslipLines = useMemo<PayslipLine[]>(() => {
    const monthIndex = selectedMonth - 1;

    return periodAttendances
      .map((attendance) => {
        const dailySalary = toNumber(attendance.Salary?.dailySalary) || defaultDailySalary;
        const deductionPercent = getDeductionPercent(attendance, monthIndex);
        const deductionAmount = Math.round((deductionPercent / 100) * dailySalary);

        return {
          id: attendance.id,
          date: attendance.createdAt,
          status: attendance.status,
          arrivalTime: toHHmm(attendance.arrivalTime),
          departureTime: toHHmm(attendance.departureTime),
          dailySalary,
          deductionPercent,
          deductionAmount,
          netDailySalary: dailySalary - deductionAmount,
        };
      })
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [periodAttendances, selectedMonth, defaultDailySalary]);

  const payslip = useMemo<PayslipSummary>(() => {
    const lateDeduction = payslipLines
      .filter((line) => line.status === "En retard")
      .reduce((total, line) => total + line.deductionAmount, 0);
    const absenceDeduction = payslipLines
      .filter((line) => line.status === "Absent")
      .reduce((total, line) => total + line.deductionAmount, 0);
    const earlyDeduction = payslipLines
      .filter(
        (line) =>
          line.status !== "Absent" && line.status !== "En retard" && line.deductionAmount > 0
      )
      .reduce((total, line) => total + line.deductionAmount, 0);
    const totalDeduction = lateDeduction + absenceDeduction + earlyDeduction;
    const approvedLeaveDays = periodLeaves.reduce(
      (total, leave) => total + getLeaveOverlapDays(leave, selectedMonth - 1, selectedYear),
      0
    );

    const presentDays = payslipLines.filter((line) => line.status === "A temps").length * defaultDailySalary;
    const lateDays = payslipLines.filter((line) => line.status === "En retard").length * earlyDeduction;
    const absentDays = payslipLines.filter((line) => line.status === "Absent").length;

    return {
      grossSalary,
      dailySalary: defaultDailySalary,
      workingDays,
      presentDays,
      lateDays,
      absentDays,
      earlyDepartureDays: payslipLines.filter(
        (line) =>
          line.status !== "Absent" && line.status !== "En retard" && line.deductionAmount > 0
      ).length,
      lateDeduction,
      absenceDeduction,
      earlyDeduction,
      totalDeduction,
      netToPay: Math.round(presentDays + lateDays),
      approvedLeaveDays,
    };
  }, [
    payslipLines,
    periodLeaves,
    selectedMonth,
    selectedYear,
    grossSalary,
    defaultDailySalary,
    workingDays,
  ]);

  const years = useMemo(() => {
    const currentYear = new Date().getFullYear();
    return Array.from({ length: 6 }, (_, index) => currentYear - 3 + index);
  }, []);

  const getTotalSalary = useMemo(() => {
    let totalSalary = 0;
    let totalLates = 0;
    let totalPresences = 0;
    const monthIndex = selectedMonth - 1;

    for (const attendance of periodAttendances) {
      const arrival = toHHmm(attendance.arrivalTime, "");
      const departure = toHHmm(attendance.departureTime, "");
      const start = toHHmm(attendance.Planning?.startTime, "00:00");
      const end = toHHmm(attendance.Planning?.endTime, "00:00");
      const dailySalary = attendance.Salary?.dailySalary ?? 0
      const arrivalMinutes = Number(arrival.split(":")[1] || 0);
      const lateLimit = `${start.slice(0, 2)}:30`;
      const deduction = getDeductionPercent(attendance, monthIndex) / 100;

      if (attendance.status === "En retard") {
        totalLates += Number(dailySalary) - (Number(dailySalary) * deduction);
      } if (attendance.status === "A temps") {

        if (!departure) {
          totalPresences += Number(dailySalary) - (Number(dailySalary) * deduction)
        } else {
          totalPresences += Number(dailySalary);
        }
      }

      totalSalary = Math.round(totalLates + totalPresences)
    }
    return totalSalary;
  }, [attendances, selectedMonth])

  return {
    users,
    salaries,
    selectedUser,
    selectedSalary,
    selectedUserId,
    setSelectedUserId,
    selectedMonth,
    setSelectedMonth,
    selectedYear,
    setSelectedYear,
    periodAttendances,
    periodLeaves,
    payslipLines,
    payslip,
    years,
    loading,
    error,
    getTotalSalary
  };
}
