import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  Clock,
  Edit3,
  Lock,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import {
  Booking,
  ClosureRule,
  EmployeeProfile,
  EmployeeTab,
  Hall,
} from '../types/booking';
import {
  DAILY_QUOTA_HOURS,
  SLOT_HOURS,
  canModifyOrCancel,
  formatDateAr,
  formatHourAr,
  formatShortDateAr,
  formatSlotRangeAr,
  getBookingWindowDates,
  getEmployeeDailyUsedHours,
  getMinutesUntilStart,
  getSlotClosureRule,
  getWorkWeekDates,
  isSlotPast,
} from '../data/seedData';

interface EmployeeViewProps {
  currentEmployee: EmployeeProfile;
  halls: Hall[];
  bookings: Booking[];
  closures: ClosureRule[];
  onCreateBookings: (
    selections: Array<{ hallId: string; date: string; startHour: number }>,
    topic: string,
    attendeesCount?: number
  ) => void;
  onCancelBooking: (bookingId: string) => void;
  onModifyBooking: (
    bookingId: string,
    newHallId: string,
    newDate: string,
    newStartHour: number
  ) => void;
}

interface SelectedSlot {
  hallId: string;
  date: string;
  startHour: number;
}

export function EmployeeView({
  currentEmployee,
  halls,
  bookings,
  closures,
  onCreateBookings,
  onCancelBooking,
  onModifyBooking,
}: EmployeeViewProps) {
  const windowDates = useMemo(() => getBookingWindowDates(), []);
  const [activeTab, setActiveTab] = useState<EmployeeTab>('quick-book');
  const [selectedDate, setSelectedDate] = useState<string>(windowDates[0].date);
  const [selectedHallFilter, setSelectedHallFilter] = useState<string>('ALL');
  const [selectedSlots, setSelectedSlots] = useState<SelectedSlot[]>([]);
  const [topicInput, setTopicInput] = useState<string>('');
  const [attendeesInput, setAttendeesInput] = useState<string>('');
  const [quotaWarning, setQuotaWarning] = useState<string | null>(null);
  const [bookingsFilter, setBookingsFilter] = useState<'ALL' | 'CONFIRMED' | 'HISTORY'>('ALL');
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);
  const [weekOffset, setWeekOffset] = useState<number>(0);

  const workWeekDates = useMemo(() => getWorkWeekDates(weekOffset), [weekOffset]);

  const selectedDateObj =
    windowDates.find((d) => d.date === selectedDate) ?? windowDates[0];

  const myBookings = useMemo(() => {
    return bookings
      .filter((b) => b.employeeId === currentEmployee.id)
      .sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return a.startHour - b.startHour;
      });
  }, [bookings]);

  const myActiveBookingsCount = useMemo(
    () => myBookings.filter((b) => b.status === 'Confirmed').length,
    [myBookings]
  );

  const usedHoursOnDate = useMemo(
    () => getEmployeeDailyUsedHours(bookings, currentEmployee.id, selectedDate),
    [bookings, selectedDate]
  );
  const remainingHoursOnDate = Math.max(0, DAILY_QUOTA_HOURS - usedHoursOnDate);
  const quotaBarPercent = (remainingHoursOnDate / DAILY_QUOTA_HOURS) * 100;

  const visibleHalls = useMemo(() => {
    if (selectedHallFilter === 'ALL') return halls;
    return halls.filter((h) => h.id === selectedHallFilter);
  }, [halls, selectedHallFilter]);

  const handleDateChange = (dateStr: string) => {
    setSelectedDate(dateStr);
    setSelectedSlots([]);
    setQuotaWarning(null);
  };

  const handleToggleSlot = (hallId: string, startHour: number) => {
    setQuotaWarning(null);
    const exists = selectedSlots.some(
      (s) => s.hallId === hallId && s.date === selectedDate && s.startHour === startHour
    );

    if (exists) {
      setSelectedSlots((prev) =>
        prev.filter(
          (s) => !(s.hallId === hallId && s.date === selectedDate && s.startHour === startHour)
        )
      );
      return;
    }

    if (remainingHoursOnDate <= 0) {
      setQuotaWarning(
        `لقد استنفدت رصيدك (${DAILY_QUOTA_HOURS} ساعة) ليوم ${selectedDateObj.fullLabel}. يمكنك إلغاء حجز قائم أو اختيار يوم آخر.`
      );
      return;
    }

    if (selectedSlots.length >= remainingHoursOnDate) {
      setQuotaWarning(
        `يمكنك اختيار ${remainingHoursOnDate} ساعة كحد أقصى في هذا اليوم حسب رصيدك المتبقي.`
      );
      return;
    }

    // Prevent double-booking the employee at the exact same hour across two halls
    const hasOwnBookingSameHour = bookings.some(
      (b) =>
        b.employeeId === currentEmployee.id &&
        b.date === selectedDate &&
        b.startHour === startHour &&
        b.status === 'Confirmed'
    );
    const hasSelectedSameHour = selectedSlots.some(
      (s) => s.date === selectedDate && s.startHour === startHour
    );

    if (hasOwnBookingSameHour || hasSelectedSameHour) {
      setQuotaWarning(
        `لديك حجز أو اختيار آخر في نفس الساعة (${formatHourAr(startHour)}). يرجى اختيار ساعة مختلفة.`
      );
      return;
    }

    setSelectedSlots((prev) => [...prev, { hallId, date: selectedDate, startHour }]);
  };

  const parsedAttendees = attendeesInput.trim() === '' ? undefined : Number(attendeesInput);

  const exceededCapacityHall = useMemo(() => {
    if (
      parsedAttendees === undefined ||
      Number.isNaN(parsedAttendees) ||
      parsedAttendees <= 0
    ) {
      return null;
    }
    for (const sel of selectedSlots) {
      const hall = halls.find((h) => h.id === sel.hallId);
      if (hall && parsedAttendees > hall.capacity) {
        return hall;
      }
    }
    return null;
  }, [parsedAttendees, selectedSlots, halls]);

  const handleConfirmSelectedBookings = () => {
    if (selectedSlots.length === 0) return;
    if (exceededCapacityHall) return;
    onCreateBookings(
      selectedSlots,
      topicInput.trim(),
      parsedAttendees && parsedAttendees > 0 ? parsedAttendees : undefined
    );
    setSelectedSlots([]);
    setTopicInput('');
    setAttendeesInput('');
    setQuotaWarning(null);
  };

  const filteredMyBookings = useMemo(() => {
    if (bookingsFilter === 'CONFIRMED') {
      return myBookings.filter((b) => b.status === 'Confirmed');
    }
    if (bookingsFilter === 'HISTORY') {
      return myBookings.filter((b) => b.status !== 'Confirmed');
    }
    return myBookings;
  }, [myBookings, bookingsFilter]);

  return (
    <div className="space-y-5">
      {/* Sub-navigation bar matching screenshot */}
      <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('quick-book')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'quick-book'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
            }`}
          >
            <Zap className="w-4 h-4 shrink-0" />
            <span>حجز سريع</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('weekly')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'weekly'
                ? 'bg-emerald-600 text-white'
                : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <CalendarRange className="w-4 h-4 shrink-0" />
            <span>العرض الأسبوعي</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('my-bookings')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'my-bookings'
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Bookmark className="w-4 h-4 shrink-0" />
            <span>حجوزاتي</span>
            <span
              className={`inline-flex items-center justify-center min-w-[22px] h-5 px-1.5 rounded-md text-xs font-bold tabular-nums ${
                activeTab === 'my-bookings'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              {myActiveBookingsCount}
            </span>
          </button>
        </div>

        <div className="text-xs sm:text-sm text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-1 tabular-nums">
          <span>
            الموظف: <strong className="text-slate-900">{currentEmployee.name}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            الرقم الوظيفي: <strong className="text-slate-900">{currentEmployee.id}</strong>
          </span>
        </div>
      </div>

      {activeTab === 'quick-book' ? (
        <div className="space-y-6">
          {/* Daily Quota Card */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs sm:text-sm text-slate-500 font-medium">
                  رصيدك اليومي ({selectedDateObj.fullLabel})
                </p>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
                  {remainingHoursOnDate} / {DAILY_QUOTA_HOURS} ساعة متبقية اليوم
                </h2>
              </div>
              <div
                className={`w-14 h-14 rounded-2xl border flex items-center justify-center text-base font-extrabold tabular-nums shrink-0 ${
                  remainingHoursOnDate > 0
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : 'bg-rose-50 border-rose-200 text-rose-700'
                }`}
              >
                {remainingHoursOnDate} س
              </div>
            </div>

            <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden mt-4">
              <div
                className={`h-full rounded-full transition-all duration-200 ${
                  remainingHoursOnDate > 0 ? 'bg-emerald-600' : 'bg-rose-500'
                }`}
                style={{ width: `${quotaBarPercent}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5 text-xs text-slate-500 tabular-nums">
              <span>المستخدم في هذا اليوم: {usedHoursOnDate} ساعة</span>
              <span>الحد الأقصى: {DAILY_QUOTA_HOURS} ساعة</span>
            </div>
          </section>

          {/* Step 1: 7-Day Date Selector */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                1. اختر اليوم (حتى 7 أيام قادمة)
              </h3>
              <span className="text-xs text-slate-400 hidden sm:inline">
                اسحب لليمين أو اليسار
              </span>
            </div>

            <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1">
              {windowDates.map((d) => {
                const isActive = d.date === selectedDate;
                const hasHallClosure = closures.some(
                  (c) => c.isActive && d.date >= c.startDate && d.date <= c.endDate
                );
                return (
                  <button
                    key={d.date}
                    type="button"
                    onClick={() => handleDateChange(d.date)}
                    className={`min-w-[106px] px-4 py-3 rounded-2xl border text-center transition-colors shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-white border-slate-200 text-slate-800 hover:border-emerald-400'
                    }`}
                  >
                    <div className="text-sm font-bold whitespace-nowrap">{d.primaryLabel}</div>
                    <div
                      className={`text-xs mt-0.5 whitespace-nowrap tabular-nums ${
                        isActive ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {d.secondaryLabel}
                    </div>
                    {hasHallClosure && (
                      <div
                        className={`text-[11px] mt-1 font-medium whitespace-nowrap ${
                          isActive ? 'text-rose-300' : 'text-rose-600'
                        }`}
                      >
                        يوجد إغلاق قاعة
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Step 2: Hall Filter */}
          <section className="space-y-3">
            <h3 className="text-sm sm:text-base font-bold text-slate-900">
              2. اختر القاعة أو استعرض الكل ({halls.length} قاعات)
            </h3>

            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              <button
                type="button"
                onClick={() => setSelectedHallFilter('ALL')}
                className={`px-4 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedHallFilter === 'ALL'
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-emerald-400'
                }`}
              >
                الكل ({halls.length} قاعات)
              </button>
              {halls.map((hall) => {
                const isActive = selectedHallFilter === hall.id;
                return (
                  <button
                    key={hall.id}
                    type="button"
                    onClick={() => setSelectedHallFilter(hall.id)}
                    className={`px-4 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-emerald-400'
                    }`}
                  >
                    {hall.name} · {hall.floor} ({hall.capacity} مقعداً)
                  </button>
                );
              })}
            </div>
          </section>

          {/* Step 3 Header & Legend */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                3. انقر على الساعات المتاحة للحجز الفوري
              </h3>

              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-emerald-50 border border-emerald-400 inline-block" />
                  <span>متاحة</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-emerald-700 inline-block" />
                  <span>مختارة / حجزك</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-slate-200 inline-block" />
                  <span>محجوزة / منتهية</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-rose-100 border border-rose-300 inline-block" />
                  <span>مغلقة</span>
                </span>
              </div>
            </div>

            {quotaWarning && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm"
              >
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>{quotaWarning}</span>
              </div>
            )}

            {/* Instant Booking Selection Bar */}
            {selectedSlots.length > 0 && (
              <div className="space-y-2.5">
                <div className="bg-emerald-900 text-white rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-sm font-bold tabular-nums">
                      تم اختيار{' '}
                      {selectedSlots.length === 1
                        ? 'ساعة واحدة'
                        : selectedSlots.length === 2
                        ? 'ساعتين'
                        : `${selectedSlots.length} ساعات`}{' '}
                      للحجز في {selectedDateObj.fullLabel}
                    </div>
                    <div className="text-xs text-emerald-100 flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
                      {selectedSlots.map((s) => {
                        const hall = halls.find((h) => h.id === s.hallId);
                        return (
                          <span key={`${s.hallId}-${s.startHour}`}>
                            {hall?.name} ({formatSlotRangeAr(s.startHour)} · السعة:{' '}
                            {hall?.capacity} مقعداً)
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                    <input
                      type="number"
                      min={1}
                      inputMode="numeric"
                      value={attendeesInput}
                      onChange={(e) => setAttendeesInput(e.target.value)}
                      placeholder="عدد الحضور"
                      aria-label="عدد الحضور"
                      className="px-3.5 py-2 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-emerald-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 w-full sm:w-32 tabular-nums"
                    />
                    <input
                      type="text"
                      value={topicInput}
                      onChange={(e) => setTopicInput(e.target.value)}
                      placeholder="عنوان البرنامج التدريبي (اختياري)"
                      className="px-3.5 py-2 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-emerald-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 min-w-[200px]"
                    />
                    <button
                      type="button"
                      disabled={Boolean(exceededCapacityHall)}
                      onClick={handleConfirmSelectedBookings}
                      className="inline-flex items-center justify-center gap-2 px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-400 disabled:text-slate-800 text-slate-950 font-bold text-xs sm:text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>تأكيد الحجز ({selectedSlots.length} س)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSlots([]);
                        setAttendeesInput('');
                      }}
                      className="inline-flex items-center justify-center px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      إلغاء التحديد
                    </button>
                  </div>
                </div>

                {exceededCapacityHall && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs sm:text-sm font-semibold tabular-nums"
                  >
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>
                      لا يمكن إتمام الحجز: عدد الحضور المدخل ({parsedAttendees}) يتجاوز سعة{' '}
                      <strong>{exceededCapacityHall.name}</strong>. السعة المتاحة لهذه القاعة هي{' '}
                      <strong>{exceededCapacityHall.capacity} مقعداً</strong> كحد أقصى.
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Hall Cards List */}
            <div className="space-y-4">
              {visibleHalls.map((hall) => {
                // Compute slot statuses for this hall on selectedDate
                let availableCount = 0;
                let closedCount = 0;
                let activeFutureCount = 0;

                const slotEntries = SLOT_HOURS.map((hour) => {
                  const past = isSlotPast(selectedDate, hour);
                  const closure = getSlotClosureRule(closures, hall.id, selectedDate, hour);
                  const confirmedBooking = bookings.find(
                    (b) =>
                      b.hallId === hall.id &&
                      b.date === selectedDate &&
                      b.startHour === hour &&
                      b.status === 'Confirmed'
                  );
                  const isOwnBooking =
                    confirmedBooking?.employeeId === currentEmployee.id;
                  const isSelected = selectedSlots.some(
                    (s) =>
                      s.hallId === hall.id &&
                      s.date === selectedDate &&
                      s.startHour === hour
                  );

                  if (!past) {
                    activeFutureCount += 1;
                    if (closure && !confirmedBooking) {
                      closedCount += 1;
                    } else if (!confirmedBooking && !closure) {
                      availableCount += 1;
                    }
                  }

                  return {
                    hour,
                    past,
                    closure,
                    confirmedBooking,
                    isOwnBooking,
                    isSelected,
                  };
                });

                const isFullyClosed =
                  activeFutureCount > 0 && closedCount === activeFutureCount;

                // Find closures active on selectedDate for this hall
                const closuresOnSelectedDate = closures.filter(
                  (c) =>
                    c.isActive &&
                    (c.scope === 'ALL' || c.scope === hall.id) &&
                    selectedDate >= c.startDate &&
                    selectedDate <= c.endDate
                );

                // Find if this hall has any active closure rule across the week
                const upcomingClosureForHall = closures.find(
                  (c) =>
                    c.isActive &&
                    (c.scope === 'ALL' || c.scope === hall.id)
                );

                return (
                  <article
                    key={hall.id}
                    className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center shrink-0">
                          {hall.code}
                        </div>
                        <div>
                          <h4 className="text-base font-bold text-slate-900">{hall.name}</h4>
                          <p className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
                            <span>{hall.floor}</span>
                            <span aria-hidden="true">·</span>
                            <span>سعة {hall.capacity} مقعداً</span>
                            {upcomingClosureForHall && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-rose-600 font-medium">
                                  إغلاق مجدول:{' '}
                                  {formatShortDateAr(upcomingClosureForHall.startDate)}
                                  {upcomingClosureForHall.endDate !==
                                  upcomingClosureForHall.startDate
                                    ? ` – ${formatShortDateAr(upcomingClosureForHall.endDate)}`
                                    : ''}
                                </span>
                              </>
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="text-xs font-bold tabular-nums">
                        {isFullyClosed ? (
                          <span className="inline-flex items-center gap-1.5 text-rose-700 bg-rose-50 border border-rose-200 px-3 py-1.5 rounded-lg">
                            <Lock className="w-3.5 h-3.5" />
                            <span>غير متاحة (مغلقة)</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg">
                            <span>متاحة ({availableCount} ساعات)</span>
                          </span>
                        )}
                      </div>
                    </div>

                    {closuresOnSelectedDate.length > 0 && (
                      <div className="mt-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 space-y-1">
                        {closuresOnSelectedDate.map((rule) => (
                          <div key={rule.id} className="flex flex-wrap items-center gap-1.5">
                            <Lock className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                            <span className="font-bold">
                              {isFullyClosed ? 'القاعة غير متاحة:' : 'إغلاق جزئي:'}
                            </span>
                            <span>{rule.reason}</span>
                            <span className="text-rose-700 tabular-nums">
                              ({formatHourAr(rule.startHour)} – {formatHourAr(rule.endHour)})
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* 14 hourly slots grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2.5 mt-4">
                      {slotEntries.map(
                        ({
                          hour,
                          past,
                          closure,
                          confirmedBooking,
                          isOwnBooking,
                          isSelected,
                        }) => {
                          const timeLabel = formatHourAr(hour);

                          if (isOwnBooking) {
                            return (
                              <button
                                key={hour}
                                type="button"
                                onClick={() => setActiveTab('my-bookings')}
                                title="انقر لعرض حجزك في قائمة حجوزاتي"
                                className="px-2.5 py-2.5 rounded-xl border border-emerald-900 bg-emerald-900 text-white text-center transition-colors cursor-pointer"
                              >
                                <div className="text-xs sm:text-sm font-bold tabular-nums">
                                  {timeLabel}
                                </div>
                                <div className="text-[11px] text-emerald-100 mt-0.5">حجزك</div>
                              </button>
                            );
                          }

                          if (confirmedBooking) {
                            return (
                              <div
                                key={hour}
                                className="px-2.5 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-400 text-center cursor-not-allowed"
                                title="هذه الساعة محجوزة لموظف آخر"
                              >
                                <div className="text-xs sm:text-sm font-bold tabular-nums">
                                  {timeLabel}
                                </div>
                                <div className="text-[11px] mt-0.5">محجوزة</div>
                              </div>
                            );
                          }

                          if (past) {
                            return (
                              <div
                                key={hour}
                                className="px-2.5 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-400 text-center cursor-not-allowed"
                              >
                                <div className="text-xs sm:text-sm font-bold tabular-nums">
                                  {timeLabel}
                                </div>
                                <div className="text-[11px] mt-0.5">منتهية</div>
                              </div>
                            );
                          }

                          if (closure) {
                            return (
                              <div
                                key={hour}
                                title={closure.reason}
                                className="px-2.5 py-2.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-center cursor-not-allowed"
                              >
                                <div className="text-xs sm:text-sm font-bold tabular-nums">
                                  {timeLabel}
                                </div>
                                <div className="text-[11px] mt-0.5 inline-flex items-center justify-center gap-1">
                                  <Lock className="w-2.5 h-2.5" />
                                  <span>غير متاحة</span>
                                </div>
                              </div>
                            );
                          }

                          return (
                            <button
                              key={hour}
                              type="button"
                              onClick={() => handleToggleSlot(hall.id, hour)}
                              className={`px-2.5 py-2.5 rounded-xl border text-center transition-colors cursor-pointer ${
                                isSelected
                                  ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                                  : 'border-emerald-200 bg-emerald-50/60 hover:bg-emerald-100/80 text-slate-900'
                              }`}
                            >
                              <div className="text-xs sm:text-sm font-bold tabular-nums">
                                {timeLabel}
                              </div>
                              <div
                                className={`text-[11px] mt-0.5 font-medium ${
                                  isSelected ? 'text-emerald-50' : 'text-emerald-700'
                                }`}
                              >
                                {isSelected ? 'مختارة' : 'متاحة'}
                              </div>
                            </button>
                          );
                        }
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      ) : activeTab === 'weekly' ? (
        /* Weekly View per Hall (Sunday to Thursday) */
        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  العرض الأسبوعي للقاعات (من الأحد إلى الخميس)
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5 tabular-nums">
                  {formatShortDateAr(workWeekDates[0].date)} –{' '}
                  {formatShortDateAr(workWeekDates[workWeekDates.length - 1].date)}
                </p>
              </div>

              <div className="flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-xl">
                <button
                  type="button"
                  onClick={() => setWeekOffset(0)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    weekOffset === 0
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  هذا الأسبوع (25 – 29 أكتوبر)
                </button>
                <button
                  type="button"
                  onClick={() => setWeekOffset(1)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    weekOffset === 1
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  الأسبوع القادم (1 – 5 نوفمبر)
                </button>
              </div>
            </div>

            {/* Hall filter & Two-Color Legend */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedHallFilter('ALL')}
                  className={`px-3.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedHallFilter === 'ALL'
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'
                  }`}
                >
                  كل القاعات ({halls.length})
                </button>
                {halls.map((hall) => (
                  <button
                    key={hall.id}
                    type="button"
                    onClick={() => setSelectedHallFilter(hall.id)}
                    className={`px-3.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedHallFilter === hall.id
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'
                    }`}
                  >
                    {hall.name}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-700">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded-sm bg-emerald-100 border border-emerald-400 inline-block" />
                  <span>متاحة</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded-sm bg-sky-100 border border-sky-400 inline-block" />
                  <span>محجوزة</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded-sm bg-rose-100 border border-rose-300 inline-block" />
                  <span>مغلقة</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded-sm bg-slate-100 border border-slate-300 inline-block" />
                  <span>منتهية</span>
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-5">
            {visibleHalls.map((hall) => {
              let weeklyAvailable = 0;
              let weeklyBooked = 0;

              for (const day of workWeekDates) {
                for (const hour of SLOT_HOURS) {
                  const booking = bookings.find(
                    (b) =>
                      b.hallId === hall.id &&
                      b.date === day.date &&
                      b.startHour === hour &&
                      b.status === 'Confirmed'
                  );
                  const closure = getSlotClosureRule(closures, hall.id, day.date, hour);
                  const past = isSlotPast(day.date, hour);
                  if (booking) weeklyBooked += 1;
                  else if (!closure && !past) weeklyAvailable += 1;
                }
              }

              const weekClosures = closures.filter(
                (c) =>
                  c.isActive &&
                  (c.scope === 'ALL' || c.scope === hall.id) &&
                  workWeekDates.some((d) => d.date >= c.startDate && d.date <= c.endDate)
              );

              return (
                <article
                  key={hall.id}
                  className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
                >
                  <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center shrink-0">
                        {hall.code}
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-slate-900">{hall.name}</h3>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {hall.floor} · سعة {hall.capacity} مقعداً
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 text-xs font-bold tabular-nums">
                      <span className="text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
                        متاحة: {weeklyAvailable} ساعة
                      </span>
                      <span className="text-sky-900 bg-sky-50 border border-sky-200 px-2.5 py-1 rounded-lg">
                        محجوزة: {weeklyBooked} ساعة
                      </span>
                    </div>
                  </div>

                  {weekClosures.length > 0 && (
                    <div className="px-4 sm:px-5 py-2.5 bg-rose-50 border-b border-rose-200 text-xs text-rose-900 space-y-1">
                      {weekClosures.map((rule) => (
                        <div key={rule.id} className="flex flex-wrap items-center gap-1.5">
                          <Lock className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                          <span className="font-bold">غير متاحة:</span>
                          <span>{rule.reason}</span>
                          <span className="text-rose-700 tabular-nums">
                            ({formatShortDateAr(rule.startDate)}
                            {rule.endDate !== rule.startDate
                              ? ` – ${formatShortDateAr(rule.endDate)}`
                              : ''}{' '}
                            · {formatHourAr(rule.startHour)} – {formatHourAr(rule.endHour)})
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="overflow-x-auto">
                    <table className="w-full text-center border-collapse min-w-[640px]">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-700">
                          <th className="py-2.5 px-3 text-right w-28">الفترة</th>
                          {workWeekDates.map((d) => (
                            <th key={d.date} className="py-2.5 px-2">
                              <div>{d.primaryLabel}</div>
                              <div className="text-[11px] font-medium text-slate-500 tabular-nums">
                                {d.secondaryLabel}
                              </div>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs">
                        {SLOT_HOURS.map((hour) => (
                          <tr key={hour} className="hover:bg-slate-50/40">
                            <td className="py-1.5 px-3 text-right font-bold text-slate-700 tabular-nums whitespace-nowrap bg-slate-50/50">
                              {formatHourAr(hour)}
                            </td>
                            {workWeekDates.map((day) => {
                              const confirmedBooking = bookings.find(
                                (b) =>
                                  b.hallId === hall.id &&
                                  b.date === day.date &&
                                  b.startHour === hour &&
                                  b.status === 'Confirmed'
                              );
                              const closure = getSlotClosureRule(
                                closures,
                                hall.id,
                                day.date,
                                hour
                              );
                              const past = isSlotPast(day.date, hour);
                              const isInWindow = windowDates.some(
                                (wd) => wd.date === day.date
                              );

                              if (confirmedBooking) {
                                const isOwn =
                                  confirmedBooking.employeeId === currentEmployee.id;
                                return (
                                  <td key={day.date} className="p-1">
                                    <div
                                      title={`${confirmedBooking.employeeName}${
                                        confirmedBooking.topic
                                          ? ` — ${confirmedBooking.topic}`
                                          : ''
                                      }`}
                                      className={`py-1.5 px-2 rounded-lg border font-bold ${
                                        isOwn
                                          ? 'bg-sky-700 border-sky-800 text-white'
                                          : 'bg-sky-100 border-sky-300 text-sky-900'
                                      }`}
                                    >
                                      {isOwn ? 'محجوزة (حجزك)' : 'محجوزة'}
                                    </div>
                                  </td>
                                );
                              }

                              if (closure) {
                                return (
                                  <td key={day.date} className="p-1">
                                    <div
                                      title={closure.reason}
                                      className="py-1.5 px-2 rounded-lg border bg-rose-50 border-rose-200 text-rose-700 font-medium"
                                    >
                                      مغلقة
                                    </div>
                                  </td>
                                );
                              }

                              if (past) {
                                return (
                                  <td key={day.date} className="p-1">
                                    <div className="py-1.5 px-2 rounded-lg border bg-slate-100 border-slate-200 text-slate-400">
                                      منتهية
                                    </div>
                                  </td>
                                );
                              }

                              return (
                                <td key={day.date} className="p-1">
                                  {isInWindow ? (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedDate(day.date);
                                        setSelectedHallFilter(hall.id);
                                        setActiveTab('quick-book');
                                      }}
                                      title="انقر للانتقال إلى الحجز السريع لهذا اليوم"
                                      className="w-full py-1.5 px-2 rounded-lg border bg-emerald-100 hover:bg-emerald-200 border-emerald-300 text-emerald-900 font-bold transition-colors cursor-pointer"
                                    >
                                      متاحة
                                    </button>
                                  ) : (
                                    <div className="py-1.5 px-2 rounded-lg border bg-emerald-100 border-emerald-300 text-emerald-900 font-bold">
                                      متاحة
                                    </div>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      ) : (
        /* My Bookings View */
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">سجل حجوزاتي</h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                يمكنك تعديل أو إلغاء أي حجز مؤكد قبل موعد بدايته بـ 30 دقيقة على الأقل.
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-xl">
              <button
                type="button"
                onClick={() => setBookingsFilter('ALL')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  bookingsFilter === 'ALL'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                الكل ({myBookings.length})
              </button>
              <button
                type="button"
                onClick={() => setBookingsFilter('CONFIRMED')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  bookingsFilter === 'CONFIRMED'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                المؤكدة ({myActiveBookingsCount})
              </button>
              <button
                type="button"
                onClick={() => setBookingsFilter('HISTORY')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  bookingsFilter === 'HISTORY'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                الملغاة والمغلقة ({myBookings.length - myActiveBookingsCount})
              </button>
            </div>
          </div>

          {filteredMyBookings.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
              <CalendarDays className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm font-semibold text-slate-700">
                لا توجد حجوزات مطابقة في هذه القائمة
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('quick-book')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 cursor-pointer"
              >
                الانتقال إلى الحجز السريع
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredMyBookings.map((booking) => {
                const hall = halls.find((h) => h.id === booking.hallId);
                const editable = canModifyOrCancel(booking);
                const minsLeft = getMinutesUntilStart(booking);

                const statusLabel =
                  booking.status === 'Confirmed'
                    ? 'مؤكد'
                    : booking.status === 'Cancelled'
                    ? 'ملغي'
                    : 'مغلق بقرار المنسق';

                const statusClass =
                  booking.status === 'Confirmed'
                    ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                    : booking.status === 'Cancelled'
                    ? 'text-slate-600 bg-slate-100 border-slate-200'
                    : 'text-rose-700 bg-rose-50 border-rose-200';

                return (
                  <article
                    key={booking.id}
                    className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h3 className="text-base font-bold text-slate-900">
                          {hall?.name ?? 'قاعة تدريب'}
                        </h3>
                        <span
                          className={`text-xs font-bold px-2.5 py-0.5 rounded-lg border ${statusClass}`}
                        >
                          {statusLabel}
                        </span>
                      </div>

                      <div className="text-xs sm:text-sm text-slate-600 flex flex-wrap items-center gap-x-2.5 gap-y-1 tabular-nums">
                        <span>{formatDateAr(booking.date)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-slate-800">
                          {formatSlotRangeAr(booking.startHour)}
                        </span>
                        {hall && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{hall.floor}</span>
                          </>
                        )}
                      </div>

                      {booking.topic && (
                        <p className="text-xs text-slate-500">
                          موضوع الجلسة: {booking.topic}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {booking.status === 'Confirmed' && editable && (
                        <>
                          <button
                            type="button"
                            onClick={() => setEditingBooking(booking)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>تعديل</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onCancelBooking(booking.id)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>إلغاء</span>
                          </button>
                        </>
                      )}

                      {booking.status === 'Confirmed' && !editable && (
                        <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 border border-slate-200 text-xs font-medium text-slate-600">
                          <Clock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          <span>
                            {minsLeft > 0
                              ? 'انتهت مهلة التعديل (قبل الموعد بـ 30 دقيقة)'
                              : 'انتهى وقت هذا الحجز'}
                          </span>
                        </div>
                      )}

                      {booking.status === 'Closed by Admin' && (
                        <span className="text-xs text-rose-700 font-medium">
                          تمت إعادة الساعة إلى رصيدك اليومي
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Modify Booking Modal */}
      {editingBooking && (
        <ModifyBookingModal
          currentEmployee={currentEmployee}
          booking={editingBooking}
          halls={halls}
          bookings={bookings}
          closures={closures}
          onClose={() => setEditingBooking(null)}
          onSave={(newHallId, newDate, newStartHour) => {
            onModifyBooking(editingBooking.id, newHallId, newDate, newStartHour);
            setEditingBooking(null);
          }}
        />
      )}
    </div>
  );
}

interface ModifyBookingModalProps {
  currentEmployee: EmployeeProfile;
  booking: Booking;
  halls: Hall[];
  bookings: Booking[];
  closures: ClosureRule[];
  onClose: () => void;
  onSave: (newHallId: string, newDate: string, newStartHour: number) => void;
}

function ModifyBookingModal({
  currentEmployee,
  booking,
  halls,
  bookings,
  closures,
  onClose,
  onSave,
}: ModifyBookingModalProps) {
  const windowDates = useMemo(() => getBookingWindowDates(), []);
  const [newDate, setNewDate] = useState<string>(booking.date);
  const [newHallId, setNewHallId] = useState<string>(booking.hallId);
  const [newHour, setNewHour] = useState<number | null>(null);

  const usedOnTargetDate = getEmployeeDailyUsedHours(
    bookings,
    currentEmployee.id,
    newDate,
    booking.id
  );
  const quotaAvailableOnTargetDate = usedOnTargetDate < DAILY_QUOTA_HOURS;

  const availableHours = useMemo(() => {
    return SLOT_HOURS.filter((hour) => {
      if (isSlotPast(newDate, hour)) return false;
      if (getSlotClosureRule(closures, newHallId, newDate, hour)) return false;
      const isOccupied = bookings.some(
        (b) =>
          b.id !== booking.id &&
          b.hallId === newHallId &&
          b.date === newDate &&
          b.startHour === hour &&
          b.status === 'Confirmed'
      );
      if (isOccupied) return false;
      const ownConflict = bookings.some(
        (b) =>
          b.id !== booking.id &&
          b.employeeId === currentEmployee.id &&
          b.date === newDate &&
          b.startHour === hour &&
          b.status === 'Confirmed'
      );
      if (ownConflict) return false;
      return !(
        newHallId === booking.hallId &&
        newDate === booking.date &&
        hour === booking.startHour
      );
    });
  }, [bookings, closures, newHallId, newDate, booking]);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="تعديل موعد الحجز"
    >
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg p-5 sm:p-6 space-y-4 shadow-xl">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-900">تعديل موعد الحجز</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
            aria-label="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 tabular-nums">
          الموعد الحالي:{' '}
          <strong className="text-slate-900">
            {halls.find((h) => h.id === booking.hallId)?.name} · {formatDateAr(booking.date)} ·{' '}
            {formatSlotRangeAr(booking.startHour)}
          </strong>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              اليوم الجديد
            </label>
            <select
              value={newDate}
              onChange={(e) => {
                setNewDate(e.target.value);
                setNewHour(null);
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {windowDates.map((d) => (
                <option key={d.date} value={d.date}>
                  {d.fullLabel}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              القاعة الجديدة
            </label>
            <select
              value={newHallId}
              onChange={(e) => {
                setNewHallId(e.target.value);
                setNewHour(null);
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {halls.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name} ({h.capacity} مقعداً)
                </option>
              ))}
            </select>
          </div>
        </div>

        {!quotaAvailableOnTargetDate ? (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 tabular-nums">
            لا يوجد رصيد متاح في هذا اليوم لأن لديك {DAILY_QUOTA_HOURS} ساعة محجوزة بالفعل.
          </div>
        ) : (
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">
              اختر الساعة المتاحة
            </label>
            {availableHours.length === 0 ? (
              <p className="text-xs text-slate-500 p-3 rounded-xl bg-slate-50 border border-slate-200">
                لا توجد ساعات متاحة في هذه القاعة خلال اليوم المختار.
              </p>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-48 overflow-y-auto">
                {availableHours.map((hour) => (
                  <button
                    key={hour}
                    type="button"
                    onClick={() => setNewHour(hour)}
                    className={`px-2.5 py-2 rounded-xl border text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                      newHour === hour
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'bg-emerald-50/60 border-emerald-200 text-slate-900 hover:bg-emerald-100'
                    }`}
                  >
                    {formatHourAr(hour)}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {booking.attendeesCount !== undefined &&
          (() => {
            const targetHall = halls.find((h) => h.id === newHallId);
            if (targetHall && booking.attendeesCount > targetHall.capacity) {
              return (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-semibold tabular-nums"
                >
                  لا يمكن نقل الحجز إلى {targetHall.name}: عدد الحضور ({booking.attendeesCount})
                  يتجاوز السعة المتاحة ({targetHall.capacity} مقعداً).
                </div>
              );
            }
            return null;
          })()}

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            إلغاء
          </button>
          <button
            type="button"
            disabled={
              !quotaAvailableOnTargetDate ||
              newHour === null ||
              (booking.attendeesCount !== undefined &&
                (halls.find((h) => h.id === newHallId)?.capacity ?? 0) <
                  booking.attendeesCount)
            }
            onClick={() => {
              if (newHour !== null) onSave(newHallId, newDate, newHour);
            }}
            className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            حفظ التعديل
          </button>
        </div>
      </div>
    </div>
  );
}
