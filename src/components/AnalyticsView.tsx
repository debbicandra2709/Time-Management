import React, { useMemo, useState } from 'react';
import { ArrowUpRight, CalendarRange, Check, Lightbulb } from 'lucide-react';
import {
  analyzeCoveyTasks,
  filterTasksByPeriod,
  formatDuration,
  formatShortDate,
  QUADRANT_ORDER,
  QUADRANTS,
} from '../lib/coveyAnalytics';
import { AnalyticsPeriod, QuadrantId, TaskItem, ThemeMode } from '../types';

interface AnalyticsViewProps {
  tasks: TaskItem[];
  referenceDate: string;
  theme: ThemeMode;
  onNavigateToTasks: () => void;
}

const PERIOD_OPTIONS: { id: AnalyticsPeriod; label: string }[] = [
  { id: 'today', label: 'Hari Ini' },
  { id: 'week', label: '7 Hari' },
  { id: 'month', label: 'Bulan Ini' },
  { id: 'all', label: 'Semua' },
];

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  tasks,
  referenceDate,
  theme,
  onNavigateToTasks,
}) => {
  const [period, setPeriod] = useState<AnalyticsPeriod>('all');
  const [hoveredQuadrant, setHoveredQuadrant] = useState<QuadrantId | null>(null);

  const filteredTasks = useMemo(
    () => filterTasksByPeriod(tasks, period, referenceDate),
    [tasks, period, referenceDate],
  );

  const analysis = useMemo(
    () => analyzeCoveyTasks(filteredTasks),
    [filteredTasks],
  );

  const maxQuadrantMinutes = useMemo(() => {
    const vals = QUADRANT_ORDER.map(
      (q) => analysis.quadrantStats[q].totalMinutes,
    );
    return Math.max(60, ...vals);
  }, [analysis]);

  const maxDailyMinutes = useMemo(() => {
    const vals = analysis.dailySeries.map((d) => d.totalMinutes);
    return Math.max(60, ...vals);
  }, [analysis]);

  return (
    <div className="space-y-6">
      {/* Header & Period Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Analytics
        </h1>

        <div
          className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg self-start"
          role="tablist"
          aria-label="Filter periode"
        >
          {PERIOD_OPTIONS.map((opt) => {
            const active = period === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setPeriod(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#0F2547] dark:bg-sky-500 text-white dark:text-slate-950'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Empty State */}
      {analysis.totalTasks === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-4">
          <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 text-[#0F2547] dark:text-sky-400 flex items-center justify-center mx-auto">
            <CalendarRange className="w-5 h-5" />
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Belum ada aktivitas tercatat pada periode ini.
          </p>
          <button
            type="button"
            onClick={onNavigateToTasks}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F2547] hover:bg-[#173666] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-sm font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <span>Isi Aktivitas</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <>
          {/* 4-column KPI strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Total Waktu
              </div>
              <div className="text-2xl font-bold font-mono tabular-nums text-[#0F2547] dark:text-sky-400">
                {formatDuration(analysis.totalMinutes)}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {analysis.totalTasks} tugas · {analysis.completedTasks} selesai
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Aktivitas Terlama
              </div>
              <div className="text-lg font-bold text-slate-900 dark:text-slate-100 truncate">
                {analysis.topActivity ? analysis.topActivity.title : '—'}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                {analysis.topActivity
                  ? `${formatDuration(analysis.topActivity.totalMinutes)} (${analysis.topActivity.percentage}%) · ${analysis.topActivity.quadrant}`
                  : '—'}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Fokus Q2
              </div>
              <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {analysis.quadrantStats.Q2.percentage}%
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                {formatDuration(analysis.quadrantStats.Q2.totalMinutes)}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Kuadran Dominan
              </div>
              <div className="text-lg font-bold text-slate-900 dark:text-slate-100 truncate">
                {analysis.dominantQuadrant
                  ? `${analysis.dominantQuadrant} · ${QUADRANTS[analysis.dominantQuadrant].title}`
                  : '—'}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                {analysis.dominantQuadrant
                  ? `${analysis.quadrantStats[analysis.dominantQuadrant].percentage}% total durasi`
                  : '—'}
              </div>
            </div>
          </div>

          {/* Summary & Top Activities */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-[#0F2547] dark:text-sky-400 shrink-0" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Ringkasan & Saran
                </h2>
              </div>

              <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                {analysis.headlineSummary}
              </p>

              <ul className="border-t border-slate-100 dark:border-slate-800 pt-3.5 space-y-2">
                {analysis.recommendations.map((rec, i) => (
                  <li
                    key={i}
                    className="text-sm text-slate-600 dark:text-slate-300 flex items-start gap-2.5"
                  >
                    <span className="font-mono text-xs font-semibold text-[#0F2547] dark:text-sky-400 mt-0.5 tabular-nums">
                      0{i + 1}.
                    </span>
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* Elegant Top Activities Table */}
            <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Durasi Terbesar
              </h2>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                      <th className="py-2 pr-3">Aktivitas</th>
                      <th className="py-2 px-2">Kuadran</th>
                      <th className="py-2 pl-2 text-right">Durasi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                    {analysis.topActivities.map((item) => (
                      <tr
                        key={item.title}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors"
                      >
                        <td className="py-2.5 pr-3">
                          <div className="font-medium text-slate-900 dark:text-slate-100 truncate max-w-[180px]">
                            {item.title}
                          </div>
                        </td>
                        <td className="py-2.5 px-2 text-xs font-mono text-slate-500 dark:text-slate-400">
                          {item.quadrant} · {item.percentage}%
                        </td>
                        <td className="py-2.5 pl-2 text-right font-mono tabular-nums font-semibold text-[#0F2547] dark:text-sky-400 whitespace-nowrap">
                          {formatDuration(item.totalMinutes)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Bar Chart */}
            <section className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Distribusi Waktu per Kuadran
                </h2>
                {hoveredQuadrant && (
                  <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {hoveredQuadrant} · {formatDuration(analysis.quadrantStats[hoveredQuadrant].totalMinutes)}
                  </span>
                )}
              </div>

              <div className="pt-3">
                <div className="relative h-56 flex items-end justify-around gap-4 border-b border-slate-200 dark:border-slate-700 pb-2 px-2">
                  <div className="absolute inset-0 flex flex-col justify-between pointer-events-none pb-2">
                    {[1, 0.5, 0].map((ratio) => (
                      <div
                        key={ratio}
                        className="w-full border-t border-dashed border-slate-100 dark:border-slate-800/80 flex items-center"
                      >
                        <span className="text-[10px] font-mono tabular-nums text-slate-400 dark:text-slate-500 -mt-4 bg-white dark:bg-slate-900 pr-1">
                          {formatDuration(Math.round(maxQuadrantMinutes * ratio))}
                        </span>
                      </div>
                    ))}
                  </div>

                  {QUADRANT_ORDER.map((qId) => {
                    const stat = analysis.quadrantStats[qId];
                    const meta = QUADRANTS[qId];
                    const heightPct =
                      maxQuadrantMinutes > 0
                        ? Math.max(
                            stat.totalMinutes > 0 ? 6 : 0,
                            Math.round((stat.totalMinutes / maxQuadrantMinutes) * 100),
                          )
                        : 0;
                    const barColor =
                      theme === 'dark' ? meta.barColorDark : meta.barColorLight;

                    return (
                      <div
                        key={qId}
                        onMouseEnter={() => setHoveredQuadrant(qId)}
                        onMouseLeave={() => setHoveredQuadrant(null)}
                        className="relative z-10 flex-1 max-w-[84px] h-full flex flex-col justify-end items-center group"
                      >
                        <div className="text-xs font-mono tabular-nums font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                          {formatDuration(stat.totalMinutes)}
                        </div>
                        <div
                          className="w-full rounded-t-md transition-opacity duration-150 group-hover:opacity-85"
                          style={{
                            height: `${heightPct}%`,
                            backgroundColor: barColor,
                            minHeight: stat.totalMinutes > 0 ? '6px' : '2px',
                          }}
                        />
                      </div>
                    );
                  })}
                </div>

                <div className="grid grid-cols-4 gap-3 pt-3 text-center">
                  {QUADRANT_ORDER.map((qId) => {
                    const stat = analysis.quadrantStats[qId];
                    return (
                      <div key={qId} className="text-xs font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                        {qId} · {stat.percentage}%
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Proportion + Daily Trend */}
            <section className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
              <div className="space-y-3">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Proporsi & Tren Harian
                </h2>

                <div className="h-4 w-full rounded-md overflow-hidden flex bg-slate-100 dark:bg-slate-800">
                  {QUADRANT_ORDER.map((qId) => {
                    const stat = analysis.quadrantStats[qId];
                    if (stat.percentage <= 0) return null;
                    const barColor =
                      theme === 'dark'
                        ? QUADRANTS[qId].barColorDark
                        : QUADRANTS[qId].barColorLight;
                    return (
                      <div
                        key={qId}
                        style={{
                          width: `${stat.percentage}%`,
                          backgroundColor: barColor,
                        }}
                        className="h-full"
                      />
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  {QUADRANT_ORDER.map((qId) => {
                    const barColor =
                      theme === 'dark'
                        ? QUADRANTS[qId].barColorDark
                        : QUADRANTS[qId].barColorLight;
                    return (
                      <span key={qId} className="inline-flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-sm inline-block"
                          style={{ backgroundColor: barColor }}
                        />
                        {qId} {analysis.quadrantStats[qId].percentage}%
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                <div className="h-36 flex items-end justify-start gap-3 border-b border-slate-200 dark:border-slate-700 pb-2 overflow-x-auto">
                  {analysis.dailySeries.map((day) => {
                    const totalH = Math.max(
                      8,
                      Math.round((day.totalMinutes / maxDailyMinutes) * 100),
                    );
                    return (
                      <div
                        key={day.date}
                        className="flex-1 min-w-[42px] max-w-[64px] h-full flex flex-col justify-end items-center"
                      >
                        <div className="text-[10px] font-mono tabular-nums text-slate-500 dark:text-slate-400 mb-1">
                          {formatDuration(day.totalMinutes)}
                        </div>
                        <div
                          className="w-full rounded-t overflow-hidden flex flex-col-reverse"
                          style={{ height: `${totalH}%` }}
                        >
                          {QUADRANT_ORDER.map((qId) => {
                            const mins = day.byQuadrant[qId];
                            if (mins <= 0) return null;
                            const segPct = (mins / day.totalMinutes) * 100;
                            const barColor =
                              theme === 'dark'
                                ? QUADRANTS[qId].barColorDark
                                : QUADRANTS[qId].barColorLight;
                            return (
                              <div
                                key={qId}
                                style={{
                                  height: `${segPct}%`,
                                  backgroundColor: barColor,
                                }}
                              />
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-center justify-start gap-3 overflow-x-auto">
                  {analysis.dailySeries.map((day) => (
                    <div
                      key={day.date}
                      className="flex-1 min-w-[42px] max-w-[64px] text-center text-[11px] font-mono tabular-nums text-slate-400 dark:text-slate-500"
                    >
                      {day.label}
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>

          {/* Elegant 4-Quadrant Matrix Table */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Matriks 4 Kuadran
              </h2>
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {analysis.totalTasks} aktivitas
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse table-fixed">
                <thead>
                  <tr className="bg-slate-50/80 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800">
                    <th className="w-28 py-3 px-4 text-left text-[11px] font-medium text-slate-400 dark:text-slate-500 border-r border-slate-200 dark:border-slate-800" />
                    <th className="py-3 px-5 text-left text-xs font-semibold text-[#0F2547] dark:text-sky-300 border-r border-slate-200 dark:border-slate-800">
                      Mendesak
                    </th>
                    <th className="py-3 px-5 text-left text-xs font-semibold text-[#0F2547] dark:text-sky-300">
                      Tidak Mendesak
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {[
                    { rowLabel: 'Penting', quadrants: ['Q1', 'Q2'] as QuadrantId[] },
                    { rowLabel: 'Tidak Penting', quadrants: ['Q3', 'Q4'] as QuadrantId[] },
                  ].map((row) => (
                    <tr key={row.rowLabel}>
                      <th className="py-5 px-4 align-top text-left text-xs font-semibold text-[#0F2547] dark:text-sky-300 bg-slate-50/80 dark:bg-slate-950/60 border-r border-slate-200 dark:border-slate-800">
                        {row.rowLabel}
                      </th>

                      {row.quadrants.map((qId, colIdx) => {
                        const stat = analysis.quadrantStats[qId];
                        const meta = QUADRANTS[qId];
                        const isLastCol = colIdx === 1;

                        return (
                          <td
                            key={qId}
                            className={`p-5 align-top bg-white dark:bg-slate-900 ${
                              !isLastCol
                                ? 'border-r border-slate-200 dark:border-slate-800'
                                : ''
                            }`}
                          >
                            {/* Cell header */}
                            <div className="flex items-baseline justify-between gap-2 pb-3 mb-2 border-b border-slate-100 dark:border-slate-800/80">
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className="w-2 h-2 rounded-full shrink-0"
                                  style={{ backgroundColor: meta.dotColor }}
                                />
                                <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                                  {meta.shortLabel} · {meta.title}
                                </span>
                              </div>
                              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                                {formatDuration(stat.totalMinutes)}
                              </span>
                            </div>

                            {stat.tasks.length === 0 ? (
                              <div className="py-6 text-center text-xs text-slate-400 dark:text-slate-600">
                                —
                              </div>
                            ) : (
                              <div className="space-y-1 max-h-64 overflow-y-auto pr-1">
                                {stat.tasks.map((task) => (
                                  <div
                                    key={task.id}
                                    className="px-2.5 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors flex items-center justify-between gap-3 text-xs"
                                  >
                                    <div className="flex items-center gap-2 min-w-0">
                                      {task.completed && (
                                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                      )}
                                      <div className="min-w-0">
                                        <div
                                          className={`font-medium truncate ${
                                            task.completed
                                              ? 'line-through text-slate-400 dark:text-slate-500'
                                              : 'text-slate-800 dark:text-slate-100'
                                          }`}
                                          title={task.title}
                                        >
                                          {task.title}
                                        </div>
                                        <div className="text-[11px] text-slate-400 dark:text-slate-500 font-mono tabular-nums">
                                          {formatShortDate(task.date)} · {task.startTime}–{task.endTime}
                                        </div>
                                      </div>
                                    </div>
                                    <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
                                      {formatDuration(task.durationMinutes)}
                                    </span>
                                  </div>
                                ))}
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
          </section>
        </>
      )}
    </div>
  );
};
