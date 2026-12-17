import {
  AuditLogEntry,
  Booking,
  ClosureRule,
  EmployeeProfile,
  Hall,
  PrototypeState,
} from '../types/booking';

export const STORAGE_KEY = 'training_center_proto_v1';

// Simulated current time: 26 October 2026 at 10:40 AM
// Ensures the 7-day window (26 Oct - 1 Nov) includes the 27-29 Oct closure
// and allows testing the 30-minute cutoff on an 11:00 AM booking.
export const SIMULATED_TODAY = '2026-10-26';
export const SIMULATED_HOUR = 10;
export const SIMULATED_MINUTE = 40;

export const EMPLOYEE_PROFILES: EmployeeProfile[] = [
  {
    id: '44100231',
    name: 'أحمد العتيبي',
    department: 'إدارة التطوير والتدريب',
  },
  {
    id: '44100512',
    name: 'سارة القحطاني',
    department: 'الموارد البشرية',
  },
];

export const CURRENT_EMPLOYEE = EMPLOYEE_PROFILES[0];

export const OPERATING_START_HOUR = 8; // 08:00
export const OPERATING_END_HOUR = 22; // 22:00
export const DAILY_QUOTA_HOURS = 35;
export const CUTOFF_MINUTES = 30;
export const BOOKING_WINDOW_DAYS = 7;

export const SLOT_HOURS: number[] = Array.from(
  { length: OPERATING_END_HOUR - OPERATING_START_HOUR },
  (_, i) => OPERATING_START_HOUR + i
);

export const SEED_HALLS: Hall[] = [
  {
    id: 'hall-1',
    code: 'كبرى',
    name: 'القاعة الكبرى',
    floor: 'الدور الأرضي',
    capacity: 40,
  },
  {
    id: 'hall-2',
    code: '١٠١',
    name: 'قاعة الابتكار',
    floor: 'الدور الأول',
    capacity: 20,
  },
  {
    id: 'hall-3',
    code: '١٠٢',
    name: 'قاعة المهارات',
    floor: 'الدور الأول',
    capacity: 16,
  },
  {
    id: 'hall-4',
    code: '٢٠١',
    name: 'قاعة ورش العمل',
    floor: 'الدور الثاني',
    capacity: 12,
  },
  {
    id: 'hall-5',
    code: '٢٠٢',
    name: 'قاعة الاجتماعات التدريبية',
    floor: 'الدور الثاني',
    capacity: 10,
  },
];

export const SEED_CLOSURES: ClosureRule[] = [
  {
    id: 'cls-501',
    scope: 'hall-1',
    startDate: '2026-10-27',
    endDate: '2026-10-29',
    startHour: 8,
    endHour: 22,
    policyApplied: 'AUTO_CANCEL',
    reason: 'صيانة وتجهيز المؤتمر السنوي (27 – 29 أكتوبر)',
    isActive: true,
    createdAt: '2026-10-25T09:00:00+03:00',
  },
];

