import { motion } from 'framer-motion';
import { ArrowDownToLine, Bookmark, Check, Clock3, Eye, Trash2, Undo2 } from 'lucide-react';
import { useStudyHub } from '../lib/context';
import type { StudyFile } from '../types';
import { KIND_META, cn, formatKb, timeAgo } from '../lib/utils';
import { Avatar, KindGlyph } from './ui';

export function FileCard({ file, index = 0 }: { file: StudyFile; index?: number }) {
  const {
    subjects,
    bookmarks,
    toggleBookmark,
    openPreview,
    downloadFile,
    adminMode,
    deleteFile,
    setFileStatus,
  } = useStudyHub();

  const subject = subjects.find((item) => item.id === file.subjectId);
  const meta = KIND_META[file.kind];
  const saved = bookmarks.includes(file.id);

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.28, delay: Math.min(index * 0.035, 0.35), ease: [0.22, 1, 0.36, 1] }}
      className="group relative flex flex-col rounded-2xl border border-line bg-surface p-4 transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-accent/45 hover:shadow-[0_18px_40px_-24px_rgba(79,70,229,0.55)]"
    >
      <div className="flex items-start gap-3">
        <KindGlyph kind={file.kind} />
        <div className="min-w-0 flex-1">
          <button type="button" onClick={() => openPreview(file.id)} className="block w-full text-left">
            <h3 className="line-clamp-2 text-[14.5px] font-semibold leading-snug text-ink transition-colors group-hover:text-accent">
              {file.title}
            </h3>
          </button>
          <div className="mt-1 flex flex-wrap items-center gap-x-1.5 text-[11.5px] text-muted">
            {subject && (
              <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color: subject.color }}>
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: subject.color }} />
                {subject.code}
              </span>
            )}
            <span className="text-muted/50">·</span>
            <span>{meta.label}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => toggleBookmark(file.id)}
          aria-label={saved ? `Remove bookmark from ${file.title}` : `Bookmark ${file.title}`}
          aria-pressed={saved}
          title={saved ? 'Remove bookmark' : 'Bookmark'}
          className={cn('icon-btn -mr-1 -mt-1 h-8 w-8 shrink-0', saved && 'text-amber-400 hover:text-amber-400')}
        >
          <Bookmark size={16} className={cn('transition-transform', saved && 'scale-110 fill-amber-400')} />
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-1.5 text-[11.5px] text-muted">
        <span>
          {file.pages} {file.pages === 1 ? 'page' : 'pages'}
        </span>
        <span className="text-muted/50">·</span>
        <span>{formatKb(file.sizeKb)}</span>
        <span className="text-muted/50">·</span>
        <span>{timeAgo(file.uploadedAt)}</span>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3">
        <div className="flex min-w-0 items-center gap-2">
          <Avatar name={file.uploadedBy} size="sm" />
          <span className="truncate text-[12px] font-medium text-ink-2">{file.uploadedBy}</span>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <span
            className="mr-1 inline-flex items-center gap-1 text-[11.5px] tabular-nums text-muted"
            title={`${file.downloads} downloads`}
          >
            <ArrowDownToLine size={12} />
            {file.downloads}
          </span>
          <button
            type="button"
            onClick={() => openPreview(file.id)}
            className="icon-btn h-8 w-8 hover:text-accent"
            aria-label={`Preview ${file.title}`}
            title="Preview"
          >
            <Eye size={16} />
          </button>
          <button
            type="button"
            onClick={() => downloadFile(file.id)}
            className="icon-btn h-8 w-8 hover:text-accent-2"
            aria-label={`Download ${file.title}`}
            title="Download"
          >
            <ArrowDownToLine size={16} />
          </button>
        </div>
      </div>

      {file.status === 'pending' && (
        <div className="mt-3 flex items-center gap-1.5 rounded-lg bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-medium text-amber-600 dark:text-amber-400">
          <Clock3 size={12} /> Pending moderator review
        </div>
      )}

      {adminMode && (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-amber-500/25 bg-amber-500/[0.07] p-1.5">
          <span className="pl-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">Admin</span>
          <div className="ml-auto flex items-center gap-1">
            {file.status === 'pending' ? (
              <button
                type="button"
                onClick={() => setFileStatus(file.id, 'published')}
                className="inline-flex h-7 items-center gap-1 rounded-lg bg-emerald-500/15 px-2 text-[11.5px] font-semibold text-emerald-600 transition hover:bg-emerald-500/25 dark:text-emerald-400"
              >
                <Check size={13} /> Approve
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setFileStatus(file.id, 'pending')}
                className="inline-flex h-7 items-center gap-1 rounded-lg bg-surface-2 px-2 text-[11.5px] font-semibold text-ink-2 transition hover:bg-surface-3"
              >
                <Undo2 size={13} /> Unpublish
              </button>
            )}
            <button
              type="button"
              onClick={() => deleteFile(file.id)}
              className="grid h-7 w-7 place-items-center rounded-lg text-rose-500 transition hover:bg-rose-500/15"
              aria-label={`Delete ${file.title}`}
              title="Delete file"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      )}
    </motion.article>
  );
}
