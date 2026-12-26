import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import type { Coverage } from '../lib/metrics';
import type { Subject } from '../types';
import { ProgressBar, SubjectGlyph } from './ui';

export function SubjectCard({
  subject,
  fileCount,
  coverage,
  onOpen,
  index = 0,
}: {
  subject: Subject;
  fileCount: number;
  coverage: Coverage;
  onOpen: () => void;
  index?: number;
}) {
  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: 0.06 + index * 0.05 }}
      onClick={onOpen}
      className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-surface p-5 text-left transition duration-200 hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-[0_20px_44px_-28px_rgba(79,70,229,0.55)]"
    >
      <div
        className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full opacity-[0.14] blur-2xl transition-opacity duration-300 group-hover:opacity-25"
        style={{ backgroundColor: subject.color }}
      />
      <div className="relative flex items-start justify-between">
        <SubjectGlyph subject={subject} size="md" />
        <span className="grid h-8 w-8 place-items-center rounded-full border border-line text-muted transition group-hover:border-accent/50 group-hover:bg-accent group-hover:text-white">
          <ArrowUpRight size={15} />
        </span>
      </div>
      <div className="relative mt-4">
        <span className="chip" style={{ backgroundColor: `${subject.color}1c`, color: subject.color }}>
          {subject.code}
        </span>
        <h3 className="mt-2 text-[15px] font-semibold leading-snug text-ink">{subject.name}</h3>
      </div>
      <div className="relative mt-auto w-full pt-5">
        <div className="flex items-center justify-between text-[11.5px]">
          <span className="text-muted">
            {fileCount} {fileCount === 1 ? 'file' : 'files'}
          </span>
          <span className="font-semibold tabular-nums text-ink">
            {coverage.covered.length}/{coverage.total} concepts
          </span>
        </div>
        <ProgressBar value={coverage.percent} color={subject.color} className="mt-2" />
      </div>
    </motion.button>
  );
}
