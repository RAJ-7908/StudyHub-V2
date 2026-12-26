import { motion } from 'framer-motion';
import { useEffect } from 'react';
import { AdminPanel } from './components/AdminPanel';
import { AIHelper } from './components/AIHelper';
import { CommandPalette } from './components/CommandPalette';
import { FileBrowser } from './components/FileBrowser';
import { Home } from './components/Home';
import { MetricsModal } from './components/MetricsModal';
import { PreviewModal } from './components/PreviewModal';
import { SemesterView } from './components/SemesterView';
import { Sidebar } from './components/Sidebar';
import { SubjectView } from './components/SubjectView';
import { Toasts } from './components/Toasts';
import { TopBar } from './components/TopBar';
import { UploadModal } from './components/UploadModal';
import { StudyHubProvider } from './lib/store';
import { useStudyHub } from './lib/context';

function Shell() {
  const { view, setPaletteOpen } = useStudyHub();

  // ⌘K / Ctrl+K opens the command palette from anywhere
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen(true);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [setPaletteOpen]);

  const viewKey =
    view.type === 'subject'
      ? `subject-${view.subjectId}`
      : view.type === 'semester'
        ? `semester-${view.semesterId}`
        : view.type;

  return (
    <div className="min-h-screen bg-bg text-ink">
      <Sidebar />
      <div className="lg:pl-[280px]">
        <TopBar />
        <main className="mx-auto w-full max-w-[1400px] px-4 pb-20 pt-6 sm:px-6 lg:px-8 lg:pt-8">
          <motion.div
            key={viewKey}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            {view.type === 'home' && <Home />}
            {view.type === 'all' && <FileBrowser mode="all" />}
            {view.type === 'bookmarks' && <FileBrowser mode="bookmarks" />}
            {view.type === 'recent' && <FileBrowser mode="recent" />}
            {view.type === 'subject' && <SubjectView subjectId={view.subjectId} />}
            {view.type === 'semester' && <SemesterView semesterId={view.semesterId} />}
            {view.type === 'admin' && <AdminPanel />}
          </motion.div>
        </main>
        <footer className="border-t border-line px-4 py-6 text-center text-[11.5px] text-muted sm:px-6 lg:px-8">
          StudyHub · A calmer way to keep your semester in one place.
        </footer>
      </div>

      <CommandPalette />
      <UploadModal />
      <MetricsModal />
      <PreviewModal />
      <AIHelper />
      <Toasts />
    </div>
  );
}

export default function App() {
  return (
    <StudyHubProvider>
      <Shell />
    </StudyHubProvider>
  );
}
