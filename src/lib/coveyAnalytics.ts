import { AnalyticsPeriod, QuadrantId, QuadrantMeta, TaskItem } from '../types';

export const QUADRANT_ORDER: QuadrantId[] = ['Q1', 'Q2', 'Q3', 'Q4'];

export const QUADRANTS: Record<QuadrantId, QuadrantMeta> = {
  Q1: {
    id: 'Q1',
    shortLabel: 'Q1',
    title: 'Penting & Mendesak',
    subtitle: 'Krisis & Tenggat Waktu',
    actionGuide: 'Lakukan Segera (Do First)',
    barColorLight: '#0F2547',
    barColorDark: '#38BDF8',
    dotColor: '#DC2626',
    textAccentLight: 'text-rose-700',
    textAccentDark: 'text-rose-400',
    softSurfaceLight: 'bg-rose-50/60 border-rose-200/80',
    softSurfaceDark: 'dark:bg-rose-950/20 dark:border-rose-900/50',
  },
  Q2: {
    id: 'Q2',
    shortLabel: 'Q2',
    title: 'Penting & Tidak Mendesak',
    subtitle: 'Strategi, Fokus & Pengembangan',
    actionGuide: 'Jadwalkan & Prioritaskan (Schedule)',
    barColorLight: '#1E40AF',
    barColorDark: '#60A5FA',
    dotColor: '#0F2547',
    textAccentLight: 'text-[#0F2547]',
    textAccentDark: 'text-sky-300',
    softSurfaceLight: 'bg-blue-50/60 border-blue-200/80',
    softSurfaceDark: 'dark:bg-sky-950/20 dark:border-sky-900/50',
  },
  Q3: {
    id: 'Q3',
    shortLabel: 'Q3',
    title: 'Tidak Penting & Mendesak',
    subtitle: 'Interupsi & Permintaan Mendadak',
    actionGuide: 'Delegasikan / Batasi (Delegate)',
    barColorLight: '#D97706',
    barColorDark: '#FBBF24',
    dotColor: '#D97706',
    textAccentLight: 'text-amber-700',
    textAccentDark: 'text-amber-400',
    softSurfaceLight: 'bg-amber-50/50 border-amber-200/80',
    softSurfaceDark: 'dark:bg-amber-950/20 dark:border-amber-900/50',
  },
  Q4: {
    id: 'Q4',
    shortLabel: 'Q4',
    title: 'Tidak Penting & Tidak Mendesak',
    subtitle: 'Pengalih Perhatian & Hal Sepele',
    actionGuide: 'Eliminasi / Kurangi (Eliminate)',
    barColorLight: '#64748B',
    barColorDark: '#94A3B8',
    dotColor: '#64748B',
    textAccentLight: 'text-slate-600',
    textAccentDark: 'text-slate-400',
    softSurfaceLight: 'bg-slate-100/70 border-slate-200',
    softSurfaceDark: 'dark:bg-slate-900/60 dark:border-slate-800',
  },
};

export function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function timeToMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return -1;
  return h * 60 + m;
}

export function calculateDurationMinutes(startTime: string, endTime: string): number {
  const start = timeToMinutes(startTime);
  const end = timeToMinutes(endTime);
  if (start < 0 || end < 0) return 0;
  return end - start;
}

export function formatDuration(totalMinutes: number): string {
  if (totalMinutes <= 0) return '0 mnt';
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours === 0) return `${mins} mnt`;
  if (mins === 0) return `${hours} jam`;
  return `${hours}j ${mins}m`;
}

export function formatIndonesianDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dateObj = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(dateObj);
}

export function formatShortDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dateObj = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(dateObj);
}

