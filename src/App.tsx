import { useEffect, useState } from 'react';
import { CheckCircle2, Info } from 'lucide-react';
import {
  AuditLogEntry,
  Booking,
  ClosurePolicy,
  ClosureRule,
  PrototypeState,
  UserRole,
} from './types/booking';
import {
  DAILY_QUOTA_HOURS,
  EMPLOYEE_PROFILES,
  SIMULATED_HOUR,
  SIMULATED_MINUTE,
  SIMULATED_TODAY,
  STORAGE_KEY,
  canModifyOrCancel,
  createInitialState,
  formatHourCompactAr,
  formatShortDateAr,
  getEmployeeDailyUsedHours,
  getSlotClosureRule,
  isSlotPast,
} from './data/seedData';
import { TopBar } from './components/TopBar';
import { EmployeeView } from './components/EmployeeView';
import { CoordinatorView } from './components/CoordinatorView';

function loadInitialState(): PrototypeState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createInitialState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as PrototypeState;
    if (
      Array.isArray(parsed.halls) &&
      Array.isArray(parsed.bookings) &&
      Array.isArray(parsed.closures) &&
      Array.isArray(parsed.auditLogs)
    ) {
      return parsed;
    }
  } catch {
    // Fallback to clean seed state if storage is malformed or unavailable
  }
  return createInitialState();
}

function getSimulatedIsoTimestamp(): string {
  const hh = String(SIMULATED_HOUR).padStart(2, '0');
  const mm = String(SIMULATED_MINUTE).padStart(2, '0');
  return `${SIMULATED_TODAY}T${hh}:${mm}:00+03:00`;
}

