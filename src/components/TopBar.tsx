import { ChevronRight, Menu, Moon, Search, ShieldCheck, Sparkles, Sun, Upload } from 'lucide-react';
import { useStudyHub } from '../lib/context';
import type { View } from '../types';
import { cn } from '../lib/utils';

interface Crumb {
  label: string;
  to?: View;
}

export function TopBar() {
  const {
    view,
    navigate,
    openUpload,
    openAI,
    setPaletteOpen,
    setSidebarOpen,
    theme,
    toggleTheme,
    semesters,
    subjects,
    adminMode,
  } = useStudyHub();

  const crumbs: Crumb[] = (() => {
    switch (view.type) {
      case 'home':
        return [{ label: 'Library', to: { type: 'home' } }, { label: 'Home' }];
      case 'all':
        return [{ label: 'Library', to: { type: 'home' } }, { label: 'All files' }];
      case 'bookmarks':
        return [{ label: 'Library', to: { type: 'home' } }, { label: 'Bookmarks' }];
      case 'recent':
        return [{ label: 'Library', to: { type: 'home' } }, { label: 'Recent uploads' }];
      case 'subject': {
        const subject = subjects.find((item) => item.id === view.subjectId);
        const semester = semesters.find((item) => item.id === subject?.semesterId);
        return [
          { label: 'Library', to: { type: 'home' } },
          ...(semester ? [{ label: semester.term, to: { type: 'semester', semesterId: semester.id } as View }] : []),
          { label: subject ? `${subject.code} ${subject.name}` : 'Subject' },
        ];
      }
      case 'semester': {
        const semester = semesters.find((item) => item.id === view.semesterId);
        return [{ label: 'Library', to: { type: 'home' } }, { label: semester?.term ?? 'Semester' }];
      }
      case 'admin':
        return [{ label: 'Workspace', to: { type: 'home' } }, { label: 'Admin console' }];
      default:
        return [{ label: 'Library' }];
    }
  })();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-line bg-bg/80 px-3 backdrop-blur-xl sm:gap-3 sm:px-6 lg:px-8">
      <button
        type="button"
        className="icon-btn -ml-1 shrink-0 lg:hidden"
        onClick={() => setSidebarOpen(true)}
        aria-label="Open sidebar"
      >
        <Menu size={19} />
      </button>

      <nav aria-label="Breadcrumb" className="hidden min-w-0 shrink items-center gap-0.5 text-[13px] lg:flex">
        {crumbs.map((crumb, index) => {
          const last = index === crumbs.length - 1;
          return (
            <span key={`${crumb.label}-${index}`} className="flex min-w-0 items-center gap-0.5">
              {index > 0 && <ChevronRight size={14} className="shrink-0 text-muted/70" />}
              {crumb.to && !last ? (
                <button
                  type="button"
                  onClick={() => navigate(crumb.to as View)}
                  className="max-w-[130px] truncate rounded-md px-1 py-0.5 text-muted transition hover:bg-surface-2 hover:text-ink"
                >
                  {crumb.label}
                </button>
              ) : (
                <span className={cn('max-w-[210px] truncate px-1', last ? 'font-semibold text-ink' : 'text-muted')}>
                  {crumb.label}
                </span>
              )}
            </span>
          );
        })}
      </nav>

      <button
        type="button"
        onClick={() => setPaletteOpen(true)}
        aria-label="Search files, subjects, or run a command"
        className="focus-ring group mx-auto flex h-10 min-w-0 flex-1 items-center gap-2.5 rounded-xl border border-line bg-surface px-3 text-left text-[13px] text-muted shadow-sm transition hover:border-accent/45 hover:shadow-md sm:max-w-xl"
      >
        <Search size={16} className="shrink-0 transition-colors group-hover:text-accent" />
        <span className="min-w-0 flex-1 truncate">Search files, subjects, or run a command…</span>
        <kbd className="hidden shrink-0 items-center gap-0.5 rounded-md border border-line bg-surface-2 px-1.5 py-0.5 text-[10.5px] font-medium text-muted sm:inline-flex">
          ⌘K
        </kbd>
      </button>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        {adminMode && (
          <button
            type="button"
            onClick={() => navigate({ type: 'admin' })}
            className="chip hidden border border-amber-500/25 bg-amber-500/10 text-amber-600 transition hover:bg-amber-500/20 md:inline-flex dark:text-amber-400"
            title="Open admin console"
          >
            <ShieldCheck size={12} /> Admin
          </button>
        )}
        <button type="button" onClick={() => openAI({})} className="btn-soft hidden h-10 sm:inline-flex" title="Open AI Study Helper">
          <Sparkles size={15} className="text-accent-2" />
          <span className="hidden md:inline">Study Helper</span>
        </button>
        <button type="button" onClick={() => openUpload()} className="btn-primary px-3 sm:px-4" title="Upload material">
          <Upload size={16} />
          <span className="hidden sm:inline">Upload</span>
        </button>
        <button
          type="button"
          onClick={toggleTheme}
          className="icon-btn hidden sm:inline-flex"
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        >
          {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
        </button>
      </div>
    </header>
  );
}
