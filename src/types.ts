export type QuadrantId = 'Q1' | 'Q2' | 'Q3' | 'Q4';

export type ThemeMode = 'light' | 'dark';

export type NavTab = 'tasks' | 'analytics' | 'settings';

export type AuthStatus =
  | 'loading'
  | 'unauthenticated'
  | 'unauthorized'
  | 'authenticated'
  | 'guest';

export type AnalyticsPeriod = 'today' | 'week' | 'month' | 'all';

export interface TaskItem {
  id: string;
  userId: string;
  title: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  durationMinutes: number;
  quadrant: QuadrantId;
  notes: string;
  completed: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AllowedUser {
  id: string;
  email: string;
  displayName: string;
  addedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface QuadrantMeta {
  id: QuadrantId;
  shortLabel: string;
  title: string;
  subtitle: string;
  actionGuide: string;
  barColorLight: string;
  barColorDark: string;
  dotColor: string;
  textAccentLight: string;
  textAccentDark: string;
  softSurfaceLight: string;
  softSurfaceDark: string;
}

// Blueprint validation constants synchronized with firebase-blueprint.json
export const BLUEPRINT_LIMITS = {
  TITLE_MIN: 1,
  TITLE_MAX: 120,
  NOTES_MAX: 500,
  EMAIL_MIN: 3,
  EMAIL_MAX: 160,
  DISPLAY_NAME_MAX: 100,
  USER_ID_MAX: 128,
  DURATION_MIN: 1,
  DURATION_MAX: 1440,
  DATE_PATTERN: /^\d{4}-\d{2}-\d{2}$/,
  TIME_PATTERN: /^([01]\d|2[0-3]):[0-5]\d$/,
  EMAIL_PATTERN: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
} as const;
