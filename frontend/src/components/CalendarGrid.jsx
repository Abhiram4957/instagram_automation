import dayjs from 'dayjs';
import { ChevronLeft, ChevronRight } from 'lucide-react';

import { buildCalendarDays, isSameDay } from '../utils/date';

const weekLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function CalendarGrid({
  month,
  schedules,
  selectedDate,
  onSelectDate,
  onPreviousMonth,
  onNextMonth,
}) {
  const days = buildCalendarDays(month);

  return (
    <div className="panel glass border-primary/10 relative overflow-hidden group">
      <div className="flex items-center justify-between gap-4 relative z-10">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-secondary opacity-60">Publishing View</p>
          <h2 className="mt-2 display-font text-3xl font-extrabold text-text-main">{month.format('MMMM YYYY')}</h2>
        </div>
        <div className="flex items-center gap-3">
          <button className="secondary-button px-4 py-3" onClick={onPreviousMonth} type="button">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button className="secondary-button px-4 py-3" onClick={onNextMonth} type="button">
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-7 gap-3 text-center text-[10px] font-bold uppercase tracking-[0.2em] text-text-muted opacity-40 relative z-10">
        {weekLabels.map((label) => (
          <div key={label} className="py-2">
            {label}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-3 relative z-10">
        {days.map((day) => {
          const daySchedules = schedules.filter((schedule) => isSameDay(schedule.scheduledFor, day));
          const isCurrentMonth = day.isSame(month, 'month');
          const isSelected = isSameDay(selectedDate, day);
          const isToday = day.isSame(dayjs(), 'day');

          return (
            <button
              key={day.toISOString()}
              className={[
                'min-h-[140px] rounded-2xl border p-4 text-left transition-all duration-300 relative group',
                isSelected
                  ? 'border-primary bg-primary/10 shadow-lg shadow-primary/5 scale-[1.02] z-20'
                  : 'border-white/5 bg-white/5 hover:border-primary/40 hover:bg-white/10',
                !isCurrentMonth && 'opacity-30',
              ].join(' ')}
              onClick={() => onSelectDate(day)}
              type="button"
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`display-font text-xl font-bold ${isSelected ? 'text-primary' : 'text-text-main'}`}>
                  {day.format('D')}
                </span>
                {isToday ? (
                  <span className="h-2 w-2 rounded-full bg-secondary shadow-[0_0_8px_rgba(255,176,205,0.8)] animate-pulse" />
                ) : null}
              </div>

              <div className="mt-4 space-y-2">
                {daySchedules.length ? (
                  daySchedules.slice(0, 3).map((schedule) => (
                    <div
                      key={schedule._id}
                      className={[
                        'rounded-lg px-2.5 py-1.5 text-[10px] font-bold tracking-tight border truncate transition-all',
                        isSelected 
                          ? 'bg-primary text-bg-dim border-primary/20' 
                          : 'bg-white/5 text-text-muted border-white/5 group-hover:border-primary/20',
                      ].join(' ')}
                    >
                      {schedule.contentItem?.title || 'Draft'}
                    </div>
                  ))
                ) : null}
              </div>
            </button>
          );
        })}
      </div>
      <div className="absolute -left-20 -top-20 pointer-events-none opacity-5 blur-[100px] w-64 h-64 bg-primary" />
    </div>
  );
}
