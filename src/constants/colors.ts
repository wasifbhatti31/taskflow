import { Priority } from '@/types/taskflow';

export const Palette = {
  primary: '#2563EB',
  primaryLight: '#EFF6FF',
  primaryDark: '#1D4ED8',
  background: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceMuted: '#F1F5F9',
  border: '#E2E8F0',
  text: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#94A3B8',
  success: '#16A34A',
  successLight: '#DCFCE7',
  warning: '#D97706',
  warningLight: '#FEF3C7',
  danger: '#DC2626',
  dangerLight: '#FEE2E2',
  star: '#F59E0B',
} as const;

export const PriorityConfig: Record<
  Priority,
  { label: string; color: string; bg: string }
> = {
  low: { label: 'Low', color: '#475569', bg: '#F1F5F9' },
  medium: { label: 'Medium', color: '#2563EB', bg: '#EFF6FF' },
  high: { label: 'High', color: '#D97706', bg: '#FEF3C7' },
  urgent: { label: 'Urgent', color: '#DC2626', bg: '#FEE2E2' },
};
