import {
  ArrowDownToLine,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Lightbulb,
  Sparkles,
  Video,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { buildDocument } from '../lib/document';
import { useStudyHub } from '../lib/context';
import { KIND_META, cn, formatDate, formatKb, timeAgo } from '../lib/utils';
import { Avatar, KindGlyph, Modal, RichText } from './ui';

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd className="text-right font-medium text-ink-2">{value}</dd>
    </div>
  );
}

export function PreviewModal() {
  const {
    previewId,
    previewOpen,
    closePreview,
    fileMap,
    files,
    subjects,
    bookmarks,
    toggleBookmark,
    downloadFile,
    openAI,
    openPreview,
  } = useStudyHub();

  // The page is stored together with the file it belongs to, so switching files
  // starts back at page 1 without any reset effects.
  const [pageState, setPageState] = useState<{ fileId: string; page: number } | null>(null);

  const file = previewId ? fileMap[previewId] : undefined;
  const subject = file ? subjects.find((item) => item.id === file.subjectId) : undefined;

  if (!file || !subject) {
    return (
      <Modal open={false} onClose={closePreview} className="max-w-5xl">
        <div />
      </Modal>
    );
  }

  const pages = buildDocument(file, subject);
  const lastIndex = Math.max(pages.length - 1, 0);
  const requestedPage = pageState && pageState.fileId === file.id ? pageState.page : 0;
  const safePage = Math.min(Math.max(requestedPage, 0), lastIndex);
  const current = pages[safePage];
  const goTo = (index: number) => setPageState({ fileId: file.id, page: Math.min(Math.max(index, 0), lastIndex) });

  const saved = bookmarks.includes(file.id);
  const meta = KIND_META[file.kind];
  const related = [...files]
    .filter((item) => item.subjectId === file.subjectId && item.id !== file.id && item.status === 'published')
    .sort((a, b) => b.downloads - a.downloads)
    .slice(0, 3);

  return (
    <Modal open={previewOpen} onClose={closePreview} className="max-w-5xl">
      <div className="flex h-[92vh] flex-col overflow-hidden rounded-t-3xl border border-line bg-surface shadow-2xl sm:h-[88vh] sm:rounded-3xl">
        {/* Header */}
        <div className="flex shrink-0 items-center gap-3 border-b border-line px-4 py-3 sm:px-5">
          <KindGlyph kind={file.kind} />
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-[14.5px] font-semibold text-ink">{file.title}</h2>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-muted">
              <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color: subject.color }}>
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: subject.color }} />
                {subject.code}
              </span>
              <span>·</span>
              <span>{meta.label}</span>
              <span>·</span>
              <span>
                {file.pages} {file.pages === 1 ? 'page' : 'pages'}
              </span>
              {file.status === 'pending' && (
                <>
                  <span>·</span>
                  <span className="font-medium text-amber-500">Pending review</span>
                </>
              )}
            </div>
          </div>
          <button type="button" onClick={closePreview} className="icon-btn shrink-0" aria-label="Close preview">
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto md:flex-row md:overflow-hidden">
          {/* Document viewer */}
          <div className="flex flex-col bg-surface-2/60 md:min-h-0 md:flex-1 md:overflow-hidden">
            <div className="px-4 py-5 sm:px-8 sm:py-7 md:min-h-0 md:flex-1 md:overflow-y-auto">
              {file.kind === 'video' && (
                <div className="relative mx-auto mb-5 max-w-2xl overflow-hidden rounded-2xl border border-line">
                  <img
                    src="/images/study-late.jpg"
                    alt="Lecture recording poster"
                    className="h-52 w-full object-cover sm:h-64"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/10 to-transparent" />
                  <div className="absolute bottom-3 left-3 flex items-center gap-2 text-white">
                    <span className="chip bg-white/15 backdrop-blur">
                      <Video size={11} /> Recording
                    </span>
                    <span className="text-[12px] text-slate-200">Guest lecture · 48 min</span>
                  </div>
                </div>
              )}

              <article key={`${file.id}-${safePage}`} className="paper mx-auto max-w-2xl rounded-2xl p-6 sm:p-9">
                {safePage === 0 && (
                  <header className="mb-6 border-b border-line pb-5">
                    <h1 className="font-display text-[22px] font-extrabold leading-tight tracking-tight text-ink sm:text-[27px]">
                      {file.title}
                    </h1>
                    <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-muted">
                      <span className="inline-flex items-center gap-1.5 font-medium text-ink-2">
                        <Avatar name={file.uploadedBy} size="xs" /> {file.uploadedBy}
                      </span>
                      <span>·</span>
                      <span>{formatDate(file.uploadedAt)}</span>
                      <span>·</span>
                      <span>
                        {file.pages} {file.pages === 1 ? 'page' : 'pages'}
                      </span>
                    </div>
                  </header>
                )}

                {current.kicker && (
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-accent">{current.kicker}</p>
                )}
                <h2 className="mt-1.5 font-display text-[18px] font-bold tracking-tight text-ink sm:text-[20px]">
                  {current.heading}
                </h2>

                {current.intro && <p className="mt-3 text-[13.5px] leading-[1.85] text-ink-2">{current.intro}</p>}

                {current.terms && (
                  <div className="mt-5 space-y-2.5">
                    {current.terms.map((term) => (
                      <div key={term.term} className="rounded-xl border border-line bg-surface-2/50 p-3.5">
                        <p className="text-[13px] font-semibold text-ink">{term.term}</p>
                        <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{term.def}</p>
                      </div>
                    ))}
                  </div>
                )}

                {current.bullets && (
                  <ul className="mt-5 space-y-2.5">
                    {current.bullets.map((bullet, index) => (
                      <li key={index} className="flex gap-2.5 text-[13px] leading-relaxed text-ink-2">
                        <span className="mt-[8px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                        <span>
                          <RichText text={bullet} />
                        </span>
                      </li>
                    ))}
                  </ul>
                )}

                {current.code && (
                  <div className="mt-5 overflow-hidden rounded-xl border border-line">
                    <div className="flex items-center justify-between bg-[#0b1426] px-4 py-2 text-[10.5px] font-medium uppercase tracking-wider text-slate-400">
                      <span>Code sample</span>
                      <span className="text-cyan-300">Python</span>
                    </div>
                    <pre className="overflow-x-auto bg-[#0b1426] px-4 pb-4 pt-1 text-[11.5px] leading-relaxed text-slate-200">
                      <code className="font-mono">{current.code}</code>
                    </pre>
                  </div>
                )}

                {current.callout && (
                  <div className="mt-5 flex gap-2.5 rounded-xl border border-accent/25 bg-accent/[0.07] p-3.5 text-[12.5px] leading-relaxed text-ink-2">
                    <Lightbulb size={16} className="mt-0.5 shrink-0 text-accent" />
                    <span>
                      <RichText text={current.callout} />
                    </span>
                  </div>
                )}

                <p className="mt-8 border-t border-line pt-4 text-center text-[10.5px] text-muted">
                  StudyHub · {subject.code} · {file.title}
                </p>
              </article>
            </div>

            {/* Pager */}
            <div className="flex shrink-0 items-center justify-between gap-2 border-t border-line bg-surface px-3 py-3 sm:px-6">
              <button
                type="button"
                onClick={() => goTo(safePage - 1)}
                disabled={safePage === 0}
                className="btn-soft h-9 px-2.5 text-[12.5px] disabled:pointer-events-none disabled:opacity-40 sm:px-3"
              >
                <ChevronLeft size={15} />
                <span className="hidden sm:inline">Previous</span>
              </button>
              <div className="flex items-center gap-1.5">
                {pages.map((_, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => goTo(index)}
                    aria-label={`Go to page ${index + 1}`}
                    aria-current={index === safePage ? 'page' : undefined}
                    className={cn(
                      'h-2 rounded-full transition-all',
                      index === safePage ? 'w-6 bg-accent' : 'w-2 bg-surface-3 hover:bg-line-strong',
                    )}
                  />
                ))}
                <span className="ml-1.5 text-[11.5px] tabular-nums text-muted">
                  Page {safePage + 1} of {pages.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() => goTo(safePage + 1)}
                disabled={safePage >= lastIndex}
                className="btn-soft h-9 px-2.5 text-[12.5px] disabled:pointer-events-none disabled:opacity-40 sm:px-3"
              >
                <span className="hidden sm:inline">Next</span>
                <ChevronRight size={15} />
              </button>
            </div>
          </div>

          {/* Details aside */}
          <aside className="w-full shrink-0 space-y-5 border-t border-line p-5 md:w-[300px] md:overflow-y-auto md:border-l md:border-t-0">
            <div className="space-y-2">
              <button type="button" onClick={() => downloadFile(file.id)} className="btn-primary w-full">
                <ArrowDownToLine size={16} /> Download notes
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => toggleBookmark(file.id)}
                  className={cn(
                    'btn-soft h-10 text-[12.5px]',
                    saved && 'border-amber-400/50 text-amber-600 hover:border-amber-400/70 dark:text-amber-400',
                  )}
                >
                  <Bookmark size={14} className={saved ? 'fill-amber-400 text-amber-400' : ''} />
                  {saved ? 'Saved' : 'Bookmark'}
                </button>
                <button
                  type="button"
                  onClick={() => openAI({ fileId: file.id })}
                  className="btn-soft h-10 text-[12.5px]"
                >
                  <Sparkles size={14} className="text-accent-2" /> Ask AI
                </button>
              </div>
            </div>

            <div>
              <h3 className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-muted">Details</h3>
              <dl className="mt-2.5 space-y-2 text-[12.5px]">
                <DetailRow label="Uploaded" value={`${formatDate(file.uploadedAt)} · ${timeAgo(file.uploadedAt)}`} />
                <DetailRow label="Uploader" value={file.uploadedBy} />
                <DetailRow label="Downloads" value={file.downloads.toLocaleString()} />
                <DetailRow label="Status" value={file.status === 'published' ? 'Published' : 'Pending review'} />
              </dl>
            </div>

            {file.tags.length > 0 && (
              <div>
                <h3 className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-muted">Tags</h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {file.tags.map((tag) => (
                    <span key={tag} className="chip bg-surface-2 text-[11px] font-medium text-ink-2">
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {related.length > 0 && (
              <div>
                <h3 className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-muted">
                  More in {subject.code}
                </h3>
                <div className="mt-2 space-y-1">
                  {related.map((item) => {
                    const itemMeta = KIND_META[item.kind];
                    const Icon = itemMeta.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => openPreview(item.id)}
                        className="flex w-full items-center gap-2.5 rounded-xl p-2 text-left transition hover:bg-surface-2"
                      >
                        <span
                          className="grid h-8 w-8 shrink-0 place-items-center rounded-lg"
                          style={{ backgroundColor: `${itemMeta.color}1c`, color: itemMeta.color }}
                        >
                          <Icon size={14} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[12px] font-medium text-ink">{item.title}</span>
                          <span className="block text-[10.5px] text-muted">
                            {itemMeta.label} · {formatKb(item.sizeKb)}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </Modal>
  );
}
