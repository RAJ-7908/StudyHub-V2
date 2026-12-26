import {
  ClipboardCheck,
  Code2,
  FileText,
  FileType,
  NotebookPen,
  Presentation,
  Table2,
  Video,
  type LucideIcon,
} from 'lucide-react';
import type { FileKind, StudyFile } from '../types';

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

export const KIND_META: Record<FileKind, { label: string; color: string; icon: LucideIcon }> = {
  pdf: { label: 'PDF', color: '#f43f5e', icon: FileText },
  slides: { label: 'Slides', color: '#f59e0b', icon: Presentation },
  notes: { label: 'Notes', color: '#38bdf8', icon: NotebookPen },
  doc: { label: 'Document', color: '#6366f1', icon: FileType },
  exam: { label: 'Exam paper', color: '#fb7185', icon: ClipboardCheck },
  code: { label: 'Code', color: '#14b8a6', icon: Code2 },
  video: { label: 'Video', color: '#8b5cf6', icon: Video },
  dataset: { label: 'Dataset', color: '#0ea5e9', icon: Table2 },
};

export const FILE_KINDS: FileKind[] = ['pdf', 'slides', 'notes', 'doc', 'exam', 'code', 'video', 'dataset'];

export function formatKb(kb: number): string {
  if (kb >= 1024 * 1024) return `${(kb / (1024 * 1024)).toFixed(1)} GB`;
  if (kb >= 1024) return `${(kb / 1024).toFixed(kb >= 10240 ? 0 : 1)} MB`;
  return `${Math.max(1, Math.round(kb))} KB`;
}

export function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days}d ago`;
  if (days < 30) return `${Math.round(days / 7)}w ago`;
  if (days < 365) return `${Math.round(days / 30)}mo ago`;
  return `${Math.round(days / 365)}y ago`;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function initials(name: string): string {
  const clean = name.replace(/^Prof\.\s*/i, '').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const AVATAR_COLORS = ['#6366f1', '#0ea5e9', '#14b8a6', '#8b5cf6', '#38bdf8', '#f59e0b', '#ec4899', '#22c55e'];

export function avatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

export function slugify(value: string): string {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return slug || 'studyhub-file';
}

export function pluralize(count: number, singular: string, plural?: string): string {
  return `${count} ${count === 1 ? singular : plural ?? `${singular}s`}`;
}

export function daysAgoIso(days: number, hours = 0): string {
  return new Date(Date.now() - days * 86400000 - hours * 3600000).toISOString();
}

export function hoursAgoIso(hours: number): string {
  return daysAgoIso(0, hours);
}

export function inferKind(filename: string): FileKind {
  const ext = filename.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'pdf') return 'pdf';
  if (['ppt', 'pptx', 'key'].includes(ext)) return 'slides';
  if (['md', 'txt', 'rtf'].includes(ext)) return 'notes';
  if (['doc', 'docx', 'odt', 'pages'].includes(ext)) return 'doc';
  if (['mp4', 'mov', 'webm', 'mkv', 'm4v'].includes(ext)) return 'video';
  if (['py', 'ts', 'tsx', 'js', 'jsx', 'java', 'c', 'cpp', 'cs', 'go', 'rs', 'sql', 'ipynb'].includes(ext)) return 'code';
  if (['csv', 'xlsx', 'xls', 'json', 'parquet'].includes(ext)) return 'dataset';
  return 'notes';
}

export function cleanFileName(filename: string): string {
  const base = filename.replace(/\.[^.]+$/, '');
  return base.replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim();
}

export function downloadTextFile(filename: string, content: string, mime = 'text/markdown;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export type SortKey = 'newest' | 'downloads' | 'az';

export function sortFiles(list: StudyFile[], sort: SortKey): StudyFile[] {
  const copy = [...list];
  switch (sort) {
    case 'downloads':
      return copy.sort((a, b) => b.downloads - a.downloads);
    case 'az':
      return copy.sort((a, b) => a.title.localeCompare(b.title));
    default:
      return copy.sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());
  }
}
