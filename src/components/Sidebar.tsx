import { AnimatePresence, motion } from 'framer-motion';
import {
  Bookmark,
  ChevronDown,
  Clock3,
  Files,
  GraduationCap,
  House,
  Layers,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { CURRENT_USER, PROGRAM, YEAR_LABEL } from '../data/seed';
import { useStudyHub } from '../lib/context';
import { cn } from '../lib/utils';
import { Avatar, SubjectGlyph, Switch } from './ui';

function navItemClass(active: boolean): string {
  return cn(
    'group relative flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13.5px] font-medium transition-colors',
    active ? 'bg-accent/10 text-accent' : 'text-ink-2 hover:bg-surface-2 hover:text-ink',
  );
}

function ActiveBar() {
  return <span className="absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-r-full bg-accent" />;
}

function SectionLabel({ children }: { children: string }) {
  return (
    <p className="px-2.5 pb-1 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-muted">{children}</p>
  );
}

function SidebarInner({ onClose }: { onClose?: () => void }) {
  const {
    view,
    navigate,
    semesters,
    subjects,
    files,
    bookmarks,
    adminMode,
    toggleAdmin,
    theme,
    toggleTheme,
    openAI,
  } = useStudyHub();

  const activeSemester = semesters.find((semester) => semester.active) ?? semesters[0];
  // Explicit user toggles override the defaults (active semester + semester containing the current view).
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const pendingCount = files.filter((file) => file.status === 'pending').length;

  return (
    <div className="flex h-full min-h-0 flex-col bg-surface">
      {/* Brand */}
      <div className="flex h-16 shrink-0 items-center gap-2.5 px-4">
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[linear-gradient(135deg,#6366f1,#4f46e5_50%,#38bdf8)] text-white shadow-lg shadow-indigo-500/30">
          <Layers size={18} strokeWidth={2.4} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-display text-[17px] font-extrabold leading-none tracking-tight text-ink">StudyHub</p>
          <p className="mt-1 text-[10px] font-medium uppercase tracking-[0.16em] text-muted">Study library</p>
        </div>
        {onClose && (
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close sidebar">
            <X size={18} />
          </button>
        )}
      </div>

      {/* Workspace switcher */}
      <div className="px-3">
        <button
          type="button"
          onClick={() => navigate({ type: 'semester', semesterId: activeSemester.id })}
          className="focus-ring flex w-full items-center gap-2.5 rounded-xl border border-line bg-surface-2 px-3 py-2.5 text-left transition hover:border-accent/40 hover:bg-surface-3"
        >
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-accent/12 text-accent">
            <GraduationCap size={17} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[12.5px] font-semibold text-ink">{PROGRAM}</span>
            <span className="block truncate text-[11px] text-muted">
              {YEAR_LABEL} · {activeSemester.name}
            </span>
          </span>
          <ChevronDown size={15} className="shrink-0 -rotate-90 text-muted" />
        </button>
      </div>

      {/* Scrollable navigation */}
      <div className="mt-4 flex-1 space-y-6 overflow-y-auto px-3 pb-4">
        <nav className="space-y-1" aria-label="Library">
          <SectionLabel>Library</SectionLabel>
          <button type="button" onClick={() => navigate({ type: 'home' })} className={navItemClass(view.type === 'home')}>
            {view.type === 'home' && <ActiveBar />}
            <House size={16} />
            <span className="flex-1 text-left">Home</span>
          </button>
          <button type="button" onClick={() => navigate({ type: 'all' })} className={navItemClass(view.type === 'all')}>
            {view.type === 'all' && <ActiveBar />}
            <Files size={16} />
            <span className="flex-1 text-left">All files</span>
            <span className="rounded-md bg-surface-2 px-1.5 py-0.5 text-[10.5px] font-semibold tabular-nums text-muted">{files.length}</span>
          </button>
          <button type="button" onClick={() => navigate({ type: 'bookmarks' })} className={navItemClass(view.type === 'bookmarks')}>
            {view.type === 'bookmarks' && <ActiveBar />}
            <Bookmark size={16} />
            <span className="flex-1 text-left">Bookmarks</span>
            <span className={cn('rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold tabular-nums', view.type === 'bookmarks' ? 'bg-accent/15 text-accent' : 'bg-surface-2 text-muted')}>{bookmarks.length}</span>
          </button>
          <button type="button" onClick={() => navigate({ type: 'recent' })} className={navItemClass(view.type === 'recent')}>
            {view.type === 'recent' && <ActiveBar />}
            <Clock3 size={16} />
            <span className="flex-1 text-left">Recent uploads</span>
          </button>
        </nav>

        <div>
          <SectionLabel>Semesters &amp; subjects</SectionLabel>
          <div className="mt-1.5 space-y-1">
            {semesters.map((semester) => {
              const containsActiveView =
                view.type === 'semester'
                  ? view.semesterId === semester.id
                  : view.type === 'subject' &&
                    subjects.find((subject) => subject.id === view.subjectId)?.semesterId === semester.id;
              const isOpen = expanded[semester.id] ?? (semester.active || containsActiveView);
              const semesterSubjects = subjects.filter((subject) => subject.semesterId === semester.id);
              const semesterActive = view.type === 'semester' && view.semesterId === semester.id;
              return (
                <div key={semester.id}>
                  <div className={cn('flex items-center gap-0.5 rounded-xl px-1 transition-colors', semesterActive ? 'bg-accent/10' : 'hover:bg-surface-2')}>
                    <button
                      type="button"
                      onClick={() => navigate({ type: 'semester', semesterId: semester.id })}
                      className="focus-ring flex min-w-0 flex-1 items-center gap-2 rounded-lg px-1.5 py-2 text-left"
                    >
                      <span className={cn('truncate text-[13px] font-semibold', semesterActive ? 'text-accent' : 'text-ink')}>{semester.term}</span>
                      <span className="shrink-0 text-[11px] text-muted">{semester.name.replace('Semester ', 'Sem ')}</span>
                      {semester.active && (
                        <span className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_0_3px_rgba(52,211,153,0.18)]" title="Current semester" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setExpanded((prev) => ({ ...prev, [semester.id]: !isOpen }))}
                      aria-label={`${isOpen ? 'Collapse' : 'Expand'} ${semester.term} subjects`}
                      aria-expanded={isOpen}
                      className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-muted transition hover:bg-surface-3 hover:text-ink"
                    >
                      <ChevronDown size={15} className={cn('transition-transform duration-200', isOpen && 'rotate-180')} />
                    </button>
                  </div>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2, ease: 'easeOut' }}
                        className="overflow-hidden"
                      >
                        <div className="ml-[15px] mt-0.5 space-y-0.5 border-l border-line pl-2.5">
                          {semesterSubjects.map((subject) => {
                            const subjectActive = view.type === 'subject' && view.subjectId === subject.id;
                            const count = files.filter((file) => file.subjectId === subject.id).length;
                            return (
                              <button
                                key={subject.id}
                                type="button"
                                onClick={() => navigate({ type: 'subject', subjectId: subject.id })}
                                className={cn(
                                  'flex w-full items-center gap-1.5 rounded-lg px-1.5 py-1.5 text-left text-[12px] transition-colors',
                                  subjectActive ? 'bg-accent/10 font-semibold text-accent' : 'text-ink-2 hover:bg-surface-2 hover:text-ink',
                                )}
                              >
                                <SubjectGlyph subject={subject} size="sm" className="!h-[22px] !w-[22px] !rounded-md" />
                                <span className="min-w-0 flex-1 truncate">{subject.name}</span>
                                <span className="shrink-0 text-[10.5px] tabular-nums text-muted">{count}</span>
                              </button>
                            );
                          })}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-1">
          <SectionLabel>Workspace</SectionLabel>
          <button type="button" onClick={() => openAI({})} className={navItemClass(false)}>
            <Sparkles size={16} className="text-accent-2" />
            <span className="flex-1 text-left">Study Helper</span>
            <span className="chip bg-accent/10 text-accent">AI</span>
          </button>
          {adminMode && (
            <button type="button" onClick={() => navigate({ type: 'admin' })} className={navItemClass(view.type === 'admin')}>
              {view.type === 'admin' && <ActiveBar />}
              <ShieldCheck size={16} />
              <span className="flex-1 text-left">Admin console</span>
              {pendingCount > 0 && (
                <span className="rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[10.5px] font-semibold tabular-nums text-amber-600 dark:text-amber-400">{pendingCount}</span>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="shrink-0 space-y-2.5 border-t border-line p-3">
        <div className="flex items-center gap-2.5 rounded-xl border border-line bg-surface-2 px-3 py-2.5">
          <span className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-lg', adminMode ? 'bg-amber-500/15 text-amber-500' : 'bg-surface-3 text-muted')}>
            <ShieldCheck size={16} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[12.5px] font-semibold leading-tight text-ink">Admin mode</p>
            <p className="truncate text-[11px] text-muted">{adminMode ? 'Moderation tools unlocked' : 'Moderate & manage files'}</p>
          </div>
          <Switch checked={adminMode} onChange={toggleAdmin} label="Toggle admin mode" />
        </div>
        <div className="flex items-center gap-2.5 px-1">
          <Avatar name={CURRENT_USER} size="lg" color="#6366f1" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold leading-tight text-ink">{CURRENT_USER}</p>
            <p className="truncate text-[11px] text-muted">{adminMode ? 'Student · Admin mode' : 'Student'}</p>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="icon-btn"
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        </div>
      </div>
    </div>
  );
}

export function Sidebar() {
  const { sidebarOpen, setSidebarOpen } = useStudyHub();

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[280px] border-r border-line lg:block">
        <SidebarInner />
      </aside>
      <AnimatePresence>
        {sidebarOpen && (
          <div className="fixed inset-0 z-[55] lg:hidden">
            <motion.div
              className="absolute inset-0 bg-slate-950/65 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSidebarOpen(false)}
            />
            <motion.aside
              className="absolute inset-y-0 left-0 w-[292px] max-w-[86vw] border-r border-line shadow-2xl"
              initial={{ x: -320 }}
              animate={{ x: 0 }}
              exit={{ x: -320 }}
              transition={{ type: 'spring', stiffness: 380, damping: 36 }}
            >
              <SidebarInner onClose={() => setSidebarOpen(false)} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
