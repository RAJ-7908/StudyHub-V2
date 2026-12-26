import { motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Clock3,
  Files,
  Flame,
  HardDrive,
  Info,
  Sparkles,
  TrendingUp,
  Upload,
} from 'lucide-react';
import { CURRENT_USER } from '../data/seed';
import { useStudyHub } from '../lib/context';
import { conceptCoverage } from '../lib/metrics';
import type { StudyFile, Subject } from '../types';
import { KIND_META, formatKb, greeting, pluralize, timeAgo } from '../lib/utils';
import { FileGrid } from './FileGrid';
import { SubjectCard } from './SubjectCard';
import { KindGlyph, ProgressBar, SubjectGlyph } from './ui';

function MiniStat({ icon: Icon, label, value }: { icon: typeof Files; label: string; value: string }) {
  return (
    <div>
      <span className="inline-flex items-center gap-1 text-[10.5px] font-medium uppercase tracking-wider text-muted">
        <Icon size={11} /> {label}
      </span>
      <p className="mt-1 truncate text-[14px] font-bold tabular-nums text-ink">{value}</p>
    </div>
  );
}

function PulseCard({
  totalDownloads,
  fileCount,
  bookmarkCount,
  storageKb,
  onExplain,
}: {
  totalDownloads: number;
  fileCount: number;
  bookmarkCount: number;
  storageKb: number;
  onExplain: () => void;
}) {
  return (
    <section className="flex flex-1 flex-col rounded-3xl border border-line bg-surface p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-muted">Library pulse</p>
          <p className="mt-1.5 font-display text-[24px] font-extrabold leading-none tracking-tight text-ink">
            {totalDownloads.toLocaleString()}
          </p>
          <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
            downloads — counted each time a file is downloaded
          </p>
        </div>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent/10 text-accent">
          <TrendingUp size={17} />
        </span>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-4">
        <MiniStat icon={Files} label="Files" value={String(fileCount)} />
        <MiniStat icon={Bookmark} label="Saved" value={String(bookmarkCount)} />
        <MiniStat icon={HardDrive} label="Storage" value={formatKb(storageKb)} />
      </div>
      <button
        type="button"
        onClick={onExplain}
        className="mt-4 inline-flex items-center gap-1.5 self-start text-[11.5px] font-medium text-accent transition hover:underline"
      >
        <Info size={13} /> How these numbers work
      </button>
    </section>
  );
}

function ContinueCard({ file, subject, onResume }: { file: StudyFile; subject: Subject; onResume: () => void }) {
  const meta = KIND_META[file.kind];
  return (
    <section className="flex flex-1 flex-col rounded-3xl border border-line bg-surface p-5">
      <div className="flex items-center justify-between">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-muted">Continue studying</p>
        <Clock3 size={14} className="text-muted" />
      </div>
      <div className="mt-3 flex items-start gap-3">
        <KindGlyph kind={file.kind} />
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-[13.5px] font-semibold leading-snug text-ink">{file.title}</p>
          <p className="mt-1 text-[11.5px] text-muted">
            <span className="font-semibold" style={{ color: subject.color }}>
              {subject.code}
            </span>{' '}
            · {meta.label}
          </p>
        </div>
      </div>
      <div className="mt-auto pt-4">
        <button type="button" onClick={onResume} className="btn-soft h-9 w-full text-[12.5px]">
          Resume reading <ArrowRight size={14} />
        </button>
      </div>
    </section>
  );
}

