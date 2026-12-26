import { Search } from 'lucide-react';
import { useStudyHub } from '../lib/context';
import { conceptCoverage } from '../lib/metrics';
import { sortFiles } from '../lib/utils';
import { FileGrid } from './FileGrid';
import { SubjectCard } from './SubjectCard';
import { EmptyState } from './ui';

export function SemesterView({ semesterId }: { semesterId: string }) {
  const { semesters, subjects, files, navigate } = useStudyHub();
  const semester = semesters.find((item) => item.id === semesterId);

  if (!semester) {
    return (
      <EmptyState
        icon={Search}
        title="Semester not found"
        text="This semester is no longer part of your workspace."
        action={
          <button type="button" className="btn-primary" onClick={() => navigate({ type: 'home' })}>
            Back to Home
          </button>
        }
      />
    );
  }

  const semesterSubjects = subjects.filter((subject) => subject.semesterId === semester.id);
  const subjectIds = new Set(semesterSubjects.map((subject) => subject.id));
  const semesterFiles = sortFiles(
    files.filter((file) => subjectIds.has(file.subjectId)),
    'newest',
  );
  const totalDownloads = semesterFiles.reduce((sum, file) => sum + file.downloads, 0);

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl border border-line">
        <img src="/images/campus.jpg" alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-[linear-gradient(100deg,rgba(8,14,28,0.95)_0%,rgba(11,20,38,0.88)_46%,rgba(15,28,54,0.55)_100%)]" />
        <div className="relative p-6 text-white sm:p-8">
          <span className="chip border border-white/15 bg-white/10 text-cyan-100 backdrop-blur">
            {semester.active ? '● Current semester' : semester.range}
          </span>
          <h1 className="mt-3 font-display text-[26px] font-extrabold tracking-tight sm:text-[32px]">
            {semester.term} <span className="font-bold text-slate-400">· {semester.name}</span>
          </h1>
          <p className="mt-2 max-w-lg text-[13px] leading-relaxed text-slate-300">
            {semesterSubjects.length} subjects · {semesterFiles.length} files · {totalDownloads.toLocaleString()} downloads.{' '}
            {semester.active
              ? 'You are here — keep the momentum going.'
              : 'A finished semester, archived for revision.'}
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            {semesterSubjects.map((subject) => (
              <button
                key={subject.id}
                type="button"
                onClick={() => navigate({ type: 'subject', subjectId: subject.id })}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[12px] font-medium text-white backdrop-blur transition hover:bg-white/20"
              >
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: subject.color }} />
                {subject.code}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section>
        <h2 className="font-display text-[19px] font-bold tracking-tight text-ink">Subjects</h2>
        <p className="mt-0.5 text-[12.5px] text-muted">Jump into a subject to see its materials and key concepts.</p>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {semesterSubjects.map((subject, index) => {
            const subjectFiles = files.filter((file) => file.subjectId === subject.id);
            return (
              <SubjectCard
                key={subject.id}
                subject={subject}
                fileCount={subjectFiles.length}
                coverage={conceptCoverage(subject, files)}
                onOpen={() => navigate({ type: 'subject', subjectId: subject.id })}
                index={index}
              />
            );
          })}
        </div>
      </section>

      <section>
        <div className="mb-4">
          <h2 className="font-display text-[19px] font-bold tracking-tight text-ink">All materials</h2>
          <p className="mt-0.5 text-[12.5px] text-muted">{semesterFiles.length} files from this semester, newest first.</p>
        </div>
        <FileGrid
          files={semesterFiles}
          emptyTitle="No files in this semester yet"
          emptyText="Open a subject and upload the first set of notes."
        />
      </section>
    </div>
  );
}