export const SEED_BOOKINGS: Booking[] = [
  {
    id: 'bk-1001',
    employeeId: CURRENT_EMPLOYEE.id,
    employeeName: CURRENT_EMPLOYEE.name,
    department: CURRENT_EMPLOYEE.department,
    hallId: 'hall-2',
    date: '2026-10-26',
    startHour: 11,
    topic: 'ورشة التحول الرقمي',
    status: 'Confirmed',
    createdAt: '2026-10-25T14:15:00+03:00',
  },
  {
    id: 'bk-1002',
    employeeId: '44100512',
    employeeName: 'سارة القحطاني',
    department: 'الموارد البشرية',
    hallId: 'hall-2',
    date: '2026-10-26',
    startHour: 13,
    topic: 'تطوير القيادات الإدارية',
    status: 'Confirmed',
    createdAt: '2026-10-25T15:10:00+03:00',
  },
  {
    id: 'bk-1003',
    employeeId: '44100874',
    employeeName: 'خالد الدوسري',
    department: 'تقنية المعلومات',
    hallId: 'hall-2',
    date: '2026-10-26',
    startHour: 14,
    topic: 'أمن المعلومات للموظفين',
    status: 'Confirmed',
    createdAt: '2026-10-25T16:20:00+03:00',
  },
  {
    id: 'bk-1004',
    employeeId: '44100319',
    employeeName: 'نورة السبيعي',
    department: 'التخطيط والجودة',
    hallId: 'hall-1',
    date: '2026-10-26',
    startHour: 12,
    topic: 'لقاء مؤشرات الأداء',
    status: 'Confirmed',
    createdAt: '2026-10-25T11:30:00+03:00',
  },
  {
    id: 'bk-1005',
    employeeId: CURRENT_EMPLOYEE.id,
    employeeName: CURRENT_EMPLOYEE.name,
    department: CURRENT_EMPLOYEE.department,
    hallId: 'hall-3',
    date: '2026-10-27',
    startHour: 10,
    topic: 'مهارات العرض والإلقاء',
    status: 'Confirmed',
    createdAt: '2026-10-25T17:00:00+03:00',
  },
  {
    id: 'bk-1006',
    employeeId: '44100640',
    employeeName: 'فيصل الحربي',
    department: 'الخدمات المساندة',
    hallId: 'hall-3',
    date: '2026-10-26',
    startHour: 15,
    topic: 'إدارة المشاريع الرشيقة',
    status: 'Confirmed',
    createdAt: '2026-10-26T08:15:00+03:00',
  },
  {
    id: 'bk-1007',
    employeeId: '44100902',
    employeeName: 'ريم الشمري',
    department: 'خدمة المستفيدين',
    hallId: 'hall-4',
    date: '2026-10-26',
    startHour: 16,
    topic: 'تجربة المستفيد المتميزة',
    status: 'Confirmed',
    createdAt: '2026-10-26T08:45:00+03:00',
  },
  {
    id: 'bk-1008',
    employeeId: CURRENT_EMPLOYEE.id,
    employeeName: CURRENT_EMPLOYEE.name,
    department: CURRENT_EMPLOYEE.department,
    hallId: 'hall-5',
    date: '2026-10-30',
    startHour: 13,
    topic: 'جلسة عصف ذهني للفريق',
    status: 'Confirmed',
    createdAt: '2026-10-26T09:10:00+03:00',
  },
  {
    id: 'bk-1009',
    employeeId: '44100715',
    employeeName: 'عبدالله الزهراني',
    department: 'الشؤون الإدارية',
    hallId: 'hall-2',
    date: '2026-10-28',
    startHour: 9,
    topic: 'حوكمة الإجراءات الداخلية',
    status: 'Confirmed',
    createdAt: '2026-10-26T09:30:00+03:00',
  },
  {
    id: 'bk-1010',
    employeeId: CURRENT_EMPLOYEE.id,
    employeeName: CURRENT_EMPLOYEE.name,
    department: CURRENT_EMPLOYEE.department,
    hallId: 'hall-1',
    date: '2026-10-27',
    startHour: 11,
    topic: 'ورشة التخطيط التشغيلي',
    status: 'Closed by Admin',
    createdAt: '2026-10-24T12:00:00+03:00',
  },
];

export const SEED_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'log-301',
    timestamp: '2026-10-25T09:00:00+03:00',
    action: 'ENABLE_CLOSURE',
    targetHallNames: ['القاعة الكبرى'],
    dateRangeLabel: '27 أكتوبر – 29 أكتوبر (8 ص – 10 م)',
    policyApplied: 'AUTO_CANCEL',
    affectedBookingsCount: 1,
    reason: 'صيانة وتجهيز المؤتمر السنوي (27 – 29 أكتوبر)',
  },
];

export function createInitialState(): PrototypeState {
  return {
    halls: SEED_HALLS.map((h) => ({ ...h })),
    bookings: SEED_BOOKINGS.map((b) => ({ ...b })),
    closures: SEED_CLOSURES.map((c) => ({ ...c })),
    auditLogs: SEED_AUDIT_LOGS.map((l) => ({ ...l })),
  };
}

// Date & Time Utilities (using explicit YYYY-MM-DD arithmetic without UTC drift)

const ARABIC_MONTHS: Record<number, string> = {
  1: 'يناير',
  2: 'فبراير',
  3: 'مارس',
  4: 'أبريل',
  5: 'مايو',
  6: 'يونيو',
  7: 'يوليو',
  8: 'أغسطس',
  9: 'سبتمبر',
  10: 'أكتوبر',
  11: 'نوفمبر',
  12: 'ديسمبر',
};

const ARABIC_WEEKDAYS = [
  'الأحد',
  'الإثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
];

export function parseDateParts(dateStr: string): { year: number; month: number; day: number } {
  const [y, m, d] = dateStr.split('-').map(Number);
  return { year: y, month: m, day: d };
}

