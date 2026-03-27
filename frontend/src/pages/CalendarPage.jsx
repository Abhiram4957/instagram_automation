import { useEffect, useState } from 'react';

import dayjs from 'dayjs';
import { Clock3 } from 'lucide-react';

import { apiRequest } from '../api/client';
import { CalendarGrid } from '../components/CalendarGrid';
import { StatusBadge } from '../components/StatusBadge';
import { useAppAuth } from '../providers/auth-context';
import { formatDateInput, formatDateTime, formatMonthKey, isSameDay } from '../utils/date';

export function CalendarPage() {
  const auth = useAppAuth();
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState(
    () => localStorage.getItem('instaflow_projectId') || ''
  );

  useEffect(() => {
    if (selectedProjectId) {
      localStorage.setItem('instaflow_projectId', selectedProjectId);
    }
  }, [selectedProjectId]);
  const [schedules, setSchedules] = useState([]);
  const [month, setMonth] = useState(dayjs().startOf('month'));
  const [selectedDate, setSelectedDate] = useState(dayjs());
  const [error, setError] = useState('');
  const [busyScheduleId, setBusyScheduleId] = useState('');
  const [draftTimes, setDraftTimes] = useState({});
  const [contentItems, setContentItems] = useState([]);
  const [selectedDraftId, setSelectedDraftId] = useState('');
  const [isScheduling, setIsScheduling] = useState(false);

  const selectedProject = projects.find((project) => project._id === selectedProjectId) || null;
  const selectedDaySchedules = schedules.filter((schedule) =>
    isSameDay(schedule.scheduledFor, selectedDate),
  );

  const loadSchedules = async () => {
    if (!selectedProjectId) {
      setSchedules([]);
      return;
    }

    const data = await apiRequest(
      `/schedule?projectId=${selectedProjectId}&month=${formatMonthKey(month)}`,
      {},
      auth,
    );
    setSchedules(data);

    setDraftTimes(
      data.reduce(
        (current, schedule) => ({
          ...current,
          [schedule._id]: formatDateInput(schedule.scheduledFor),
        }),
        {},
      ),
    );
  };

  const loadContentItems = async () => {
    if (!selectedProjectId) {
      setContentItems([]);
      return;
    }
    const data = await apiRequest(`/content?projectId=${selectedProjectId}`, {}, auth);
    setContentItems(data.filter((item) => item.status === 'draft'));
  };

  useEffect(() => {
    const run = async () => {
      try {
        const data = await apiRequest('/projects', {}, auth);
        setProjects(data);
        setSelectedProjectId((current) =>
          data.some((project) => project._id === current) ? current : data[0]?._id || '',
        );
      } catch (requestError) {
        setError(requestError.message);
      }
    };

    run();
  }, [auth]);

  useEffect(() => {
    const run = async () => {
      if (!selectedProjectId) {
        setSchedules([]);
        return;
      }

      setSchedules([]);

      try {
        const data = await apiRequest(
          `/schedule?projectId=${selectedProjectId}&month=${formatMonthKey(month)}`,
          {},
          auth,
        );
        setSchedules(data);
        setDraftTimes(
          data.reduce(
            (current, schedule) => ({
              ...current,
              [schedule._id]: formatDateInput(schedule.scheduledFor),
            }),
            {},
          ),
        );
      } catch (requestError) {
        setError(requestError.message);
      }
    };

    run();
    loadContentItems();
  }, [selectedProjectId, month, auth]);

  const handleScheduleDraft = async () => {
    if (!selectedDraftId) return;
    try {
      setIsScheduling(true);
      await apiRequest(
        '/schedule',
        {
          method: 'POST',
          body: {
            projectId: selectedProjectId,
            contentItemId: selectedDraftId,
            scheduledFor: selectedDate.hour(12).minute(0).toISOString(),
            manualOverride: true,
          },
        },
        auth
      );
      await loadSchedules();
      await loadContentItems();
      setSelectedDraftId('');
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setIsScheduling(false);
    }
  };

  const handleReschedule = async (scheduleId) => {
    try {
      setBusyScheduleId(scheduleId);
      await apiRequest(
        `/schedule/${scheduleId}`,
        {
          method: 'PATCH',
          body: {
            scheduledFor: draftTimes[scheduleId],
            manualOverride: true,
          },
        },
        auth,
      );
      await loadSchedules();
      setError('');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyScheduleId('');
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="panel glass border-primary/10 relative overflow-hidden">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between relative z-10">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-secondary opacity-60 px-1">Calendar Scope</p>
            <h2 className="mt-2 display-font text-3xl font-extrabold text-text-main">Publishing Calendar</h2>
            <p className="mt-3 text-sm text-text-muted leading-relaxed max-w-lg">
              Monitor your synchronized Instagram pipeline across all active projects and optimize posting windows.
            </p>
          </div>
          <div className="w-full max-w-xl relative">
            <select
              className="w-full rounded-xl border border-outline/20 bg-white/5 px-5 py-4 text-sm text-text-main transition-all focus:border-primary/40 hover:bg-white/10 appearance-none cursor-pointer pr-10"
              onChange={(event) => setSelectedProjectId(event.target.value)}
              value={selectedProjectId}
            >
              <option value="" className="bg-bg-dim text-text-muted">Select an Instagram project</option>
              {projects.map((project) => (
                <option key={project._id} value={project._id} className="bg-bg-dim text-text-main">
                  {project.name} {project.instagramHandle ? `(@${project.instagramHandle})` : ''}
                </option>
              ))}
            </select>
            <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-text-muted opacity-40">
              ▼
            </div>
          </div>
        </div>
        <div className="absolute -right-20 -bottom-20 pointer-events-none opacity-5 blur-[100px] w-64 h-64 bg-primary" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.45fr_0.85fr]">
        <CalendarGrid
          month={month}
          onNextMonth={() => setMonth((current) => current.add(1, 'month'))}
          onPreviousMonth={() => setMonth((current) => current.subtract(1, 'month'))}
          onSelectDate={setSelectedDate}
          schedules={schedules}
          selectedDate={selectedDate}
        />

        <div className="panel glass border-primary/5 space-y-6">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-secondary/10 text-secondary">
              <Clock3 className="h-4 w-4" />
            </div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-secondary opacity-60">Selected Day</p>
          </div>
          <div>
            <h3 className="display-font text-3xl font-extrabold text-text-main">
              {selectedDate.format('DD MMMM YYYY')}
            </h3>
            <p className="mt-2 text-xs font-bold uppercase tracking-widest text-primary opacity-60">
              {selectedProject
                ? `${selectedProject.name} · ${selectedProject.timezone || 'Asia/Kolkata'}`
                : 'Project Context Required'}
            </p>
          </div>
          {error && (
            <div className="p-3 rounded-lg bg-secondary/10 border border-secondary/20 text-[10px] font-bold text-secondary uppercase tracking-widest animate-pulse">
              {error}
            </div>
          )}

          <div className="mt-8 space-y-6">
            {selectedDaySchedules.length ? (
              selectedDaySchedules.map((schedule) => (
                <div key={schedule._id} className="rounded-2xl border border-white/5 bg-white/5 p-6 space-y-5 transition-transform hover:-translate-y-1">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="font-bold text-text-main text-lg leading-tight tracking-tight">
                        {schedule.contentItem?.title || 'Untitled Draft'}
                      </p>
                      <p className="mt-2 text-[10px] font-bold uppercase tracking-widest text-text-muted opacity-60">
                        {formatDateTime(schedule.scheduledFor)}
                      </p>
                    </div>
                    <StatusBadge status={schedule.status} />
                  </div>

                  <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/5">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-text-muted opacity-40 mb-1">AI Recommendation</p>
                      <p className="text-xs font-bold text-primary">{schedule.recommendedLabel || 'Not Optimized'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-text-muted opacity-40 mb-1">Manual Override</p>
                      <p className="text-xs font-bold text-text-main">{schedule.manualOverride ? 'Active' : 'Disabled'}</p>
                    </div>
                  </div>

                  <div className="space-y-4 pt-4 border-t border-white/5">
                    <input
                      className="w-full rounded-xl border border-outline/20 bg-white/5 px-4 py-3 text-xs text-text-main transition focus:border-primary/40"
                      onChange={(event) =>
                        setDraftTimes((current) => ({
                          ...current,
                          [schedule._id]: event.target.value,
                        }))
                      }
                      type="datetime-local"
                      value={draftTimes[schedule._id] || ''}
                    />
                    <button
                      className="secondary-button w-full"
                      onClick={() => handleReschedule(schedule._id)}
                      type="button"
                    >
                      {busyScheduleId === schedule._id ? 'Updating Pipeline...' : 'Reschedule Item'}
                    </button>
                  </div>

                  {schedule.lastError && (
                    <div className="mt-4 p-3 rounded-lg bg-secondary/10 border border-secondary/20 text-[10px] font-bold text-secondary uppercase">
                      Error: {schedule.lastError}
                    </div>
                  )}
                </div>
              ))
            ) : (
              <div className="w-full rounded-2xl border border-dashed border-white/10 bg-white/5 px-6 py-12 text-center text-sm text-text-muted opacity-60">
                No active schedules for this date.
              </div>
            )}

            {selectedProject ? (
              <div className="mt-8 border-t border-white/10 pt-8 space-y-6">
                <div>
                  <h4 className="display-font text-xl font-extrabold text-text-main">Queue a Draft</h4>
                  <p className="mt-1 text-xs text-text-muted opacity-60">Choose an approved draft to anchor into this date.</p>
                </div>
                <div className="flex gap-3">
                  <select
                    className="w-full rounded-xl border border-outline/20 bg-white/5 px-4 py-3 text-sm text-text-main transition focus:border-primary/40 hover:bg-white/10 appearance-none cursor-pointer pr-10"
                    onChange={(event) => setSelectedDraftId(event.target.value)}
                    value={selectedDraftId}
                  >
                    <option value="" className="bg-bg-dim text-text-muted">Select an available draft...</option>
                    {contentItems.map((draft) => (
                      <option key={draft._id} value={draft._id} className="bg-bg-dim text-text-main">
                        {draft.title}
                      </option>
                    ))}
                  </select>
                  <button
                    className="primary-button px-8"
                    disabled={!selectedDraftId || isScheduling}
                    onClick={handleScheduleDraft}
                    type="button"
                  >
                    {isScheduling ? '...' : 'Queue'}
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
