import { ArrowLeft, Check, CircleCheck, Flame, Info, Search, Sparkles, Upload } from 'lucide-react';
import { useState } from 'react';
import { useStudyHub } from '../lib/context';
import { conceptCoverage } from '../lib/metrics';
import type { FileKind } from '../types';
import { FILE_KINDS, KIND_META, cn, pluralize, sortFiles, type SortKey } from '../lib/utils';
import { FileGrid } from './FileGrid';
import { EmptyState, FilterChip, ProgressBar, SubjectGlyph } from './ui';

export function SubjectView({ subjectId }: { subjectId: string }) {
  const { subjects, semesters, files, bookmarks, navigate, openUpload, openAI, openMetrics } = useStudyHub();
  const [kindFilter, setKindFilter] = useState<FileKind | 'all'>('all');
  const [sort, setSort] = useState<SortKey>('newest');

  const subject = subjects.find((item) => item.id === subjectId);
  if (!subject) {
    return (
      <EmptyState
        icon={Search}
        title="Subject not found"
        text="This subject may have been removed from your workspace."
        action={
          <button type="button" className="btn-primary" onClick={() => navigate({ type: 'home' })}>
            Back to Home
          </button>
        }
      />
    );
  }

  const semester = semesters.find((item) => item.id === subject.semesterId);
  const subjectFiles = files.filter((file) => file.subjectId === subject.id);
  const totalDownloads = subjectFiles.reduce((sum, file) => sum + file.downloads, 0);
  const savedCount = subjectFiles.filter((file) => bookmarks.includes(file.id)).length;
  const kindsPresent = FILE_KINDS.filter((kind) => subjectFiles.some((file) => file.kind === kind));
  const coverage = conceptCoverage(subject, files);
  const coveredTerms = new Set(coverage.covered.map((concept) => concept.term));

  const visible = sortFiles(
    subjectFiles.filter((file) => kindFilter === 'all' || file.kind === kindFilter),
    sort,
  );

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => navigate({ type: 'semester', semesterId: subject.semesterId })}
        className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-muted transition hover:text-ink"
      >
        <ArrowLeft size={14} /> {semester ? `${semester.term} · ${semester.name}` : 'Back to semester'}
      </button>

      <section className="relative overflow-hidden rounded-3xl border border-line bg-surface p-6 sm:p-7">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.16]"
          style={{
            background: `radial-gradient(70% 120% at 0% 0%, ${subject.color}, transparent 60%), radial-gradient(50% 100% at 100% 100%, ${subject.color}, transparent 65%)`,
          }}
        />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex min-w-0 items-start gap-3.5">
            <SubjectGlyph subject={subject} size="lg" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="chip" style={{ backgroundColor: `${subject.color}1c`, color: subject.color }}>
                  {subject.code}
                </span>
                {subject.examInDays > 0 && (
                  <span className="chip bg-rose-500/10 text-rose-500 dark:text-rose-400">
                    <Flame size={11} /> Exam in {subject.examInDays} days
                  </span>
                )}
                {coverage.percent === 100 && (
                  <span className="chip bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    <CircleCheck size={11} /> All concepts covered
                  </span>
                )}
              </div>
              <h1 className="mt-2 font-display text-[24px] font-extrabold leading-tight tracking-tight text-ink sm:text-[28px]">
                {subject.name}
              </h1>
              <p className="mt-1 text-[13px] text-muted">
                {subject.instructor} · {semester?.term} · {pluralize(subjectFiles.length, 'file')}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button type="button" onClick={() => openUpload(subject.id)} className="btn-primary">
              <Upload size={16} /> Upload to {subject.code}
            </button>
            <button type="button" onClick={() => openAI({ subjectId: subject.id })} className="btn-soft">
              <Sparkles size={15} className="text-accent-2" /> Ask Study Helper
            </button>
          </div>
        </div>

        <div className="relative mt-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-line bg-surface-2/70 p-3.5">
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-muted">
              Key concepts covered
              <button
                type="button"
                onClick={openMetrics}
                aria-label="How these numbers work"
                title="How these numbers work"
                className="grid h-4 w-4 place-items-center rounded-full text-muted transition hover:text-accent"
              >
                <Info size={12} />
              </button>
            </p>
            <p className="mt-1 text-[18px] font-bold tabular-nums text-ink">
              {coverage.covered.length} of {coverage.total}
            </p>
            <ProgressBar value={coverage.percent} color={subject.color} className="mt-2" />
            <p className="mt-2 text-[11px] text-muted">Published files only</p>
          </div>
          <div className="rounded-2xl border border-line bg-surface-2/70 p-3.5">
            <p className="text-[11px] font-medium text-muted">Downloads</p>
            <p className="mt-1 text-[18px] font-bold tabular-nums text-ink">{totalDownloads.toLocaleString()}</p>
            <p className="mt-2 text-[11px] text-muted">Counted per download</p>
          </div>
          <div className="rounded-2xl border border-line bg-surface-2/70 p-3.5">
            <p className="text-[11px] font-medium text-muted">Bookmarked</p>
            <p className="mt-1 text-[18px] font-bold tabular-nums text-ink">{savedCount}</p>
            <p className="mt-2 text-[11px] text-muted">Saved by you</p>
          </div>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-[18px] font-bold tracking-tight text-ink">Study materials</h2>
              <p className="text-[12.5px] text-muted">
                Showing {visible.length} of {subjectFiles.length} files
              </p>
            </div>
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as SortKey)}
              aria-label="Sort files"
              className="h-9 rounded-xl border border-line bg-surface px-3 text-[12.5px] font-medium text-ink-2 outline-none transition focus:border-accent/60"
            >
              <option value="newest">Newest first</option>
              <option value="downloads">Most downloaded</option>
              <option value="az">Title A–Z</option>
            </select>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <FilterChip active={kindFilter === 'all'} onClick={() => setKindFilter('all')} label={`All ${subjectFiles.length}`} />
            {kindsPresent.map((kind) => {
              const meta = KIND_META[kind];
              const count = subjectFiles.filter((file) => file.kind === kind).length;
              return (
                <FilterChip
                  key={kind}
                  active={kindFilter === kind}
                  onClick={() => setKindFilter(kind)}
                  label={`${meta.label} ${count}`}
                  icon={meta.icon}
                  tint={meta.color}
                />
              );
            })}
          </div>

          <FileGrid
            files={visible}
            columns="two"
            emptyTitle="No files of this type yet"
            emptyText="Try another file type, or upload material for this subject."
            emptyAction={
              <button type="button" className="btn-soft" onClick={() => setKindFilter('all')}>
                Show all files
              </button>
            }
          />
        </div>

        <aside>
          <div className="rounded-2xl border border-line bg-surface p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[13px] font-semibold text-ink">Key concepts</h3>
              <span className="chip bg-surface-2 text-[10.5px] text-muted">
                {coverage.covered.length}/{coverage.total} covered
              </span>
            </div>
            <p className="mt-0.5 text-[11.5px] text-muted">Checked = at least one published file.</p>
            <ul className="mt-4 space-y-3">
              {subject.concepts.map((concept, index) => {
                const isCovered = coveredTerms.has(concept.term);
                return (
                  <li key={concept.term} className="flex gap-2.5">
                    <span
                      className={cn(
                        'mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md text-[10px] font-bold tabular-nums',
                        !isCovered && 'bg-surface-2 text-muted ring-1 ring-inset ring-line',
                      )}
                      style={isCovered ? { backgroundColor: `${subject.color}1c`, color: subject.color } : undefined}
                    >
                      {isCovered ? <Check size={12} strokeWidth={3} /> : index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[12.5px] font-semibold text-ink">{concept.term}</p>
                      <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-relaxed text-muted">{concept.def}</p>
                      {!isCovered && (
                        <p className="mt-1 text-[10.5px] font-medium text-amber-600 dark:text-amber-400">
                          No published file yet
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
            <button
              type="button"
              onClick={() => openAI({ subjectId: subject.id }, 'Quiz me on this subject')}
              className="btn-soft mt-4 h-9 w-full text-[12.5px]"
            >
              <Sparkles size={14} className="text-accent-2" /> Quiz me on covered concepts
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
