export type UserRole = 'employee' | 'coordinator';

export type EmployeeTab = 'quick-book' | 'weekly' | 'my-bookings';

export type CoordinatorTab = 'halls' | 'bookings' | 'audit';

export type BookingStatus = 'Confirmed' | 'Cancelled' | 'Closed by Admin';

export type ClosurePolicy = 'AUTO_CANCEL' | 'PRESERVE_EXISTING';

export interface Hall {
  id: string;
  code: string;
  name: string;
  floor: string;
  capacity: number;
}

export interface EmployeeProfile {
  id: string;
  name: string;
  department: string;
}

export interface Booking {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  hallId: string;
  date: string; // YYYY-MM-DD
  startHour: number; // 8..21 (represents 08:00-09:00 .. 21:00-22:00)
  topic?: string;
  attendeesCount?: number;
  status: BookingStatus;
  createdAt: string;
}

export interface ClosureRule {
  id: string;
  scope: 'ALL' | string; // 'ALL' or hallId
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  startHour: number; // 8..21
  endHour: number; // 9..22 (exclusive end hour)
  policyApplied: ClosurePolicy;
  reason: string;
  isActive: boolean;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  action: 'ENABLE_CLOSURE' | 'REOPEN_HALLS';
  targetHallNames: string[];
  dateRangeLabel: string;
  policyApplied: ClosurePolicy | null;
  affectedBookingsCount: number;
  reason?: string;
}

export interface PrototypeState {
  halls: Hall[];
  bookings: Booking[];
  closures: ClosureRule[];
  auditLogs: AuditLogEntry[];
}
