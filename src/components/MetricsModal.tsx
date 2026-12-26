import { ArrowDownToLine, Bookmark, CircleCheck, HardDrive, Info, Sparkles, X } from 'lucide-react';
import { useStudyHub } from '../lib/context';
import { Modal } from './ui';

interface MetricDoc {
  icon: typeof ArrowDownToLine;
  tint: string;
  title: string;
  body: string;
  ai: string;
}

const METRICS: MetricDoc[] = [
  {
    icon: ArrowDownToLine,
    tint: '#38bdf8',
    title: 'Downloads',
    body: "Counted every time a file is downloaded from StudyHub — including your own downloads. Starting numbers come from your class's shared history.",
    ai: "Can't change this number. The Study Helper can summarize or quiz you on a file, but only a real download adds to the count.",
  },
  {
    icon: CircleCheck,
    tint: '#6366f1',
    title: 'Key concepts covered (syllabus coverage)',
    body: 'Each subject lists its key concepts. A concept counts as covered when at least one published file is tagged with it. Pending uploads only count once a moderator approves them.',
    ai: 'Can help you study them — ask the Study Helper to quiz you on covered concepts. It never changes the count.',
  },
  {
    icon: Bookmark,
    tint: '#f59e0b',
    title: 'Bookmarks',
    body: "Files you saved for later. They're private to you, and removing a bookmark never deletes the file.",
    ai: 'Can summarize your bookmarks or quiz you on them, but it never adds or removes bookmarks.',
  },
  {
    icon: HardDrive,
    tint: '#14b8a6',
    title: 'Storage',
    body: 'The combined size of every file in the library, published or pending.',
    ai: 'Not involved — this is just the sum of your file sizes.',
  },
];

export function MetricsModal() {
  const { metricsOpen, closeMetrics } = useStudyHub();

  return (
    <Modal open={metricsOpen} onClose={closeMetrics} className="max-w-xl">
      <div className="flex max-h-[90vh] flex-col overflow-hidden rounded-t-3xl border border-line bg-surface shadow-2xl sm:max-h-[86vh] sm:rounded-3xl">
        <div className="flex shrink-0 items-start gap-3 border-b border-line px-5 py-4 sm:px-6">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent/10 text-accent">
            <Info size={19} />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-[18px] font-bold tracking-tight text-ink">How these numbers work</h2>
            <p className="mt-0.5 text-[12.5px] text-muted">StudyHub only shows what it can count from your library.</p>
          </div>
          <button
            type="button"
            onClick={closeMetrics}
            className="icon-btn -mr-1 -mt-1 shrink-0"
            aria-label="Close explanation"
          >
            <X size={18} />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-5 sm:px-6">
          {METRICS.map((metric) => {
            const Icon = metric.icon;
            return (
              <div key={metric.title} className="rounded-2xl border border-line bg-surface-2/50 p-4">
                <div className="flex items-start gap-3">
                  <span
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-xl"
                    style={{ backgroundColor: `${metric.tint}1c`, color: metric.tint }}
                  >
                    <Icon size={17} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-[13.5px] font-semibold text-ink">{metric.title}</h3>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{metric.body}</p>
                    <p className="mt-2 flex gap-1.5 rounded-xl bg-surface px-2.5 py-2 text-[11.5px] leading-relaxed text-muted ring-1 ring-inset ring-line">
                      <Sparkles size={12} className="mt-0.5 shrink-0 text-accent-2" />
                      <span>
                        <strong className="font-semibold text-ink-2">Can the AI help?</strong> {metric.ai}
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            );
          })}

          <div className="flex items-start gap-2.5 rounded-2xl border border-dashed border-line-strong bg-surface-2/40 p-4">
            <Info size={15} className="mt-0.5 shrink-0 text-muted" />
            <p className="text-[12px] leading-relaxed text-muted">
              <strong className="font-semibold text-ink-2">Literacy rate — not tracked.</strong> StudyHub measures
              study-material coverage, not reading ability, so there&apos;s no literacy number here.
            </p>
          </div>
        </div>

        <div className="flex shrink-0 justify-end border-t border-line bg-surface-2/50 px-5 py-3.5 sm:px-6">
          <button type="button" onClick={closeMetrics} className="btn-primary">
            Got it
          </button>
        </div>
      </div>
    </Modal>
  );
}