function FeaturedSubjectCard({
  subject,
  subjectFiles,
  onOpen,
  onPreview,
  onAsk,
  onExplain,
}: {
  subject: Subject;
  subjectFiles: StudyFile[];
  onOpen: () => void;
  onPreview: (id: string) => void;
  onAsk: () => void;
  onExplain: () => void;
}) {
  const latest = [...subjectFiles]
    .filter((file) => file.status === 'published')
    .sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime())
    .slice(0, 2);
  const coverage = conceptCoverage(subject, subjectFiles);

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: 0.05 }}
      className="relative flex flex-col overflow-hidden rounded-3xl border border-line bg-surface p-5 md:col-span-2"
    >
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-28 opacity-[0.18]"
        style={{ background: `radial-gradient(60% 100% at 18% 0%, ${subject.color}, transparent 70%)` }}
      />
      <div className="relative flex items-start gap-3.5">
        <SubjectGlyph subject={subject} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="chip" style={{ backgroundColor: `${subject.color}1c`, color: subject.color }}>
              {subject.code}
            </span>
            {subject.examInDays > 0 && (
              <span className="chip bg-rose-500/10 text-rose-500 dark:text-rose-400">
                <Flame size={11} /> Exam in {subject.examInDays} days
              </span>
            )}
          </div>
          <h3 className="mt-2 font-display text-[19px] font-bold leading-tight tracking-tight text-ink">{subject.name}</h3>
          <p className="mt-1 text-[12.5px] text-muted">
            {subject.instructor} · {pluralize(subjectFiles.length, 'file')}
          </p>
        </div>
        <button type="button" onClick={onAsk} className="btn-soft hidden h-9 shrink-0 px-3 text-[12.5px] sm:inline-flex">
          <Sparkles size={14} className="text-accent-2" /> Ask AI
        </button>
      </div>

      <div className="relative mt-5">
        <div className="flex items-center justify-between text-[12px]">
          <span className="flex items-center gap-1.5 font-medium text-ink-2">
            Key concepts covered
            <button
              type="button"
              onClick={onExplain}
              aria-label="How these numbers work"
              title="How these numbers work"
              className="grid h-4 w-4 place-items-center rounded-full text-muted transition hover:text-accent"
            >
              <Info size={12} />
            </button>
          </span>
          <span className="font-semibold tabular-nums text-ink">
            {coverage.covered.length} of {coverage.total}
          </span>
        </div>
        <ProgressBar value={coverage.percent} color={subject.color} className="mt-2" />
      </div>

      <div className="relative mt-5 grid gap-2 sm:grid-cols-2">
        {latest.map((file) => {
          const meta = KIND_META[file.kind];
          const Icon = meta.icon;
          return (
            <button
              key={file.id}
              type="button"
              onClick={() => onPreview(file.id)}
              className="group flex items-center gap-2.5 rounded-xl border border-line bg-surface-2/60 p-2.5 text-left transition hover:border-accent/40 hover:bg-surface-2"
            >
              <span
                className="grid h-8 w-8 shrink-0 place-items-center rounded-lg"
                style={{ backgroundColor: `${meta.color}1c`, color: meta.color }}
              >
                <Icon size={15} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12.5px] font-medium text-ink group-hover:text-accent">{file.title}</span>
                <span className="block text-[11px] text-muted">
                  {meta.label} · {timeAgo(file.uploadedAt)}
                </span>
              </span>
              <ArrowUpRight size={14} className="shrink-0 text-muted transition group-hover:text-accent" />
            </button>
          );
        })}
      </div>

      <div className="relative mt-5 flex flex-wrap items-center gap-2">
        <button type="button" onClick={onOpen} className="btn-soft h-9 px-3 text-[12.5px]">
          Open subject <ArrowRight size={14} />
        </button>
        <button type="button" onClick={onAsk} className="btn-soft h-9 px-3 text-[12.5px] sm:hidden">
          <Sparkles size={14} className="text-accent-2" /> Ask AI
        </button>
      </div>
    </motion.section>
  );
}

function AiPromoCard({ onOpen, onPrompt }: { onOpen: () => void; onPrompt: (prompt: string) => void }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: 0.22 }}
      className="ai-mesh relative flex flex-col overflow-hidden rounded-3xl p-5 text-white"
    >
      <div className="grid-lines pointer-events-none absolute inset-0 opacity-40" />
      <div className="relative flex items-center gap-2.5">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/10 text-cyan-300 ring-1 ring-white/15">
          <Sparkles size={17} />
        </span>
        <div>
          <p className="text-[13px] font-semibold leading-none">Study Helper</p>
          <p className="mt-1 text-[10px] font-medium uppercase tracking-[0.14em] text-cyan-200/80">AI · grounded in your files</p>
        </div>
      </div>
      <h3 className="relative mt-4 font-display text-[19px] font-bold leading-tight tracking-tight">
        Turn any file into flashcards, quizzes &amp; a revision plan.
      </h3>
      <p className="relative mt-2 text-[12.5px] leading-relaxed text-slate-300">
        Pick a file or subject, then just ask.
      </p>
      <div className="relative mt-4 space-y-2">
        <button
          type="button"
          onClick={() => onPrompt('What should I study today?')}
          className="flex w-full items-center gap-2 rounded-xl border border-white/10 bg-white/[0.07] px-3 py-2.5 text-left text-[12.5px] font-medium text-slate-100 backdrop-blur transition hover:border-cyan-300/40 hover:bg-white/[0.12]"
        >
          <Sparkles size={13} className="shrink-0 text-cyan-300" /> “What should I study today?”
        </button>
        <button
          type="button"
          onClick={() => onPrompt('Summarize my bookmarks')}
          className="flex w-full items-center gap-2 rounded-xl border border-white/10 bg-white/[0.07] px-3 py-2.5 text-left text-[12.5px] font-medium text-slate-100 backdrop-blur transition hover:border-cyan-300/40 hover:bg-white/[0.12]"
        >
          <Bookmark size={13} className="shrink-0 text-cyan-300" /> “Summarize my bookmarks”
        </button>
      </div>
      <button
        type="button"
        onClick={onOpen}
        className="relative mt-4 inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-white text-[13px] font-semibold text-slate-900 transition hover:bg-cyan-50 active:scale-95"
      >
        Open Study Helper <ArrowRight size={15} />
      </button>
    </motion.section>
  );
}

