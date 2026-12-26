import { AnimatePresence, motion } from 'framer-motion';
import {
  Bookmark,
  Clock3,
  CornerDownLeft,
  Files,
  House,
  Layers,
  Moon,
  Search,
  SearchX,
  ShieldCheck,
  Sparkles,
  Sun,
  Upload,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useStudyHub } from '../lib/context';
import { KIND_META, cn } from '../lib/utils';

interface CmdItem {
  id: string;
  group: string;
  label: string;
  sub?: string;
  icon: LucideIcon;
  tint: string;
  keywords: string;
  run: () => void;
}

export function CommandPalette() {
  const { paletteOpen } = useStudyHub();
  return <AnimatePresence>{paletteOpen && <PalettePanel />}</AnimatePresence>;
}

function PalettePanel() {
  const {
    setPaletteOpen,
    navigate,
    openUpload,
    openAI,
    openPreview,
    toggleTheme,
    toggleAdmin,
    theme,
    adminMode,
    subjects,
    semesters,
    files,
  } = useStudyHub();

  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const items = useMemo<CmdItem[]>(() => {
    const actions: CmdItem[] = [
      {
        id: 'act-upload',
        group: 'Actions',
        label: 'Upload material',
        sub: 'Add a file to a subject',
        icon: Upload,
        tint: '#6366f1',
        keywords: 'add new file upload material',
        run: () => openUpload(),
      },
      {
        id: 'act-ai',
        group: 'Actions',
        label: 'Open Study Helper',
        sub: 'Summaries, flashcards, quizzes',
        icon: Sparkles,
        tint: '#38bdf8',
        keywords: 'ai chat helper study',
        run: () => openAI({}),
      },
      {
        id: 'act-theme',
        group: 'Actions',
        label: theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode',
        sub: 'Appearance',
        icon: theme === 'dark' ? Sun : Moon,
        tint: '#f59e0b',
        keywords: 'theme dark light appearance mode',
        run: () => toggleTheme(),
      },
      {
        id: 'act-admin',
        group: 'Actions',
        label: adminMode ? 'Turn off admin mode' : 'Turn on admin mode',
        sub: 'Moderation tools',
        icon: ShieldCheck,
        tint: '#f59e0b',
        keywords: 'admin moderation review approve',
        run: () => toggleAdmin(),
      },
      {
        id: 'act-home',
        group: 'Actions',
        label: 'Go to Home',
        sub: 'Bento dashboard',
        icon: House,
        tint: '#6366f1',
        keywords: 'dashboard library home',
        run: () => navigate({ type: 'home' }),
      },
      {
        id: 'act-all',
        group: 'Actions',
        label: 'Browse all files',
        sub: 'Full library',
        icon: Files,
        tint: '#38bdf8',
        keywords: 'library all files browse',
        run: () => navigate({ type: 'all' }),
      },
      {
        id: 'act-bookmarks',
        group: 'Actions',
        label: 'Open bookmarks',
        sub: 'Your saved files',
        icon: Bookmark,
        tint: '#f59e0b',
        keywords: 'saved bookmarks reading list',
        run: () => navigate({ type: 'bookmarks' }),
      },
      {
        id: 'act-recent',
        group: 'Actions',
        label: 'Recent uploads',
        sub: 'Newest material first',
        icon: Clock3,
        tint: '#14b8a6',
        keywords: 'recent new latest uploads',
        run: () => navigate({ type: 'recent' }),
      },
    ];

    const subjectItems: CmdItem[] = subjects.map((subject) => {
      const semester = semesters.find((item) => item.id === subject.semesterId);
      return {
        id: `sub-${subject.id}`,
        group: 'Subjects',
        label: subject.name,
        sub: `${subject.code} · ${semester?.term ?? ''}`,
        icon: Layers,
        tint: subject.color,
        keywords: `${subject.code} ${subject.instructor} subject`,
        run: () => navigate({ type: 'subject', subjectId: subject.id }),
      };
    });

    const fileItems: CmdItem[] = files.map((file) => {
      const subject = subjects.find((item) => item.id === file.subjectId);
      const meta = KIND_META[file.kind];
      return {
        id: `file-${file.id}`,
        group: 'Files',
        label: file.title,
        sub: `${subject?.code ?? '—'} · ${meta.label} · ${file.uploadedBy}`,
        icon: meta.icon,
        tint: meta.color,
        keywords: `${file.tags.join(' ')} ${subject?.name ?? ''} ${file.uploadedBy} ${file.description}`,
        run: () => openPreview(file.id),
      };
    });

    return [...actions, ...subjectItems, ...fileItems];
  }, [adminMode, files, navigate, openAI, openPreview, openUpload, semesters, subjects, theme, toggleAdmin, toggleTheme]);

  const filtered = useMemo<CmdItem[]>(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return items.filter((item) => item.group !== 'Files');
    const tokens = trimmed.split(/\s+/);
    return items
      .filter((item) => {
        const haystack = `${item.label} ${item.sub ?? ''} ${item.keywords}`.toLowerCase();
        return tokens.every((token) => haystack.includes(token));
      })
      .slice(0, 24);
  }, [items, query]);

  const grouped = useMemo(() => {
    const map = new Map<string, CmdItem[]>();
    filtered.forEach((item) => {
      const list = map.get(item.group) ?? [];
      list.push(item);
      map.set(item.group, list);
    });
    return Array.from(map.entries());
  }, [filtered]);

  // Focus the input on mount and close on Escape
  useEffect(() => {
    const timer = window.setTimeout(() => inputRef.current?.focus(), 40);
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setPaletteOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [setPaletteOpen]);

  // Keep the highlighted row in view
  useEffect(() => {
    document.getElementById(`cmd-item-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const runItem = (item: CmdItem) => {
    setPaletteOpen(false);
    item.run();
  };

  const onInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActive((prev) => (filtered.length === 0 ? 0 : (prev + 1) % filtered.length));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((prev) => (filtered.length === 0 ? 0 : (prev - 1 + filtered.length) % filtered.length));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const item = filtered[active];
      if (item) runItem(item);
    } else if (event.key === 'Escape') {
      setPaletteOpen(false);
    }
  };

  let flatIndex = -1;

  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center px-4 pt-[9vh] sm:pt-[12vh]">
      <motion.div
        className="absolute inset-0 bg-slate-950/65 backdrop-blur-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={() => setPaletteOpen(false)}
      />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_40px_90px_-30px_rgba(2,6,23,0.75)]"
        initial={{ opacity: 0, y: -14, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -10, scale: 0.98 }}
        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
      >
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search size={17} className="shrink-0 text-accent" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={onInputKeyDown}
            placeholder="Search files, subjects, or type a command…"
            className="h-14 min-w-0 flex-1 bg-transparent text-[14.5px] text-ink outline-none placeholder:text-muted"
            aria-label="Search or run a command"
          />
          <kbd className="hidden shrink-0 rounded-md border border-line bg-surface-2 px-1.5 py-0.5 text-[10.5px] font-medium text-muted sm:inline-flex">esc</kbd>
        </div>

        <div className="max-h-[54vh] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-12 text-center">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-surface-2 text-muted">
                <SearchX size={20} />
              </span>
              <p className="mt-3 text-[14px] font-semibold text-ink">No results for “{query.trim()}”</p>
              <p className="mt-1 max-w-xs text-[12.5px] leading-relaxed text-muted">
                Try a subject code, a tag, or an action like upload.
              </p>
            </div>
          ) : (
            grouped.map(([group, groupItems]) => (
              <div key={group} className="mb-1">
                <p className="px-3 pb-1 pt-2 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-muted">{group}</p>
                {groupItems.map((item) => {
                  flatIndex += 1;
                  const index = flatIndex;
                  const Icon = item.icon;
                  const isActive = index === active;
                  return (
                    <button
                      key={item.id}
                      id={`cmd-item-${index}`}
                      type="button"
                      onMouseEnter={() => setActive(index)}
                      onClick={() => runItem(item)}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors',
                        isActive ? 'bg-accent/10' : 'hover:bg-surface-2',
                      )}
                    >
                      <span
                        className="grid h-8 w-8 shrink-0 place-items-center rounded-lg"
                        style={{ backgroundColor: `${item.tint}1c`, color: item.tint }}
                      >
                        <Icon size={16} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={cn('block truncate text-[13.5px] font-medium', isActive ? 'text-accent' : 'text-ink')}>
                          {item.label}
                        </span>
                        {item.sub && <span className="block truncate text-[11.5px] text-muted">{item.sub}</span>}
                      </span>
                      {isActive && <CornerDownLeft size={14} className="shrink-0 text-accent" />}
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-line bg-surface-2/60 px-4 py-2.5 text-[11px] text-muted">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-line bg-surface px-1 py-0.5 text-[10px]">↑</kbd>
              <kbd className="rounded border border-line bg-surface px-1 py-0.5 text-[10px]">↓</kbd>
              navigate
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-line bg-surface px-1 py-0.5 text-[10px]">↵</kbd>
              open
            </span>
          </div>
          <span className="hidden items-center gap-1 sm:inline-flex">
            <Sparkles size={11} className="text-accent-2" /> StudyHub Command
          </span>
        </div>
      </motion.div>
    </div>
  );
}
