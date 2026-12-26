import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  ACTIVITY_SEED,
  CURRENT_USER,
  DEFAULT_BOOKMARKS,
  FILES_SEED,
  MEMBERS,
  SEMESTERS,
  SUBJECTS,
} from '../data/seed';
import type {
  ActivityEntry,
  ActivityKind,
  FileStatus,
  StudyFile,
  Subject,
  Theme,
  Toast,
  View,
} from '../types';
import {
  StudyHubContext,
  type NewFileInput,
  type StudyHubContextValue,
} from './context';
import { countDownload, listFiles, removeFile, saveFile, updateFileStatus, uploadFile } from './api';
import { buildDocument, documentToMarkdown } from './document';
import { downloadTextFile, slugify } from './utils';

// v2: bumped so old demo data in the browser is ignored.
const STORAGE_KEY = 'studyhub.state.v2';

interface PersistedState {
  files: StudyFile[];
  bookmarks: string[];
  adminMode: boolean;
  theme: Theme;
  lastOpenedId: string | null;
  activity: ActivityEntry[];
}

const SUBJECT_MAP: Record<string, Subject> = Object.fromEntries(
  SUBJECTS.map((subject) => [subject.id, subject]),
);

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function loadInitialState(): PersistedState {
  const fallback: PersistedState = {
    files: FILES_SEED,
    bookmarks: DEFAULT_BOOKMARKS,
    adminMode: false,
    theme: 'dark',
    lastOpenedId: null,
    activity: ACTIVITY_SEED,
  };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    if (!Array.isArray(parsed.files) || parsed.files.length === 0) return fallback;
    return {
      files: parsed.files,
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : fallback.bookmarks,
      adminMode: false,
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      lastOpenedId: typeof parsed.lastOpenedId === 'string' ? parsed.lastOpenedId : fallback.lastOpenedId,
      activity: Array.isArray(parsed.activity) ? parsed.activity : fallback.activity,
    };
  } catch {
    return fallback;
  }
}

