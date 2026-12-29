import type { AttendanceListDto, LeaveListDto } from "@/types/global";

const toNumber = (value: string | number | null | undefined): number => {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : 0;
};

const toHHmm = (value?: string | null, fallback = "--"): string => (value ? value.slice(0, 5) : fallback);

function getDeductionPercent(attendance: AttendanceListDto): number {
  if (attendance.status === "Absent") return 100;

  const arrival = toHHmm(attendance.arrivalTime, "");
  const departure = toHHmm(attendance.departureTime, "");
  const start = attendance.Planning?.startTime?.split("T")[1]?.slice(0, 5);
  const end = attendance.Planning?.endTime?.split("T")[1]?.slice(0, 5);
  const arrivalMinutes = Number(arrival.split(":")[1] || 0);
  const lateLimit = start ? `${start.slice(0, 2)}:30` : "08:30";

  if (attendance.status === "En retard") {
    if (arrival > lateLimit) return 50;
    if (arrivalMinutes <= 15) return 10;
    return 15;
  }

  const leftEarly = Boolean(departure && departure !== "--") && Boolean(end) && departure < end;
  if (attendance.status === "A temps" && leftEarly && attendance.isConfirmedReason !== "ACCEPTED") {
    return 10;
  }

  return 0;
}

export function getLeaveOverlapDays(leave: LeaveListDto, monthIndex: number, year: number): number {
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
}

export interface AttendanceVariableSnapshot {
  presentDays: number;
  absentDays: number;
  lateDays: number;
  approvedLeaveDays: number;
  absenceDeduction: number;
}

export function computeAttendanceVariableSnapshot(params: {
  attendances: AttendanceListDto[];
  leaves: LeaveListDto[];
  UserId: number;
  month: number;
  year: number;
  dailySalary: number;
}): AttendanceVariableSnapshot {
  const { attendances, leaves, UserId, month, year, dailySalary } = params;
  const monthIndex = month - 1;

  const periodAttendances = attendances.filter(
    (attendance) =>
      Number(attendance.UserId) === UserId &&
      new Date(attendance.createdAt).getMonth() === monthIndex &&
      new Date(attendance.createdAt).getFullYear() === year
  );
  const periodLeaves = leaves.filter(
    (leave) =>
      Number(leave.UserId) === UserId &&
      leave.status === "APPROVED" &&
      getLeaveOverlapDays(leave, monthIndex, year) > 0
  );

  let presentDays = 0;
  let absentDays = 0;
  let lateDays = 0;
  let absenceDeduction = 0;

  for (const attendance of periodAttendances) {
    if (attendance.status === "A temps") presentDays += 1;
    if (attendance.status === "En retard") lateDays += 1;
    if (attendance.status === "Absent") absentDays += 1;

    const daily = toNumber(attendance.Salary?.dailySalary) || dailySalary;
    absenceDeduction += Math.round((getDeductionPercent(attendance) / 100) * daily);
  }

  const approvedLeaveDays = periodLeaves.reduce(
    (total, leave) => total + getLeaveOverlapDays(leave, monthIndex, year),
    0
  );

  return { presentDays, absentDays, lateDays, approvedLeaveDays, absenceDeduction };
}
