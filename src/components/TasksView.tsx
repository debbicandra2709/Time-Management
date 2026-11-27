import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  calculateDurationMinutes,
  formatDuration,
  formatIndonesianDate,
  getTodayDateString,
  QUADRANT_ORDER,
  QUADRANTS,
} from '../lib/coveyAnalytics';
import { BLUEPRINT_LIMITS, QuadrantId, TaskItem } from '../types';

interface TasksViewProps {
  tasks: TaskItem[];
  selectedDate: string;
  onSelectDate: (date: string) => void;
  onCreateTask: (input: {
    title: string;
    date: string;
    startTime: string;
    endTime: string;
    durationMinutes: number;
    quadrant: QuadrantId;
    notes: string;
  }) => Promise<void>;
  onUpdateTask: (
    taskId: string,
    input: {
      title: string;
      date: string;
      startTime: string;
      endTime: string;
      durationMinutes: number;
      quadrant: QuadrantId;
      notes: string;
      completed: boolean;
    },
  ) => Promise<void>;
  onToggleComplete: (task: TaskItem) => Promise<void>;
  onDeleteTask: (taskId: string) => Promise<void>;
  isGuest: boolean;
}

const WEEKDAY_HEADERS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

function getMonthDaysGrid(year: number, monthIndex: number): (string | null)[] {
  const firstDay = new Date(year, monthIndex, 1);
  const lastDay = new Date(year, monthIndex + 1, 0);
  const startOffset = (firstDay.getDay() + 6) % 7;
  const totalDays = lastDay.getDate();

  const cells: (string | null)[] = [];
  for (let i = 0; i < startOffset; i++) {
    cells.push(null);
  }
  for (let day = 1; day <= totalDays; day++) {
    const mm = String(monthIndex + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    cells.push(`${year}-${mm}-${dd}`);
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  return cells;
}

export const TasksView: React.FC<TasksViewProps> = ({
  tasks,
  selectedDate,
  onSelectDate,
  onCreateTask,
  onUpdateTask,
  onToggleComplete,
  onDeleteTask,
  isGuest,
}) => {
  const todayStr = getTodayDateString();
  const initialDateParts = selectedDate.split('-').map(Number);
  const [viewYear, setViewYear] = useState(
    initialDateParts[0] || new Date().getFullYear(),
  );
  const [viewMonth, setViewMonth] = useState(
    (initialDateParts[1] || new Date().getMonth() + 1) - 1,
  );

  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [quadrant, setQuadrant] = useState<QuadrantId>('Q2');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const monthLabel = useMemo(() => {
    return new Intl.DateTimeFormat('id-ID', {
      month: 'long',
      year: 'numeric',
    }).format(new Date(viewYear, viewMonth, 1));
  }, [viewYear, viewMonth]);

  const calendarCells = useMemo(
    () => getMonthDaysGrid(viewYear, viewMonth),
    [viewYear, viewMonth],
  );

  const tasksByDate = useMemo(() => {
    const map = new Map<string, TaskItem[]>();
    for (const task of tasks) {
      const list = map.get(task.date) ?? [];
      list.push(task);
      map.set(task.date, list);
    }
    for (const [key, list] of map.entries()) {
      list.sort((a, b) => a.startTime.localeCompare(b.startTime));
      map.set(key, list);
    }
    return map;
  }, [tasks]);

  const selectedDayTasks = tasksByDate.get(selectedDate) ?? [];
  const selectedDayMinutes = selectedDayTasks.reduce(
    (sum, t) => sum + t.durationMinutes,
    0,
  );

  const calculatedDuration = calculateDurationMinutes(startTime, endTime);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleJumpToday = () => {
    const [y, m] = todayStr.split('-').map(Number);
    setViewYear(y);
    setViewMonth(m - 1);
    onSelectDate(todayStr);
  };

  const resetForm = () => {
    setEditingTaskId(null);
    setTitle('');
    setStartTime('09:00');
    setEndTime('10:00');
    setQuadrant('Q2');
    setNotes('');
    setFormError(null);
  };

  const startEdit = (task: TaskItem) => {
    setEditingTaskId(task.id);
    setTitle(task.title);
    setStartTime(task.startTime);
    setEndTime(task.endTime);
    setQuadrant(task.quadrant);
    setNotes(task.notes);
    setFormError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedTitle = title.trim();
    const trimmedNotes = notes.trim();

    if (
      trimmedTitle.length < BLUEPRINT_LIMITS.TITLE_MIN ||
      trimmedTitle.length > BLUEPRINT_LIMITS.TITLE_MAX
    ) {
      setFormError('Nama aktivitas wajib diisi.');
      return;
    }

    if (
      !BLUEPRINT_LIMITS.TIME_PATTERN.test(startTime) ||
      !BLUEPRINT_LIMITS.TIME_PATTERN.test(endTime)
    ) {
      setFormError('Format jam tidak valid.');
      return;
    }

    const durationMinutes = calculateDurationMinutes(startTime, endTime);
    if (
      durationMinutes < BLUEPRINT_LIMITS.DURATION_MIN ||
      durationMinutes > BLUEPRINT_LIMITS.DURATION_MAX
    ) {
      setFormError('Jam selesai harus lebih akhir dari jam mulai.');
      return;
    }

    if (trimmedNotes.length > BLUEPRINT_LIMITS.NOTES_MAX) {
      setFormError(`Catatan maksimal ${BLUEPRINT_LIMITS.NOTES_MAX} karakter.`);
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingTaskId) {
        const existingTask = tasks.find((t) => t.id === editingTaskId);
        await onUpdateTask(editingTaskId, {
          title: trimmedTitle,
          date: selectedDate,
          startTime,
          endTime,
          durationMinutes,
          quadrant,
          notes: trimmedNotes,
          completed: existingTask?.completed ?? false,
        });
      } else {
        await onCreateTask({
          title: trimmedTitle,
          date: selectedDate,
          startTime,
          endTime,
          durationMinutes,
          quadrant,
          notes: trimmedNotes,
        });
      }
      resetForm();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Gagal menyimpan aktivitas.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          List Your Tasks
        </h1>
        {isGuest && (
          <span className="text-xs text-amber-700 dark:text-amber-300">
            Mode Guest · Data tidak tersimpan
          </span>
        )}
      </div>

      {/* 2-Column Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Calendar */}
        <section className="xl:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 lg:p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 capitalize">
              {monthLabel}
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrevMonth}
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors"
                aria-label="Bulan sebelumnya"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleJumpToday}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0"
              >
                Hari Ini
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors"
                aria-label="Bulan berikutnya"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center">
            {WEEKDAY_HEADERS.map((day) => (
              <div
                key={day}
                className="text-xs font-medium text-slate-400 dark:text-slate-500 py-1"
              >
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {calendarCells.map((dateStr, idx) => {
              if (!dateStr) {
                return (
                  <div
                    key={`empty-${idx}`}
                    className="h-20 rounded-lg bg-slate-50/40 dark:bg-slate-950/30"
                  />
                );
              }

              const dayNumber = Number(dateStr.split('-')[2]);
              const dayTasks = tasksByDate.get(dateStr) ?? [];
              const dayMinutes = dayTasks.reduce(
                (acc, item) => acc + item.durationMinutes,
                0,
              );
              const isSelected = dateStr === selectedDate;
              const isToday = dateStr === todayStr;

              const presentQuadrants = QUADRANT_ORDER.filter((q) =>
                dayTasks.some((t) => t.quadrant === q),
              );

              return (
                <button
                  key={dateStr}
                  type="button"
                  onClick={() => {
                    onSelectDate(dateStr);
                    if (editingTaskId) resetForm();
                  }}
                  className={`h-20 rounded-lg p-2 flex flex-col justify-between text-left border transition-colors ${
                    isSelected
                      ? 'bg-[#0F2547] dark:bg-sky-500 text-white dark:text-slate-950 border-[#0F2547] dark:border-sky-400'
                      : isToday
                        ? 'bg-blue-50/60 dark:bg-sky-950/30 border-blue-300 dark:border-sky-800 text-slate-900 dark:text-slate-100 hover:bg-blue-50 dark:hover:bg-sky-950/50'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-sm font-semibold tabular-nums">
                      {dayNumber}
                    </span>
                    {dayTasks.length > 0 && (
                      <span
                        className={`text-[11px] font-mono tabular-nums ${
                          isSelected
                            ? 'text-slate-200 dark:text-slate-900'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {dayTasks.length}
                      </span>
                    )}
                  </div>

                  {dayTasks.length > 0 ? (
                    <div className="space-y-1 w-full">
                      <div className="flex items-center gap-1">
                        {presentQuadrants.map((q) => (
                          <span
                            key={q}
                            className="h-1 flex-1 rounded-sm"
                            style={{
                              backgroundColor: isSelected
                                ? 'rgba(255,255,255,0.75)'
                                : QUADRANTS[q].dotColor,
                            }}
                          />
                        ))}
                      </div>
                      <div
                        className={`text-[10px] font-mono tabular-nums truncate ${
                          isSelected
                            ? 'text-slate-200 dark:text-slate-900'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {formatDuration(dayMinutes)}
                      </div>
                    </div>
                  ) : (
                    <div className="text-[10px] opacity-0">0m</div>
                  )}
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            {QUADRANT_ORDER.map((qId) => (
              <span key={qId} className="inline-flex items-center gap-1.5">
                <span
                  className="w-2 h-2 rounded-sm inline-block"
                  style={{ backgroundColor: QUADRANTS[qId].dotColor }}
                />
                {qId} · {QUADRANTS[qId].title}
              </span>
            ))}
          </div>
        </section>

        {/* Form & Selected Date Tasks */}
        <section className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 lg:p-6 space-y-5">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3.5">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {formatIndonesianDate(selectedDate)}
            </h2>
            <span className="text-xs font-mono tabular-nums text-[#0F2547] dark:text-sky-400 font-semibold">
              {formatDuration(selectedDayMinutes)} · {selectedDayTasks.length} tugas
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {editingTaskId ? 'Edit Aktivitas' : 'Aktivitas Baru'}
              </span>
              {editingTaskId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                >
                  <X className="w-3.5 h-3.5" />
                  Batal
                </button>
              )}
            </div>

            <input
              id="task-title"
              type="text"
              value={title}
              maxLength={BLUEPRINT_LIMITS.TITLE_MAX}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Nama aktivitas..."
              aria-label="Nama aktivitas"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
              required
            />

            <div className="grid grid-cols-5 gap-2 items-center">
              <div className="col-span-2">
                <input
                  id="task-start"
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  aria-label="Jam mulai"
                  className="w-full px-2.5 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  required
                />
              </div>
              <div className="col-span-2">
                <input
                  id="task-end"
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  aria-label="Jam selesai"
                  className="w-full px-2.5 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  required
                />
              </div>
              <div className="col-span-1 text-right text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                {calculatedDuration > 0 ? formatDuration(calculatedDuration) : '—'}
              </div>
            </div>

            {/* Quadrant selector */}
            <div className="grid grid-cols-2 gap-2">
              {QUADRANT_ORDER.map((qId) => {
                const meta = QUADRANTS[qId];
                const active = quadrant === qId;
                return (
                  <button
                    key={qId}
                    type="button"
                    onClick={() => setQuadrant(qId)}
                    className={`px-3 py-2 rounded-lg border text-left transition-colors ${
                      active
                        ? 'bg-[#0F2547] dark:bg-sky-500 text-white dark:text-slate-950 border-[#0F2547] dark:border-sky-400'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="text-xs font-semibold">{meta.shortLabel}</div>
                    <div className="text-[11px] opacity-90 truncate">{meta.title}</div>
                  </button>
                );
              })}
            </div>

            <input
              id="task-notes"
              type="text"
              value={notes}
              maxLength={BLUEPRINT_LIMITS.NOTES_MAX}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Catatan singkat (opsional)"
              aria-label="Catatan singkat"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />

            {formError && (
              <div className="text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 rounded-lg px-3 py-2">
                {formError}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 rounded-lg bg-[#0F2547] hover:bg-[#173666] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>
                {isSubmitting
                  ? 'Menyimpan...'
                  : editingTaskId
                    ? 'Simpan Perubahan'
                    : 'Tambah Aktivitas'}
              </span>
            </button>
          </form>

          {/* Daily Task List */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
            {selectedDayTasks.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400 dark:text-slate-500">
                Belum ada aktivitas di tanggal ini.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {selectedDayTasks.map((task) => {
                  const qMeta = QUADRANTS[task.quadrant];
                  return (
                    <div
                      key={task.id}
                      className="py-3 flex items-start justify-between gap-3"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <button
                          type="button"
                          onClick={() => void onToggleComplete(task)}
                          className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                            task.completed
                              ? 'bg-[#0F2547] dark:bg-sky-500 border-[#0F2547] dark:border-sky-500 text-white dark:text-slate-950'
                              : 'border-slate-300 dark:border-slate-600 hover:border-[#0F2547] dark:hover:border-sky-400'
                          }`}
                          aria-label={
                            task.completed ? 'Tandai belum selesai' : 'Tandai selesai'
                          }
                        >
                          {task.completed && <Check className="w-3 h-3" />}
                        </button>

                        <div className="min-w-0">
                          <div
                            className={`text-sm font-medium break-words ${
                              task.completed
                                ? 'line-through text-slate-400 dark:text-slate-500'
                                : 'text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            {task.title}
                          </div>
                          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                            <span>
                              {task.startTime}–{task.endTime}
                            </span>
                            <span>·</span>
                            <span>{formatDuration(task.durationMinutes)}</span>
                            <span>·</span>
                            <span
                              className={`font-sans font-medium ${qMeta.textAccentLight} ${qMeta.textAccentDark}`}
                            >
                              {qMeta.shortLabel}
                            </span>
                          </div>
                          {task.notes && (
                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 break-words">
                              {task.notes}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEdit(task)}
                          className="p-1.5 rounded-md text-slate-400 hover:text-[#0F2547] dark:hover:text-sky-400 transition-colors"
                          aria-label={`Edit ${task.title}`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void onDeleteTask(task.id)}
                          className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                          aria-label={`Hapus ${task.title}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