export function StudyHubProvider({ children }: { children: ReactNode }) {
  // Lazy initializer: reads localStorage (or seed data) exactly once on mount.
  const [boot] = useState<PersistedState>(loadInitialState);

  const [files, setFiles] = useState<StudyFile[]>(boot.files);
  const [bookmarks, setBookmarks] = useState<string[]>(boot.bookmarks);
  const [adminMode, setAdminMode] = useState<boolean>(boot.adminMode);
  const [theme, setTheme] = useState<Theme>(boot.theme);
  const [lastOpenedId, setLastOpenedId] = useState<string | null>(boot.lastOpenedId);
  const [activity, setActivity] = useState<ActivityEntry[]>(boot.activity);

  const [view, setView] = useState<View>({ type: 'home' });
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadSubjectId, setUploadSubjectId] = useState<string | undefined>(undefined);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [metricsOpen, setMetricsOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Apply theme to <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  // Load the files that everybody shares from the database (Cloudflare D1).
  // If the API is not there (local dev, for example) the app keeps the local list.
  useEffect(() => {
    let active = true;
    void listFiles().then((remote) => {
      if (!active || !remote) return;
      setFiles(remote);
    });
    return () => {
      active = false;
    };
  }, []);

  // Persist workspace state
  useEffect(() => {
    try {
      const payload: PersistedState = { files, bookmarks, adminMode, theme, lastOpenedId, activity };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Storage can be unavailable (private mode); the app still works in-memory.
    }
  }, [files, bookmarks, adminMode, theme, lastOpenedId, activity]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    (message: string, tone: Toast['tone'] = 'success') => {
      const id = uid('t');
      setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
      window.setTimeout(() => dismissToast(id), 4200);
    },
    [dismissToast],
  );

  const logActivity = useCallback((text: string, kind: ActivityKind) => {
    setActivity((prev) => [{ id: uid('a'), text, kind, at: new Date().toISOString() }, ...prev].slice(0, 40));
  }, []);

  const navigate = useCallback((next: View) => {
    setView(next);
    setSidebarOpen(false);
    setPaletteOpen(false);
    setPreviewOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openPreview = useCallback((id: string) => {
    setPreviewId(id);
    setPreviewOpen(true);
    setLastOpenedId(id);
  }, []);

  const closePreview = useCallback(() => setPreviewOpen(false), []);

  const openUpload = useCallback((subjectId?: string) => {
    setUploadSubjectId(subjectId);
    setUploadOpen(true);
  }, []);

  const closeUpload = useCallback(() => setUploadOpen(false), []);

  const openMetrics = useCallback(() => setMetricsOpen(true), []);
  const closeMetrics = useCallback(() => setMetricsOpen(false), []);

  const toggleBookmark = useCallback(
    (id: string) => {
      const exists = bookmarks.includes(id);
      setBookmarks(exists ? bookmarks.filter((item) => item !== id) : [...bookmarks, id]);
      toast(exists ? 'Removed from bookmarks' : 'Saved to bookmarks', exists ? 'info' : 'success');
    },
    [bookmarks, toast],
  );

  const addFile = useCallback(
    (input: NewFileInput): StudyFile => {
      const subject = SUBJECT_MAP[input.subjectId];
      const file: StudyFile = {
        id: uid('f'),
        title: input.title,
        kind: input.kind,
        subjectId: input.subjectId,
        sizeKb: input.sizeKb,
        pages: input.pages,
        uploadedBy: CURRENT_USER,
        uploadedAt: new Date().toISOString(),
        downloads: 0,
        tags: input.tags,
        description: input.description,
        status: 'published',
        week: input.week,
        conceptIdx: input.conceptIdx,
        fileName: input.file?.name,
        mimeType: input.file?.type || undefined,
        sizeBytes: input.file?.size,
      };
      setFiles((prev) => [file, ...prev]);

      if (input.file) {
        // Send the real file to the shared store. When it lands, keep the
        // preview and download links that the server sends back.
        void uploadFile(input.file, file).then((result) => {
          if (result.file?.fileUrl) {
            const stored = result.file;
            setFiles((prev) =>
              prev.map((item) =>
                item.id === file.id
                  ? {
                      ...item,
                      fileUrl: stored.fileUrl,
                      fileName: stored.fileName ?? item.fileName,
                      mimeType: stored.mimeType ?? item.mimeType,
                      sizeBytes: stored.sizeBytes ?? item.sizeBytes,
                      sizeKb: stored.sizeKb || item.sizeKb,
                      pages: stored.pages || item.pages,
                    }
                  : item,
              ),
            );
          } else {
            toast(result.error ?? 'The file did not upload. Saved on this device only.', 'warn');
          }
        });
      } else {
        void saveFile(file).then((ok) => {
          if (!ok) toast('Saved on this device only — the shared library did not answer', 'warn');
        });
      }

      logActivity(`You uploaded “${file.title}” to ${subject?.code ?? 'the library'}`, 'upload');
      toast(`Uploaded to ${subject ? `${subject.code} · ${subject.name}` : 'the library'}`);
      return file;
    },
    [logActivity, toast],
  );

  const deleteFile = useCallback(
    (id: string) => {
      const target = files.find((file) => file.id === id);
      setFiles((prev) => prev.filter((file) => file.id !== id));
      setBookmarks((prev) => prev.filter((item) => item !== id));
      setPreviewOpen((wasOpen) => (previewId === id ? false : wasOpen));
      void removeFile(id);
      if (target) {
        logActivity(`Removed “${target.title}” from the library`, 'delete');
        toast('File removed from the library', 'info');
      }
    },
    [files, logActivity, previewId, toast],
  );

  const setFileStatus = useCallback(
    (id: string, status: FileStatus) => {
      const target = files.find((file) => file.id === id);
      if (!target) return;
      setFiles((prev) => prev.map((file) => (file.id === id ? { ...file, status } : file)));
      void updateFileStatus(id, status);
      logActivity(
        status === 'published'
          ? `Approved “${target.title}” for the library`
          : `Moved “${target.title}” back to review`,
        'approve',
      );
      toast(
        status === 'published' ? `Approved “${target.title}”` : `“${target.title}” moved to review`,
        status === 'published' ? 'success' : 'info',
      );
    },
    [files, logActivity, toast],
  );

  const downloadFile = useCallback(
    (id: string) => {
      const file = files.find((item) => item.id === id);
      if (!file) return;
      const subject = SUBJECT_MAP[file.subjectId];
      if (!subject) return;

      if (file.fileUrl) {
        // Download the real file with its own name and type.
        const url = `${file.fileUrl}${file.fileUrl.includes('?') ? '&' : '?'}download=1`;
        const link = document.createElement('a');
        link.href = url;
        link.download = file.fileName ?? file.title;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setFiles((prev) =>
          prev.map((item) => (item.id === id ? { ...item, downloads: item.downloads + 1 } : item)),
        );
        void countDownload(id);
        logActivity(`Downloaded “${file.title}”`, 'download');
        toast(`Downloading ${file.fileName ?? file.title}`);
        return;
      }

      const pages = buildDocument(file, subject);
      const markdown = documentToMarkdown(file, subject, pages);
      const filename = `${slugify(file.title)}.md`;
      downloadTextFile(filename, markdown);
      setFiles((prev) => prev.map((item) => (item.id === id ? { ...item, downloads: item.downloads + 1 } : item)));
      void countDownload(id);
      logActivity(`Downloaded “${file.title}”`, 'download');
      toast(`Downloading ${filename}`);
    },
    [files, logActivity, toast],
  );

  const toggleAdmin = useCallback(async () => {
    const next = !adminMode;
    if (next) {
      const response = await fetch('/api/admin', { method: 'POST' }).catch(() => null);
      if (!response?.ok) {
        toast('Admin login failed', 'warn');
        return;
      }
    }
    setAdminMode(next);
    toast(next ? 'Admin mode on — moderation tools unlocked' : 'Admin mode off', next ? 'success' : 'info');
    logActivity(next ? 'Admin mode enabled' : 'Admin mode disabled', 'system');
    if (!next) setView((current) => (current.type === 'admin' ? { type: 'home' } : current));
  }, [adminMode, logActivity, toast]);

  const toggleTheme = useCallback(() => {
    setTheme((current) => (current === 'dark' ? 'light' : 'dark'));
  }, []);

  const fileMap = useMemo(() => {
    const map: Record<string, StudyFile> = {};
    files.forEach((file) => {
      map[file.id] = file;
    });
    return map;
  }, [files]);

  const value = useMemo<StudyHubContextValue>(
    () => ({
      semesters: SEMESTERS,
      subjects: SUBJECTS,
      members: MEMBERS,
      files,
      bookmarks,
      activity,
      adminMode,
      theme,
      view,
      previewId,
      previewOpen,
      uploadOpen,
      uploadSubjectId,
      paletteOpen,
      metricsOpen,
      sidebarOpen,
      toasts,
      lastOpenedId,
      fileMap,
      navigate,
      openPreview,
      closePreview,
      openUpload,
      closeUpload,
      setPaletteOpen,
      openMetrics,
      closeMetrics,
      setSidebarOpen,
      toggleBookmark,
      addFile,
      deleteFile,
      setFileStatus,
      downloadFile,
      toggleAdmin,
      toggleTheme,
      toast,
      dismissToast,
    }),
    [
      files,
      bookmarks,
      activity,
      adminMode,
      theme,
      view,
      previewId,
      previewOpen,
      uploadOpen,
      uploadSubjectId,
      paletteOpen,
      metricsOpen,
      sidebarOpen,
      toasts,
      lastOpenedId,
      fileMap,
      navigate,
      openPreview,
      closePreview,
      openUpload,
      closeUpload,
      openMetrics,
      closeMetrics,
      toggleBookmark,
      addFile,
      deleteFile,
      setFileStatus,
      downloadFile,
      toggleAdmin,
      toggleTheme,
      toast,
      dismissToast,
    ],
  );

  return <StudyHubContext.Provider value={value}>{children}</StudyHubContext.Provider>;
}
