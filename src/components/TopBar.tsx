import { Building2, RotateCcw, ShieldCheck, User, Users } from 'lucide-react';
import { UserRole } from '../types/booking';
import {
  EMPLOYEE_PROFILES,
  SIMULATED_HOUR,
  SIMULATED_MINUTE,
  SIMULATED_TODAY,
  formatShortDateAr,
} from '../data/seedData';

interface TopBarProps {
  role: UserRole;
  activeEmployeeId: string;
  onSelectEmployee: (employeeId: string) => void;
  onSelectCoordinator: () => void;
  onResetDemo: () => void;
}

export function TopBar({
  role,
  activeEmployeeId,
  onSelectEmployee,
  onSelectCoordinator,
  onResetDemo,
}: TopBarProps) {
  const formattedClock = `${SIMULATED_HOUR > 12 ? SIMULATED_HOUR - 12 : SIMULATED_HOUR}:${String(
    SIMULATED_MINUTE
  ).padStart(2, '0')} ${SIMULATED_HOUR >= 12 ? 'م' : 'ص'}`;

  return (
    <header className="bg-white border-b border-slate-200 md:sticky md:top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
        {/* Brand & Virtual Clock Info */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
              حجز قاعات التدريب — المركز
            </h1>
            <p className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
              <span>
                التاريخ الافتراضي: {formatShortDateAr(SIMULATED_TODAY)} · {formattedClock}
              </span>
              <span aria-hidden="true">·</span>
              <span>ساعات العمل: 8 ص – 10 م</span>
            </p>
          </div>
        </div>

        {/* Role Switcher & Reset Demo Button */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-xl"
            role="group"
            aria-label="تبديل الدور"
          >
            {EMPLOYEE_PROFILES.map((emp, idx) => {
              const isSelected = role === 'employee' && activeEmployeeId === emp.id;
              const isSecond = idx > 0;
              return (
                <button
                  key={emp.id}
                  type="button"
                  onClick={() => onSelectEmployee(emp.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? isSecond
                        ? 'bg-sky-700 text-white shadow-xs'
                        : 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {isSecond ? (
                    <Users className="w-4 h-4 shrink-0" />
                  ) : (
                    <User className="w-4 h-4 shrink-0" />
                  )}
                  <span>
                    {isSecond ? `موظف آخر (${emp.name})` : `أنا موظف (${emp.name})`}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={onSelectCoordinator}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                role === 'coordinator'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>أنا المنسق</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onResetDemo}
            title="إعادة ضبط البيانات التجريبية"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-slate-500 shrink-0" />
            <span>إعادة ضبط البيانات</span>
          </button>
        </div>
      </div>
    </header>
  );
}
