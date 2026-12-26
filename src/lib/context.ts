import { createContext, useContext } from 'react';
import type {
  ActivityEntry,
  AiContext,
  FileKind,
  FileStatus,
  Member,
  Semester,
  StudyFile,
  Subject,
  Theme,
  Toast,
  View,
} from '../types';

export interface NewFileInput {
  title: string;
  kind: FileKind;
  subjectId: string;
  sizeKb: number;
  pages: number;
  tags: string[];
  description: string;
  week?: number;
  conceptIdx: number[];
}

export interface AiSeed {
  prompt: string;
  nonce: number;
}

export interface StudyHubContextValue {
  semesters: Semester[];
  subjects: Subject[];
  members: Member[];
  files: StudyFile[];
  bookmarks: string[];
  activity: ActivityEntry[];
  adminMode: boolean;
  theme: Theme;
  view: View;
  previewId: string | null;
  previewOpen: boolean;
  uploadOpen: boolean;
  uploadSubjectId: string | undefined;
  paletteOpen: boolean;
  metricsOpen: boolean;
  aiOpen: boolean;
  aiContext: AiContext;
  aiSeed: AiSeed | null;
  sidebarOpen: boolean;
  toasts: Toast[];
  lastOpenedId: string | null;
  fileMap: Record<string, StudyFile>;
  navigate: (view: View) => void;
  openPreview: (id: string) => void;
  closePreview: () => void;
  openUpload: (subjectId?: string) => void;
  closeUpload: () => void;
  setPaletteOpen: (open: boolean) => void;
  openMetrics: () => void;
  closeMetrics: () => void;
  openAI: (context?: AiContext, prompt?: string) => void;
  closeAI: () => void;
  setAiContext: (context: AiContext) => void;
  setSidebarOpen: (open: boolean) => void;
  toggleBookmark: (id: string) => void;
  addFile: (input: NewFileInput) => StudyFile;
  deleteFile: (id: string) => void;
  setFileStatus: (id: string, status: FileStatus) => void;
  downloadFile: (id: string) => void;
  toggleAdmin: () => void;
  toggleTheme: () => void;
  toast: (message: string, tone?: Toast['tone']) => void;
  dismissToast: (id: string) => void;
}

export const StudyHubContext = createContext<StudyHubContextValue | null>(null);

export function useStudyHub(): StudyHubContextValue {
  const context = useContext(StudyHubContext);
  if (!context) throw new Error('useStudyHub must be used inside StudyHubProvider');
  return context;
}
