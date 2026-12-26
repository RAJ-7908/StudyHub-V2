import { Bookmark, Clock3, Files, Search, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { useStudyHub } from '../lib/context';
import type { FileKind } from '../types';
import { FILE_KINDS, KIND_META, sortFiles, type SortKey } from '../lib/utils';
import { FileGrid } from './FileGrid';
import { FilterChip } from './ui';

const MODE_CONFIG: Record<'all' | 'bookmarks' | 'recent', { title: string; sub: string; icon: LucideIcon }> = {
  all: {
    title: 'All files',
    sub: 'Every note, deck, paper and recording in your library.',
    icon: Files,
  },
  bookmarks: {
    title: 'Bookmarks',
    sub: 'Your personal reading list — saved for quick access.',
    icon: Bookmark,
  },
  recent: {
    title: 'Recent uploads',
    sub: 'The newest material shared across your semesters.',
    icon: Clock3,
  },
};

export function FileBrowser({ mode }: { mode: 'all' | 'bookmarks' | 'recent' }) {
  const { files, subjects, bookmarks, navigate, openUpload } = useStudyHub();
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<FileKind | 'all'>('all');
  const [sort, setSort] = useState<SortKey>('newest');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');

  const config = MODE_CONFIG[mode];
  const HeaderIcon = config.icon;

  let base = files;
  if (mode === 'bookmarks') base = files.filter((file) => bookmarks.includes(file.id));
  if (mode === 'recent') base = sortFiles(files, 'newest').slice(0, 12);

  const scope = mode === 'all' && subjectFilter !== 'all' ? base.filter((file) => file.subjectId === subjectFilter) : base;
  const kindsPresent = FILE_KINDS.filter((item) => scope.some((file) => file.kind === item));
  const trimmed = query.trim().toLowerCase();

  const visible = sortFiles(
    scope.filter((file) => {
      const matchesKind = kind === 'all' || file.kind === kind;
      const matchesQuery =
        trimmed.length === 0 ||
        `${file.title} ${file.tags.join(' ')} ${file.uploadedBy} ${file.description}`.toLowerCase().includes(trimmed);
      return matchesKind && matchesQuery;
    }),
    sort,
  );

  const clearFilters = () => {
    setQuery('');
    setKind('all');
    setSubjectFilter('all');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-accent/10 text-accent">
            <HeaderIcon size={20} />
          </span>
          <div>
            <h1 className="font-display text-[24px] font-extrabold leading-tight tracking-tight text-ink sm:text-[28px]">
              {config.title}
            </h1>
            <p className="mt-1 text-[13px] text-muted">{config.sub}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="chip bg-surface-2 px-2.5 py-1 text-[11.5px] text-muted">{visible.length} shown</span>
          <button type="button" onClick={() => openUpload()} className="btn-primary">
            Upload material
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-3 sm:p-4">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by title, tag, uploader or description…"
              aria-label="Search files"
              className="h-10 w-full rounded-xl border border-line bg-surface-2/60 pl-9 pr-3 text-[13px] text-ink outline-none transition placeholder:text-muted focus:border-accent/60 focus:bg-surface"
            />
          </div>
          {mode === 'all' && (
            <select
              value={subjectFilter}
              onChange={(event) => setSubjectFilter(event.target.value)}
              aria-label="Filter by subject"
              className="h-10 rounded-xl border border-line bg-surface px-3 text-[12.5px] font-medium text-ink-2 outline-none transition focus:border-accent/60 sm:w-56"
            >
              <option value="all">All subjects</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.code} · {subject.name}
                </option>
              ))}
            </select>
          )}
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value as SortKey)}
            aria-label="Sort files"
            className="h-10 rounded-xl border border-line bg-surface px-3 text-[12.5px] font-medium text-ink-2 outline-none transition focus:border-accent/60 sm:w-44"
          >
            <option value="newest">Newest first</option>
            <option value="downloads">Most downloaded</option>
            <option value="az">Title A–Z</option>
          </select>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <FilterChip active={kind === 'all'} onClick={() => setKind('all')} label={`All types ${scope.length}`} />
          {kindsPresent.map((item) => {
            const meta = KIND_META[item];
            const count = scope.filter((file) => file.kind === item).length;
            return (
              <FilterChip
                key={item}
                active={kind === item}
                onClick={() => setKind(item)}
                label={`${meta.label} ${count}`}
                icon={meta.icon}
                tint={meta.color}
              />
            );
          })}
        </div>
      </div>

      {mode === 'bookmarks' && base.length === 0 ? (
        <FileGrid
          files={[]}
          emptyIcon={Bookmark}
          emptyTitle="No bookmarks yet"
          emptyText="Tap the bookmark icon on any file card to keep it here for quick access before an exam."
          emptyAction={
            <button type="button" className="btn-primary" onClick={() => navigate({ type: 'all' })}>
              Browse all files
            </button>
          }
        />
      ) : (
        <FileGrid
          files={visible}
          emptyTitle="No files match your filters"
          emptyText="Try a different keyword, file type or subject — or clear everything to start again."
          emptyAction={
            <button type="button" className="btn-soft" onClick={clearFilters}>
              Clear filters
            </button>
          }
        />
      )}
    </div>
  );
}