export function filterTasksByPeriod(
  tasks: TaskItem[],
  period: AnalyticsPeriod,
  referenceDate: string,
): TaskItem[] {
  if (period === 'all') return tasks;

  if (period === 'today') {
    return tasks.filter((t) => t.date === referenceDate);
  }

  if (period === 'month') {
    const monthPrefix = referenceDate.slice(0, 7); // YYYY-MM
    return tasks.filter((t) => t.date.startsWith(monthPrefix));
  }

  // 'week': 7-day rolling window ending on referenceDate (inclusive)
  const [y, m, d] = referenceDate.split('-').map(Number);
  const endDate = new Date(y, m - 1, d);
  const startDate = new Date(y, m - 1, d - 6);
  const startStr = `${startDate.getFullYear()}-${String(startDate.getMonth() + 1).padStart(2, '0')}-${String(startDate.getDate()).padStart(2, '0')}`;
  const endStr = `${endDate.getFullYear()}-${String(endDate.getMonth() + 1).padStart(2, '0')}-${String(endDate.getDate()).padStart(2, '0')}`;
  return tasks.filter((t) => t.date >= startStr && t.date <= endStr);
}

export interface QuadrantStat {
  quadrant: QuadrantId;
  totalMinutes: number;
  percentage: number;
  taskCount: number;
  completedCount: number;
  tasks: TaskItem[];
}

export interface TopActivitySummary {
  title: string;
  quadrant: QuadrantId;
  totalMinutes: number;
  occurrences: number;
  percentage: number;
}

export interface DailyDistributionPoint {
  date: string;
  label: string;
  totalMinutes: number;
  byQuadrant: Record<QuadrantId, number>;
}

export interface CoveyAnalysisResult {
  totalMinutes: number;
  totalTasks: number;
  completedTasks: number;
  quadrantStats: Record<QuadrantId, QuadrantStat>;
  dominantQuadrant: QuadrantId | null;
  topActivity: TopActivitySummary | null;
  topActivities: TopActivitySummary[];
  dailySeries: DailyDistributionPoint[];
  headlineSummary: string;
  recommendations: string[];
}

