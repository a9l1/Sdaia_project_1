import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CalendarRange,
  ClipboardList,
  History,
  Lock,
  LockOpen,
  ShieldAlert,
  X,
} from 'lucide-react';
import {
  AuditLogEntry,
  Booking,
  ClosurePolicy,
  ClosureRule,
  CoordinatorTab,
  Hall,
} from '../types/booking';
import {
  OPERATING_END_HOUR,
  OPERATING_START_HOUR,
  SIMULATED_TODAY,
  SLOT_HOURS,
  formatDateAr,
  formatHourAr,
  formatShortDateAr,
  formatSlotRangeAr,
  formatTimestampAr,
  getBookingWindowDates,
  getSlotClosureRule,
} from '../data/seedData';

interface CoordinatorViewProps {
  halls: Hall[];
  bookings: Booking[];
  closures: ClosureRule[];
  auditLogs: AuditLogEntry[];
  onApplyClosure: (params: {
    scope: 'ALL' | string;
    startDate: string;
    endDate: string;
    startHour: number;
    endHour: number;
    policy: ClosurePolicy;
    reason: string;
  }) => void;
  onReopenClosure: (closureId: string) => void;
}

export function CoordinatorView({
  halls,
  bookings,
  closures,
  auditLogs,
  onApplyClosure,
  onReopenClosure,
}: CoordinatorViewProps) {
  const windowDates = useMemo(() => getBookingWindowDates(), []);
  const [activeTab, setActiveTab] = useState<CoordinatorTab>('halls');
  const [selectedDate, setSelectedDate] = useState<string>(windowDates[0].date);
  const [closureModalConfig, setClosureModalConfig] = useState<{
    open: boolean;
    initialScope: 'ALL' | string;
    initialDate: string;
  }>({
    open: false,
    initialScope: 'ALL',
    initialDate: SIMULATED_TODAY,
  });

  // Bookings filter state
  const [bookingsHallFilter, setBookingsHallFilter] = useState<string>('ALL');
  const [bookingsDateFilter, setBookingsDateFilter] = useState<string>('ALL');

  const activeClosures = useMemo(
    () => closures.filter((c) => c.isActive),
    [closures]
  );

  const totalConfirmedOnDate = useMemo(
    () =>
      bookings.filter((b) => b.date === selectedDate && b.status === 'Confirmed')
        .length,
    [bookings, selectedDate]
  );

  const filteredAllBookings = useMemo(() => {
    return bookings
      .filter((b) => {
        if (bookingsHallFilter !== 'ALL' && b.hallId !== bookingsHallFilter) {
          return false;
        }
        if (bookingsDateFilter !== 'ALL' && b.date !== bookingsDateFilter) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return a.startHour - b.startHour;
      });
  }, [bookings, bookingsHallFilter, bookingsDateFilter]);

  return (
    <div className="space-y-5">
      {/* Coordinator Sub-Navigation */}
      <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('halls')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'halls'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
            }`}
          >
            <Building2 className="w-4 h-4 shrink-0" />
            <span>إدارة القاعات والإغلاقات</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('bookings')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'bookings'
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <ClipboardList className="w-4 h-4 shrink-0" />
            <span>جميع الحجوزات</span>
            <span
              className={`inline-flex items-center justify-center min-w-[22px] h-5 px-1.5 rounded-md text-xs font-bold tabular-nums ${
                activeTab === 'bookings'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              {bookings.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('audit')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'audit'
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <History className="w-4 h-4 shrink-0" />
            <span>سجل الإجراءات</span>
            <span
              className={`inline-flex items-center justify-center min-w-[22px] h-5 px-1.5 rounded-md text-xs font-bold tabular-nums ${
                activeTab === 'audit'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              {auditLogs.length}
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={() =>
            setClosureModalConfig({
              open: true,
              initialScope: 'ALL',
              initialDate: selectedDate,
            })
          }
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Lock className="w-4 h-4 shrink-0" />
          <span>إغلاق قاعة</span>
        </button>
      </div>

      {activeTab === 'halls' && (
        <div className="space-y-6">
          {/* Operational Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <p className="text-xs text-slate-500 font-medium">إجمالي قاعات التدريب</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
                {halls.length} قاعات
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <p className="text-xs text-slate-500 font-medium">
                الحجوزات المؤكدة ({formatShortDateAr(selectedDate)})
              </p>
              <p className="text-2xl font-extrabold text-emerald-700 mt-1 tabular-nums">
                {totalConfirmedOnDate} حجوزات
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <p className="text-xs text-slate-500 font-medium">قرارات الإغلاق النشطة</p>
              <p className="text-2xl font-extrabold text-rose-700 mt-1 tabular-nums">
                {activeClosures.length} {activeClosures.length === 1 ? 'إغلاق' : 'إغلاقات'}
              </p>
            </div>
          </div>

          {/* Date Selector for Matrix Inspection */}
          <section className="space-y-2.5">
            <h2 className="text-sm sm:text-base font-bold text-slate-900">
              استعراض حالة القاعات ليوم:
            </h2>
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {windowDates.map((d) => {
                const isActive = d.date === selectedDate;
                return (
                  <button
                    key={d.date}
                    type="button"
                    onClick={() => setSelectedDate(d.date)}
                    className={`min-w-[104px] px-3.5 py-2.5 rounded-xl border text-center transition-colors shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-white border-slate-200 text-slate-800 hover:border-slate-400'
                    }`}
                  >
                    <div className="text-xs sm:text-sm font-bold">{d.primaryLabel}</div>
                    <div
                      className={`text-[11px] mt-0.5 tabular-nums ${
                        isActive ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {d.secondaryLabel}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Live Hall Matrix Table */}
          <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-slate-900">
                حالة القاعات الخمس — {formatDateAr(selectedDate)}
              </h3>
              <span className="text-xs text-slate-500">
                انقر على إغلاق لتعطيل قاعة أو إعادة فتح لاستعادتها فوراً
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                    <th className="py-3 px-4">القاعة</th>
                    <th className="py-3 px-4">الموقع والسعة</th>
                    <th className="py-3 px-4">الحالة في هذا اليوم</th>
                    <th className="py-3 px-4">الحجوزات المؤكدة</th>
                    <th className="py-3 px-4 text-left">الإجراء</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {halls.map((hall) => {
                    const closedHoursCount = SLOT_HOURS.filter((h) =>
                      Boolean(getSlotClosureRule(closures, hall.id, selectedDate, h))
                    ).length;

                    const hallConfirmedCount = bookings.filter(
                      (b) =>
                        b.hallId === hall.id &&
                        b.date === selectedDate &&
                        b.status === 'Confirmed'
                    ).length;

                    const matchingClosureOnDay = closures.find(
                      (c) =>
                        c.isActive &&
                        (c.scope === 'ALL' || c.scope === hall.id) &&
                        selectedDate >= c.startDate &&
                        selectedDate <= c.endDate
                    );

                    const statusBadge =
                      closedHoursCount === SLOT_HOURS.length ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                          <Lock className="w-3 h-3" />
                          <span>مغلقة بالكامل</span>
                        </span>
                      ) : closedHoursCount > 0 ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold tabular-nums">
                          <Lock className="w-3 h-3" />
                          <span>مغلقة جزئياً ({closedHoursCount} س)</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                          <span>متاحة</span>
                        </span>
                      );

                    return (
                      <tr key={hall.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <span className="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center shrink-0">
                              {hall.code}
                            </span>
                            <span className="font-bold text-slate-900">{hall.name}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs sm:text-sm text-slate-600 tabular-nums">
                          {hall.floor} · {hall.capacity} مقعداً
                        </td>
                        <td className="py-3.5 px-4">{statusBadge}</td>
                        <td className="py-3.5 px-4 text-sm font-bold text-slate-800 tabular-nums">
                          {hallConfirmedCount}
                        </td>
                        <td className="py-3.5 px-4 text-left">
                          <div className="inline-flex items-center gap-2">
                            {matchingClosureOnDay && (
                              <button
                                type="button"
                                onClick={() => onReopenClosure(matchingClosureOnDay.id)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold transition-colors cursor-pointer"
                              >
                                <LockOpen className="w-3.5 h-3.5" />
                                <span>إعادة فتح</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                setClosureModalConfig({
                                  open: true,
                                  initialScope: hall.id,
                                  initialDate: selectedDate,
                                })
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
                            >
                              <Lock className="w-3.5 h-3.5 text-rose-600" />
                              <span>إغلاق</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Active Closures List */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-slate-900">
                الإغلاقات النشطة والمجدولة
              </h3>
              <span className="text-xs text-slate-500 tabular-nums">
                {activeClosures.length} قواعد نشطة
              </span>
            </div>

            {activeClosures.length === 0 ? (
              <p className="text-sm text-slate-500 py-3">
                جميع القاعات متاحة حالياً ولا توجد أي إغلاقات نشطة.
              </p>
            ) : (
              <div className="space-y-2.5">
                {activeClosures.map((rule) => {
                  const targetName =
                    rule.scope === 'ALL'
                      ? 'جميع القاعات (5 قاعات)'
                      : halls.find((h) => h.id === rule.scope)?.name ?? rule.scope;

                  const dateLabel =
                    rule.startDate === rule.endDate
                      ? formatShortDateAr(rule.startDate)
                      : `من ${formatShortDateAr(rule.startDate)} إلى ${formatShortDateAr(
                          rule.endDate
                        )}`;

                  return (
                    <div
                      key={rule.id}
                      className="p-4 rounded-xl border border-rose-200 bg-rose-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-slate-900">
                            {targetName}
                          </span>
                          <span className="text-xs font-bold text-rose-700 tabular-nums">
                            ({dateLabel} · {formatHourAr(rule.startHour)} –{' '}
                            {formatHourAr(rule.endHour)})
                          </span>
                        </div>
                        <p className="text-xs text-slate-700">
                          السبب: {rule.reason} · السياسة:{' '}
                          {rule.policyApplied === 'AUTO_CANCEL'
                            ? 'إلغاء الحجوزات القائمة وإعادة الرصيد'
                            : 'الإبقاء على الحجوزات القائمة ومنع الجديد فقط'}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => onReopenClosure(rule.id)}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-emerald-300 hover:bg-emerald-50 text-emerald-800 text-xs font-bold transition-colors shrink-0 cursor-pointer"
                      >
                        <LockOpen className="w-3.5 h-3.5" />
                        <span>إعادة فتح القاعة</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {activeTab === 'bookings' && (
        <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-slate-900">
              سجل حجوزات الموظفين ({filteredAllBookings.length})
            </h2>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={bookingsDateFilter}
                onChange={(e) => setBookingsDateFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
              >
                <option value="ALL">كل الأيام</option>
                {windowDates.map((d) => (
                  <option key={d.date} value={d.date}>
                    {d.fullLabel}
                  </option>
                ))}
              </select>

              <select
                value={bookingsHallFilter}
                onChange={(e) => setBookingsHallFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
              >
                <option value="ALL">كل القاعات</option>
                {halls.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                  <th className="py-3 px-4">الموظف</th>
                  <th className="py-3 px-4">القاعة</th>
                  <th className="py-3 px-4">التاريخ</th>
                  <th className="py-3 px-4">الفترة</th>
                  <th className="py-3 px-4">البرنامج / الموضوع</th>
                  <th className="py-3 px-4">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                {filteredAllBookings.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500">
                      لا توجد حجوزات مطابقة لعوامل التصفية الحالية.
                    </td>
                  </tr>
                ) : (
                  filteredAllBookings.map((b) => {
                    const hall = halls.find((h) => h.id === b.hallId);
                    const statusLabel =
                      b.status === 'Confirmed'
                        ? 'مؤكد'
                        : b.status === 'Cancelled'
                        ? 'ملغي'
                        : 'مغلق بقرار المنسق';
                    const statusClass =
                      b.status === 'Confirmed'
                        ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                        : b.status === 'Cancelled'
                        ? 'text-slate-600 bg-slate-100 border-slate-200'
                        : 'text-rose-700 bg-rose-50 border-rose-200';

                    return (
                      <tr key={b.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900">{b.employeeName}</div>
                          <div className="text-xs text-slate-500">{b.department}</div>
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-800">
                          {hall?.name ?? b.hallId}
                        </td>
                        <td className="py-3 px-4 text-slate-700 tabular-nums">
                          {formatDateAr(b.date)}
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-800 tabular-nums">
                          {formatSlotRangeAr(b.startHour)}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {b.topic || '—'}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-block text-xs font-bold px-2.5 py-1 rounded-lg border ${statusClass}`}
                          >
                            {statusLabel}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {activeTab === 'audit' && (
        <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-base font-bold text-slate-900">
              سجل الإجراءات التشغيلية للمنسق
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              توثيق زمني لجميع عمليات إغلاق القاعات وإعادة فتحها والسياسات المطبقة.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                  <th className="py-3 px-4">الوقت</th>
                  <th className="py-3 px-4">الإجراء</th>
                  <th className="py-3 px-4">القاعات المشمولة</th>
                  <th className="py-3 px-4">الفترة</th>
                  <th className="py-3 px-4">السياسة المطبقة</th>
                  <th className="py-3 px-4">الحجوزات المتأثرة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 text-slate-600 tabular-nums whitespace-nowrap">
                      {formatTimestampAr(log.timestamp)}
                    </td>
                    <td className="py-3 px-4 font-bold">
                      {log.action === 'ENABLE_CLOSURE' ? (
                        <span className="text-rose-700">إغلاق قاعات</span>
                      ) : (
                        <span className="text-emerald-700">إعادة فتح قاعات</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-800">
                      {log.targetHallNames.join('، ')}
                    </td>
                    <td className="py-3 px-4 text-slate-600 tabular-nums">
                      {log.dateRangeLabel}
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      {log.policyApplied === 'AUTO_CANCEL'
                        ? 'إلغاء الحجوزات القائمة تلقائياً'
                        : log.policyApplied === 'PRESERVE_EXISTING'
                        ? 'الإبقاء على الحجوزات القائمة'
                        : '—'}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900 tabular-nums">
                      {log.affectedBookingsCount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Closure Configuration Modal */}
      {closureModalConfig.open && (
        <ClosureModal
          halls={halls}
          bookings={bookings}
          initialScope={closureModalConfig.initialScope}
          initialDate={closureModalConfig.initialDate}
          onClose={() =>
            setClosureModalConfig((prev) => ({ ...prev, open: false }))
          }
          onConfirm={(params) => {
            onApplyClosure(params);
            setClosureModalConfig((prev) => ({ ...prev, open: false }));
          }}
        />
      )}
    </div>
  );
}

interface ClosureModalProps {
  halls: Hall[];
  bookings: Booking[];
  initialScope: 'ALL' | string;
  initialDate: string;
  onClose: () => void;
  onConfirm: (params: {
    scope: 'ALL' | string;
    startDate: string;
    endDate: string;
    startHour: number;
    endHour: number;
    policy: ClosurePolicy;
    reason: string;
  }) => void;
}

function ClosureModal({
  halls,
  bookings,
  initialScope,
  initialDate,
  onClose,
  onConfirm,
}: ClosureModalProps) {
  const windowDates = useMemo(() => getBookingWindowDates(), []);
  const [scope, setScope] = useState<'ALL' | string>(initialScope);
  const [timingMode, setTimingMode] = useState<'immediate' | 'scheduled'>('scheduled');
  const [startDate, setStartDate] = useState<string>(initialDate);
  const [endDate, setEndDate] = useState<string>(initialDate);
  const [startHour, setStartHour] = useState<number>(OPERATING_START_HOUR);
  const [endHour, setEndHour] = useState<number>(OPERATING_END_HOUR);
  const [policy, setPolicy] = useState<ClosurePolicy>('AUTO_CANCEL');
  const [reason, setReason] = useState<string>('إغلاق إداري / صيانة وتجهيز');

  const effectiveStartDate = timingMode === 'immediate' ? SIMULATED_TODAY : startDate;
  const effectiveEndDate =
    timingMode === 'immediate'
      ? SIMULATED_TODAY
      : endDate >= startDate
      ? endDate
      : startDate;

  const impactedBookings = useMemo(() => {
    return bookings.filter(
      (b) =>
        b.status === 'Confirmed' &&
        (scope === 'ALL' || b.hallId === scope) &&
        b.date >= effectiveStartDate &&
        b.date <= effectiveEndDate &&
        b.startHour >= startHour &&
        b.startHour < endHour
    );
  }, [bookings, scope, effectiveStartDate, effectiveEndDate, startHour, endHour]);

  const handleSubmit = () => {
    onConfirm({
      scope,
      startDate: effectiveStartDate,
      endDate: effectiveEndDate,
      startHour,
      endHour,
      policy,
      reason: reason.trim() || 'إغلاق من قبل المنسق',
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="إغلاق قاعة أو جدولة إغلاق"
    >
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-xl p-5 sm:p-6 space-y-5 shadow-xl my-auto">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center justify-center">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">
              إغلاق قاعة
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
            aria-label="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Target Hall Selection */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">
            1. تحديد القاعة المستهدفة
          </label>
          <select
            value={scope}
            onChange={(e) => setScope(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
          >
            <option value="ALL">جميع القاعات ({halls.length} قاعات)</option>
            {halls.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name} — {h.floor} ({h.capacity} مقعداً)
              </option>
            ))}
          </select>
        </div>

        {/* Timing Mode */}
        <div className="space-y-3">
          <label className="block text-xs font-bold text-slate-700">
            2. توقيت الإغلاق
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setTimingMode('immediate')}
              className={`px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                timingMode === 'immediate'
                  ? 'bg-slate-900 border-slate-900 text-white'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              إغلاق فوري لليوم ({formatShortDateAr(SIMULATED_TODAY)})
            </button>
            <button
              type="button"
              onClick={() => setTimingMode('scheduled')}
              className={`px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-bold transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                timingMode === 'scheduled'
                  ? 'bg-slate-900 border-slate-900 text-white'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <CalendarRange className="w-4 h-4" />
              <span>إغلاق مجدول (تاريخ محدد)</span>
            </button>
          </div>

          {timingMode === 'scheduled' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  من تاريخ
                </label>
                <select
                  value={startDate}
                  onChange={(e) => {
                    const val = e.target.value;
                    setStartDate(val);
                    if (endDate < val) setEndDate(val);
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-900"
                >
                  {windowDates.map((d) => (
                    <option key={d.date} value={d.date}>
                      {d.fullLabel}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  إلى تاريخ
                </label>
                <select
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-900"
                >
                  {windowDates
                    .filter((d) => d.date >= startDate)
                    .map((d) => (
                      <option key={d.date} value={d.date}>
                        {d.fullLabel}
                      </option>
                    ))}
                </select>
              </div>
            </div>
          )}

          {/* Hour range */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                من الساعة
              </label>
              <select
                value={startHour}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setStartHour(val);
                  if (endHour <= val) setEndHour(val + 1);
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-900 tabular-nums"
              >
                {SLOT_HOURS.map((h) => (
                  <option key={h} value={h}>
                    {formatHourAr(h)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                إلى الساعة
              </label>
              <select
                value={endHour}
                onChange={(e) => setEndHour(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-900 tabular-nums"
              >
                {SLOT_HOURS.filter((h) => h >= startHour).map((h) => (
                  <option key={h + 1} value={h + 1}>
                    {formatHourAr(h + 1)}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Reason */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">
            3. سبب الإغلاق
          </label>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="مثال: صيانة القاعة أو فعالية تدريبية كبرى"
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
          />
        </div>

        {/* Mandatory Policy Selection */}
        <div className="space-y-2.5">
          <label className="block text-xs font-bold text-slate-700">
            4. سياسة التعامل مع الحجوزات القائمة (إلزامي)
          </label>

          <label
            className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
              policy === 'AUTO_CANCEL'
                ? 'border-rose-300 bg-rose-50/70'
                : 'border-slate-200 bg-white hover:bg-slate-50'
            }`}
          >
            <input
              type="radio"
              name="closurePolicy"
              value="AUTO_CANCEL"
              checked={policy === 'AUTO_CANCEL'}
              onChange={() => setPolicy('AUTO_CANCEL')}
              className="mt-1 accent-rose-600"
            />
            <div>
              <div className="text-xs sm:text-sm font-bold text-slate-900">
                إلغاء الحجوزات القائمة تلقائياً وإعادة الرصيد للموظفين
              </div>
              <div className="text-xs text-slate-600 mt-0.5">
                تتحول الحجوزات المتعارضة إلى «مغلق بقرار المنسق» ويعود الرصيد اليومي للموظفين فوراً.
              </div>
            </div>
          </label>

          <label
            className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
              policy === 'PRESERVE_EXISTING'
                ? 'border-slate-900 bg-slate-50'
                : 'border-slate-200 bg-white hover:bg-slate-50'
            }`}
          >
            <input
              type="radio"
              name="closurePolicy"
              value="PRESERVE_EXISTING"
              checked={policy === 'PRESERVE_EXISTING'}
              onChange={() => setPolicy('PRESERVE_EXISTING')}
              className="mt-1 accent-slate-900"
            />
            <div>
              <div className="text-xs sm:text-sm font-bold text-slate-900">
                الإبقاء على الحجوزات القائمة ومنع الحجوزات الجديدة فقط
              </div>
              <div className="text-xs text-slate-600 mt-0.5">
                تبقى الحجوزات المؤكدة سارية في مواعيدها، وتُغلق الساعات الشاغرة أمام أي حجز جديد.
              </div>
            </div>
          </label>
        </div>

        {/* Live Impact Preview Counter */}
        <div
          className={`p-3.5 rounded-xl border flex items-center gap-2.5 text-xs sm:text-sm font-semibold tabular-nums ${
            impactedBookings.length > 0
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : 'bg-slate-50 border-slate-200 text-slate-700'
          }`}
        >
          <AlertTriangle
            className={`w-4 h-4 shrink-0 ${
              impactedBookings.length > 0 ? 'text-amber-600' : 'text-slate-400'
            }`}
          />
          <span>
            عدد الحجوزات المؤكدة المتعارضة مع هذا النطاق:{' '}
            <strong>{impactedBookings.length}</strong>{' '}
            {impactedBookings.length === 1 ? 'حجز' : 'حجوزات'}
          </span>
        </div>

        {/* Footer Actions */}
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
            onClick={handleSubmit}
            className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer"
          >
            تأكيد تنفيذ الإغلاق
          </button>
        </div>
      </div>
    </div>
  );
}