export function addDaysToDate(dateStr: string, offsetDays: number): string {
  const { year, month, day } = parseDateParts(dateStr);
  const dt = new Date(year, month - 1, day + offsetDays);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export interface WindowDateItem {
  date: string;
  primaryLabel: string;
  secondaryLabel: string;
  fullLabel: string;
}

export function getBookingWindowDates(): WindowDateItem[] {
  return Array.from({ length: BOOKING_WINDOW_DAYS }, (_, idx) => {
    const date = addDaysToDate(SIMULATED_TODAY, idx);
    const { year, month, day } = parseDateParts(date);
    const dt = new Date(year, month - 1, day);
    const weekday = ARABIC_WEEKDAYS[dt.getDay()];
    const monthName = ARABIC_MONTHS[month];
    const dateShort = `${day} ${monthName}`;

    let primaryLabel = weekday;
    if (idx === 0) primaryLabel = 'اليوم';
    else if (idx === 1) primaryLabel = 'غداً';

    return {
      date,
      primaryLabel,
      secondaryLabel: dateShort,
      fullLabel: idx <= 1 ? `${primaryLabel} ${dateShort}` : `${weekday} ${dateShort}`,
    };
  });
}

export function getWorkWeekDates(weekOffset = 0): WindowDateItem[] {
  const { year, month, day } = parseDateParts(SIMULATED_TODAY);
  const dt = new Date(year, month - 1, day);
  // Sunday is day 0 in JS getDay()
  const sundayOffset = -dt.getDay() + weekOffset * 7;

  return Array.from({ length: 5 }, (_, idx) => {
    const date = addDaysToDate(SIMULATED_TODAY, sundayOffset + idx);
    const parts = parseDateParts(date);
    const itemDt = new Date(parts.year, parts.month - 1, parts.day);
    const weekday = ARABIC_WEEKDAYS[itemDt.getDay()];
    const monthName = ARABIC_MONTHS[parts.month];
    const dateShort = `${parts.day} ${monthName}`;

    return {
      date,
      primaryLabel: weekday,
      secondaryLabel: dateShort,
      fullLabel: `${weekday} ${dateShort}`,
    };
  });
}

export function formatDateAr(dateStr: string): string {
  const { year, month, day } = parseDateParts(dateStr);
  const dt = new Date(year, month - 1, day);
  const weekday = ARABIC_WEEKDAYS[dt.getDay()];
  const monthName = ARABIC_MONTHS[month];
  return `${weekday} ${day} ${monthName}`;
}

export function formatShortDateAr(dateStr: string): string {
  const { month, day } = parseDateParts(dateStr);
  return `${day} ${ARABIC_MONTHS[month]}`;
}

export function formatHourAr(hour24: number): string {
  if (hour24 === 12) return '12:00 م';
  if (hour24 > 12) return `${hour24 - 12}:00 م`;
  return `${hour24}:00 ص`;
}

export function formatHourCompactAr(hour24: number): string {
  if (hour24 === 12) return '12 م';
  if (hour24 > 12) return `${hour24 - 12} م`;
  return `${hour24} ص`;
}

export function formatSlotRangeAr(startHour: number): string {
  return `${formatHourAr(startHour)} – ${formatHourAr(startHour + 1)}`;
}

export function getSimulatedNowMinutes(): number {
  const { year, month, day } = parseDateParts(SIMULATED_TODAY);
  return new Date(year, month - 1, day, SIMULATED_HOUR, SIMULATED_MINUTE).getTime() / 60000;
}

export function getSlotStartMinutes(dateStr: string, startHour: number): number {
  const { year, month, day } = parseDateParts(dateStr);
  return new Date(year, month - 1, day, startHour, 0).getTime() / 60000;
}

export function isSlotPast(dateStr: string, startHour: number): boolean {
  return getSlotStartMinutes(dateStr, startHour) <= getSimulatedNowMinutes();
}

export function canModifyOrCancel(booking: Booking): boolean {
  if (booking.status !== 'Confirmed') return false;
  const nowMin = getSimulatedNowMinutes();
  const startMin = getSlotStartMinutes(booking.date, booking.startHour);
  return nowMin <= startMin - CUTOFF_MINUTES;
}

export function getMinutesUntilStart(booking: Booking): number {
  const nowMin = getSimulatedNowMinutes();
  const startMin = getSlotStartMinutes(booking.date, booking.startHour);
  return Math.round(startMin - nowMin);
}

export function getSlotClosureRule(
  closures: ClosureRule[],
  hallId: string,
  dateStr: string,
  startHour: number
): ClosureRule | undefined {
  return closures.find(
    (rule) =>
      rule.isActive &&
      (rule.scope === 'ALL' || rule.scope === hallId) &&
      dateStr >= rule.startDate &&
      dateStr <= rule.endDate &&
      startHour >= rule.startHour &&
      startHour < rule.endHour
  );
}

export function getEmployeeDailyUsedHours(
  bookings: Booking[],
  employeeId: string,
  dateStr: string,
  excludeBookingId?: string
): number {
  return bookings.filter(
    (b) =>
      b.employeeId === employeeId &&
      b.date === dateStr &&
      b.status === 'Confirmed' &&
      b.id !== excludeBookingId
  ).length;
}

export function formatTimestampAr(isoStr: string): string {
  const dt = new Date(isoStr);
  if (Number.isNaN(dt.getTime())) return isoStr;
  const month = ARABIC_MONTHS[dt.getMonth() + 1] ?? '';
  const day = dt.getDate();
  const h = dt.getHours();
  const m = String(dt.getMinutes()).padStart(2, '0');
  const period = h >= 12 ? 'م' : 'ص';
  const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return `${day} ${month} · ${h12}:${m} ${period}`;
}