export default function App() {
  const [role, setRole] = useState<UserRole>('employee');
  const [activeEmployeeId, setActiveEmployeeId] = useState<string>(EMPLOYEE_PROFILES[0].id);
  const [state, setState] = useState<PrototypeState>(() => loadInitialState());
  const [toast, setToast] = useState<{ type: 'success' | 'info'; message: string } | null>(
    null
  );

  const currentEmployee =
    EMPLOYEE_PROFILES.find((e) => e.id === activeEmployeeId) ?? EMPLOYEE_PROFILES[0];

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in restricted sandboxes
    }
  }, [state]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = (message: string, type: 'success' | 'info' = 'success') => {
    setToast({ message, type });
  };

  const handleResetDemo = () => {
    const fresh = createInitialState();
    setState(fresh);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // Ignore storage write failures
    }
    showToast('تمت إعادة ضبط البيانات التجريبية (5 قاعات و10 حجوزات) بنجاح.', 'info');
  };

  const handleCreateBookings = (
    selections: Array<{ hallId: string; date: string; startHour: number }>,
    topic: string,
    attendeesCount?: number
  ) => {
    if (selections.length === 0) return;

    if (attendeesCount !== undefined) {
      for (const sel of selections) {
        const hall = state.halls.find((h) => h.id === sel.hallId);
        if (hall && attendeesCount > hall.capacity) {
          showToast(
            `تعذّر الحجز: عدد الحضور (${attendeesCount}) يتجاوز سعة ${hall.name} (السعة المتاحة: ${hall.capacity} مقعداً).`,
            'info'
          );
          return;
        }
      }
    }

    const targetDate = selections[0].date;
    const alreadyUsed = getEmployeeDailyUsedHours(
      state.bookings,
      currentEmployee.id,
      targetDate
    );

    if (alreadyUsed + selections.length > DAILY_QUOTA_HOURS) {
      showToast(
        `تعذّر الحجز: تجاوز الحد المسموح (${DAILY_QUOTA_HOURS} ساعة).`,
        'info'
      );
      return;
    }

    for (const sel of selections) {
      if (isSlotPast(sel.date, sel.startHour)) {
        showToast('تعذّر الحجز: لا يمكن حجز موعد منتهٍ.', 'info');
        return;
      }
      if (getSlotClosureRule(state.closures, sel.hallId, sel.date, sel.startHour)) {
        showToast('تعذّر الحجز: هذه القاعة مغلقة في التوقيت المختار.', 'info');
        return;
      }
      const conflict = state.bookings.some(
        (b) =>
          b.hallId === sel.hallId &&
          b.date === sel.date &&
          b.startHour === sel.startHour &&
          b.status === 'Confirmed'
      );
      if (conflict) {
        showToast('تعذّر الحجز: أحد المواعيد المختارة محجوز بالفعل.', 'info');
        return;
      }
    }

    const nowIso = getSimulatedIsoTimestamp();
    const newBookings: Booking[] = selections.map((sel, idx) => ({
      id: `bk-${Date.now()}-${idx}`,
      employeeId: currentEmployee.id,
      employeeName: currentEmployee.name,
      department: currentEmployee.department,
      hallId: sel.hallId,
      date: sel.date,
      startHour: sel.startHour,
      topic: topic || undefined,
      attendeesCount: attendeesCount && attendeesCount > 0 ? attendeesCount : undefined,
      status: 'Confirmed',
      createdAt: nowIso,
    }));

    setState((prev) => ({
      ...prev,
      bookings: [...prev.bookings, ...newBookings],
    }));

    showToast(
      selections.length === 1
        ? 'تم تأكيد حجز القاعة بنجاح.'
        : `تم تأكيد حجز ${selections.length} ساعات تدريبية بنجاح.`
    );
  };

  const handleCancelBooking = (bookingId: string) => {
    const target = state.bookings.find((b) => b.id === bookingId);
    if (!target || !canModifyOrCancel(target)) {
      showToast('انتهت مهلة الإلغاء المسموحة (قبل الموعد بـ 30 دقيقة).', 'info');
      return;
    }

    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.id === bookingId ? { ...b, status: 'Cancelled' } : b
      ),
    }));
    showToast('تم إلغاء الحجز وإعادة الساعة إلى رصيدك اليومي.');
  };

  const handleModifyBooking = (
    bookingId: string,
    newHallId: string,
    newDate: string,
    newStartHour: number
  ) => {
    const target = state.bookings.find((b) => b.id === bookingId);
    if (!target || !canModifyOrCancel(target)) {
      showToast('انتهت مهلة التعديل المسموحة (قبل الموعد بـ 30 دقيقة).', 'info');
      return;
    }

    if (
      isSlotPast(newDate, newStartHour) ||
      getSlotClosureRule(state.closures, newHallId, newDate, newStartHour)
    ) {
      showToast('الموعد الجديد غير متاح أو مغلق.', 'info');
      return;
    }

    const usedOnNewDate = getEmployeeDailyUsedHours(
      state.bookings,
      currentEmployee.id,
      newDate,
      bookingId
    );
    if (usedOnNewDate >= DAILY_QUOTA_HOURS) {
      showToast(
        `تم استهلاك الحد الأقصى (${DAILY_QUOTA_HOURS} ساعة) في اليوم المختار.`,
        'info'
      );
      return;
    }

    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.id === bookingId
          ? { ...b, hallId: newHallId, date: newDate, startHour: newStartHour }
          : b
      ),
    }));
    showToast('تم تعديل موعد الحجز بنجاح.');
  };

  const handleApplyClosure = (params: {
    scope: 'ALL' | string;
    startDate: string;
    endDate: string;
    startHour: number;
    endHour: number;
    policy: ClosurePolicy;
    reason: string;
  }) => {
    const nowIso = getSimulatedIsoTimestamp();
    const newRule: ClosureRule = {
      id: `cls-${Date.now()}`,
      scope: params.scope,
      startDate: params.startDate,
      endDate: params.endDate,
      startHour: params.startHour,
      endHour: params.endHour,
      policyApplied: params.policy,
      reason: params.reason,
      isActive: true,
      createdAt: nowIso,
    };

    let affectedCount = 0;

    const updatedBookings = state.bookings.map((b) => {
      const overlaps =
        b.status === 'Confirmed' &&
        (params.scope === 'ALL' || b.hallId === params.scope) &&
        b.date >= params.startDate &&
        b.date <= params.endDate &&
        b.startHour >= params.startHour &&
        b.startHour < params.endHour;

      if (!overlaps) return b;

      affectedCount += 1;
      if (params.policy === 'AUTO_CANCEL') {
        return { ...b, status: 'Closed by Admin' as const };
      }
      return b;
    });

    const targetHallNames =
      params.scope === 'ALL'
        ? state.halls.map((h) => h.name)
        : [state.halls.find((h) => h.id === params.scope)?.name ?? params.scope];

    const datePart =
      params.startDate === params.endDate
        ? formatShortDateAr(params.startDate)
        : `${formatShortDateAr(params.startDate)} – ${formatShortDateAr(params.endDate)}`;
    const dateRangeLabel = `${datePart} (${formatHourCompactAr(
      params.startHour
    )} – ${formatHourCompactAr(params.endHour)})`;

    const newLog: AuditLogEntry = {
      id: `log-${Date.now()}`,
      timestamp: nowIso,
      action: 'ENABLE_CLOSURE',
      targetHallNames,
      dateRangeLabel,
      policyApplied: params.policy,
      affectedBookingsCount: affectedCount,
      reason: params.reason,
    };

    setState((prev) => ({
      ...prev,
      bookings: updatedBookings,
      closures: [newRule, ...prev.closures],
      auditLogs: [newLog, ...prev.auditLogs],
    }));

    showToast(
      params.policy === 'AUTO_CANCEL'
        ? `تم تطبيق الإغلاق وإلغاء ${affectedCount} حجز متعارض تلقائياً مع إعادة الرصيد.`
        : `تم تطبيق الإغلاق مع الإبقاء على ${affectedCount} حجز قائم ومنع الحجوزات الجديدة.`
    );
  };

  const handleReopenClosure = (closureId: string) => {
    const rule = state.closures.find((c) => c.id === closureId);
    if (!rule || !rule.isActive) return;

    const nowIso = getSimulatedIsoTimestamp();
    const targetHallNames =
      rule.scope === 'ALL'
        ? state.halls.map((h) => h.name)
        : [state.halls.find((h) => h.id === rule.scope)?.name ?? rule.scope];

    const datePart =
      rule.startDate === rule.endDate
        ? formatShortDateAr(rule.startDate)
        : `${formatShortDateAr(rule.startDate)} – ${formatShortDateAr(rule.endDate)}`;
    const dateRangeLabel = `${datePart} (${formatHourCompactAr(
      rule.startHour
    )} – ${formatHourCompactAr(rule.endHour)})`;

    const newLog: AuditLogEntry = {
      id: `log-${Date.now()}`,
      timestamp: nowIso,
      action: 'REOPEN_HALLS',
      targetHallNames,
      dateRangeLabel,
      policyApplied: null,
      affectedBookingsCount: 0,
      reason: 'إعادة فتح القاعات للحجز',
    };

    setState((prev) => ({
      ...prev,
      closures: prev.closures.map((c) =>
        c.id === closureId ? { ...c, isActive: false } : c
      ),
      auditLogs: [newLog, ...prev.auditLogs],
    }));

    showToast('تمت إعادة فتح القاعة وإتاحتها للحجز من جديد.');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <TopBar
        role={role}
        activeEmployeeId={activeEmployeeId}
        onSelectEmployee={(empId) => {
          setActiveEmployeeId(empId);
          setRole('employee');
        }}
        onSelectCoordinator={() => setRole('coordinator')}
        onResetDemo={handleResetDemo}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {toast && (
          <div
            role="status"
            className={`mb-5 p-3.5 rounded-2xl border flex items-center gap-2.5 text-xs sm:text-sm font-semibold ${
              toast.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-slate-100 border-slate-300 text-slate-800'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <Info className="w-4 h-4 text-slate-600 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        )}

        {role === 'employee' ? (
          <EmployeeView
            key={currentEmployee.id}
            currentEmployee={currentEmployee}
            halls={state.halls}
            bookings={state.bookings}
            closures={state.closures}
            onCreateBookings={handleCreateBookings}
            onCancelBooking={handleCancelBooking}
            onModifyBooking={handleModifyBooking}
          />
        ) : (
          <CoordinatorView
            halls={state.halls}
            bookings={state.bookings}
            closures={state.closures}
            auditLogs={state.auditLogs}
            onApplyClosure={handleApplyClosure}
            onReopenClosure={handleReopenClosure}
          />
        )}
      </main>
    </div>
  );
}