export function Home() {
  const {
    files,
    subjects,
    semesters,
    bookmarks,
    openUpload,
    openAI,
    navigate,
    openPreview,
    lastOpenedId,
    openMetrics,
  } = useStudyHub();

  const activeSemester = semesters.find((semester) => semester.active) ?? semesters[0];
  const activeSubjects = subjects.filter((subject) => subject.semesterId === activeSemester.id);
  const published = files.filter((file) => file.status === 'published');
  const recent = [...published]
    .sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime())
    .slice(0, 6);
  const pendingCount = files.filter((file) => file.status === 'pending').length;
  const totalDownloads = files.reduce((sum, file) => sum + file.downloads, 0);
  const storageKb = files.reduce((sum, file) => sum + file.sizeKb, 0);
  const semesterFiles = files.filter((file) => activeSubjects.some((subject) => subject.id === file.subjectId));

  const continueFile = files.find((file) => file.id === lastOpenedId) ?? published[0];
  const continueSubject = continueFile ? subjects.find((subject) => subject.id === continueFile.subjectId) : undefined;
  const featured = activeSubjects[0];
  const featuredFiles = featured ? files.filter((file) => file.subjectId === featured.id) : [];

  return (
    <div className="space-y-9">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {/* Hero */}
        <section className="hero-mesh relative overflow-hidden rounded-3xl p-6 text-white shadow-[0_30px_60px_-32px_rgba(15,23,42,0.7)] sm:p-8 md:col-span-2">
          <div className="grid-lines pointer-events-none absolute inset-0 opacity-60" />
          <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-cyan-400/25 blur-3xl" />
          <div className="relative flex h-full flex-col gap-6 md:flex-row md:items-center">
            <div className="min-w-0 flex-1">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-cyan-100 backdrop-blur">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                {activeSemester.term} · {activeSemester.name} in progress
              </span>
              <h1 className="mt-4 font-display text-[26px] font-extrabold leading-[1.12] tracking-tight sm:text-[32px]">
                {greeting()}, {CURRENT_USER}.
                <br />
                <span className="text-gradient">Your library is in flow.</span>
              </h1>
              <p className="mt-3 max-w-md text-[13.5px] leading-relaxed text-slate-300">
                {activeSubjects.length} subjects · {semesterFiles.length} files ·{' '}
                {pendingCount > 0 ? `${pendingCount} waiting for review` : 'all reviewed'}.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => openUpload()}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-[linear-gradient(135deg,#38bdf8,#6366f1)] px-4 text-sm font-semibold text-white shadow-lg shadow-cyan-500/25 transition hover:brightness-110 active:scale-95"
                >
                  <Upload size={16} /> Upload material
                </button>
                <button
                  type="button"
                  onClick={() => openAI({})}
                  className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20 active:scale-95"
                >
                  <Sparkles size={16} className="text-cyan-300" /> Ask Study Helper
                </button>
              </div>
            </div>
            <div className="relative hidden w-[230px] shrink-0 sm:block lg:w-[264px]">
              <div className="rotate-[1.5deg] overflow-hidden rounded-2xl border border-white/15 bg-white/5 p-1.5 shadow-2xl">
                <img
                  src="/images/library-hero.jpg"
                  alt="Students studying in a bright university library"
                  className="h-[164px] w-full rounded-xl object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Right column: pulse + continue */}
        <div className="flex flex-col gap-4 md:col-span-2 md:flex-row xl:col-span-1 xl:flex-col">
          <PulseCard
            totalDownloads={totalDownloads}
            fileCount={files.length}
            bookmarkCount={bookmarks.length}
            storageKb={storageKb}
            onExplain={openMetrics}
          />
          {continueFile && continueSubject && (
            <ContinueCard file={continueFile} subject={continueSubject} onResume={() => openPreview(continueFile.id)} />
          )}
        </div>

        {/* Featured subject */}
        {featured && (
          <FeaturedSubjectCard
            subject={featured}
            subjectFiles={featuredFiles}
            onOpen={() => navigate({ type: 'subject', subjectId: featured.id })}
            onPreview={openPreview}
            onAsk={() => openAI({ subjectId: featured.id }, 'Summarize this subject')}
            onExplain={openMetrics}
          />
        )}

        {/* Other active subjects */}
        {activeSubjects.slice(1).map((subject, index) => {
          const subjectFiles = files.filter((file) => file.subjectId === subject.id);
          return (
            <SubjectCard
              key={subject.id}
              subject={subject}
              fileCount={subjectFiles.length}
              coverage={conceptCoverage(subject, files)}
              onOpen={() => navigate({ type: 'subject', subjectId: subject.id })}
              index={index + 1}
            />
          );
        })}

        <AiPromoCard onOpen={() => openAI({})} onPrompt={(prompt) => openAI({}, prompt)} />
      </div>

      {/* Recently added */}
      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-[19px] font-bold tracking-tight text-ink">Recently added</h2>
            <p className="mt-0.5 text-[12.5px] text-muted">Fresh materials from your semester and beyond.</p>
          </div>
          <button type="button" onClick={() => navigate({ type: 'all' })} className="btn-soft h-9 px-3 text-[12.5px]">
            View all <ArrowRight size={14} />
          </button>
        </div>
        <FileGrid files={recent} />
      </section>
    </div>
  );
}