export function analyzeCoveyTasks(tasks: TaskItem[]): CoveyAnalysisResult {
  const totalMinutes = tasks.reduce((acc, t) => acc + t.durationMinutes, 0);
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.completed).length;

  const groupedByQuadrant: Record<QuadrantId, TaskItem[]> = {
    Q1: [],
    Q2: [],
    Q3: [],
    Q4: [],
  };

  for (const task of tasks) {
    groupedByQuadrant[task.quadrant].push(task);
  }

  const quadrantStats = {} as Record<QuadrantId, QuadrantStat>;
  let dominantQuadrant: QuadrantId | null = null;
  let maxQMinutes = -1;

  for (const q of QUADRANT_ORDER) {
    const qTasks = [...groupedByQuadrant[q]].sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return a.startTime.localeCompare(b.startTime);
    });
    const qMinutes = qTasks.reduce((sum, t) => sum + t.durationMinutes, 0);
    const pct = totalMinutes > 0 ? Math.round((qMinutes / totalMinutes) * 100) : 0;
    quadrantStats[q] = {
      quadrant: q,
      totalMinutes: qMinutes,
      percentage: pct,
      taskCount: qTasks.length,
      completedCount: qTasks.filter((t) => t.completed).length,
      tasks: qTasks,
    };
    if (qMinutes > maxQMinutes && qTasks.length > 0) {
      maxQMinutes = qMinutes;
      dominantQuadrant = q;
    }
  }

  // Group by normalized title to find which activity consumes the most time
  const activityMap = new Map<
    string,
    {
      title: string;
      totalMinutes: number;
      occurrences: number;
      quadrantMinutes: Record<QuadrantId, number>;
    }
  >();

  for (const task of tasks) {
    const key = task.title.trim().toLowerCase();
    const existing = activityMap.get(key);
    if (existing) {
      existing.totalMinutes += task.durationMinutes;
      existing.occurrences += 1;
      existing.quadrantMinutes[task.quadrant] += task.durationMinutes;
    } else {
      activityMap.set(key, {
        title: task.title.trim(),
        totalMinutes: task.durationMinutes,
        occurrences: 1,
        quadrantMinutes: {
          Q1: task.quadrant === 'Q1' ? task.durationMinutes : 0,
          Q2: task.quadrant === 'Q2' ? task.durationMinutes : 0,
          Q3: task.quadrant === 'Q3' ? task.durationMinutes : 0,
          Q4: task.quadrant === 'Q4' ? task.durationMinutes : 0,
        },
      });
    }
  }

  const topActivities: TopActivitySummary[] = Array.from(activityMap.values())
    .sort((a, b) => b.totalMinutes - a.totalMinutes)
    .slice(0, 5)
    .map((entry) => {
      const primaryQuadrant = (Object.entries(entry.quadrantMinutes).sort(
        (a, b) => b[1] - a[1],
      )[0]?.[0] ?? 'Q2') as QuadrantId;
      return {
        title: entry.title,
        quadrant: primaryQuadrant,
        totalMinutes: entry.totalMinutes,
        occurrences: entry.occurrences,
        percentage:
          totalMinutes > 0 ? Math.round((entry.totalMinutes / totalMinutes) * 100) : 0,
      };
    });

  const topActivity = topActivities[0] ?? null;

  // Daily series (up to latest 10 active dates, sorted ascending)
  const dayMap = new Map<string, DailyDistributionPoint>();
  for (const task of tasks) {
    let entry = dayMap.get(task.date);
    if (!entry) {
      const [, m, d] = task.date.split('-');
      entry = {
        date: task.date,
        label: `${d}/${m}`,
        totalMinutes: 0,
        byQuadrant: { Q1: 0, Q2: 0, Q3: 0, Q4: 0 },
      };
      dayMap.set(task.date, entry);
    }
    entry.totalMinutes += task.durationMinutes;
    entry.byQuadrant[task.quadrant] += task.durationMinutes;
  }

  const dailySeries = Array.from(dayMap.values())
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-10);

  // Generate concise Covey insights
  const recommendations: string[] = [];
  let headlineSummary = 'Belum ada aktivitas pada periode ini.';

  if (totalTasks > 0 && topActivity && dominantQuadrant) {
    const domMeta = QUADRANTS[dominantQuadrant];
    headlineSummary = `Aktivitas terlama: "${topActivity.title}" (${formatDuration(topActivity.totalMinutes)}, ${topActivity.percentage}%). Dominan di ${dominantQuadrant} — ${domMeta.title} (${quadrantStats[dominantQuadrant].percentage}%).`;

    const q1Pct = quadrantStats.Q1.percentage;
    const q2Pct = quadrantStats.Q2.percentage;
    const q3Pct = quadrantStats.Q3.percentage;
    const q4Pct = quadrantStats.Q4.percentage;

    if (q2Pct >= 50) {
      recommendations.push(
        `Fokus Q2 optimal (${q2Pct}%). Pertahankan porsi perencanaan dan kerja strategis ini.`,
      );
    } else {
      recommendations.push(
        `Porsi Q2 baru ${q2Pct}%. Targetkan 45–60% waktu untuk agenda penting yang terencana.`,
      );
    }

    if (q1Pct > 35) {
      recommendations.push(
        `Beban Q1 tinggi (${q1Pct}%). Antisipasi tenggat lebih awal agar tidak terus memadamkan krisis.`,
      );
    }

    if (q3Pct >= 20) {
      recommendations.push(
        `${formatDuration(quadrantStats.Q3.totalMinutes)} (${q3Pct}%) habis di Q3. Delegasikan atau batasi interupsi mendadak.`,
      );
    }

    if (q4Pct >= 10) {
      const reclaimable = quadrantStats.Q4.totalMinutes;
      recommendations.push(
        `Kurangi aktivitas Q4 (${formatDuration(reclaimable)}) dan alihkan waktunya ke Q2.`,
      );
    }

    if (recommendations.length === 1 && q3Pct < 20 && q4Pct < 10) {
      recommendations.push(
        `Gangguan Q3 (${q3Pct}%) dan Q4 (${q4Pct}%) terkendali. Pastikan "${topActivity.title}" tetap selaras prioritas utama.`,
      );
    }
  }

  return {
    totalMinutes,
    totalTasks,
    completedTasks,
    quadrantStats,
    dominantQuadrant,
    topActivity,
    topActivities,
    dailySeries,
    headlineSummary,
    recommendations,
  };
}
