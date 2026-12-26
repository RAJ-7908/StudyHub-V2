import { ChevronDown, FileUp, Info, UploadCloud, X } from 'lucide-react';
import { useRef, useState, type DragEvent, type FormEvent } from 'react';
import { useStudyHub } from '../lib/context';
import type { FileKind } from '../types';
import { FILE_KINDS, KIND_META, cleanFileName, cn, formatKb, inferKind } from '../lib/utils';
import { Modal } from './ui';

const FIELD_CLASS =
  'h-10 w-full rounded-xl border border-line bg-surface-2/60 px-3 text-[13px] text-ink outline-none transition placeholder:text-muted focus:border-accent/60 focus:bg-surface';
const LABEL_CLASS = 'mb-1.5 block text-[12px] font-medium text-ink-2';

export function UploadModal() {
  const { uploadOpen, closeUpload } = useStudyHub();

  return (
    <Modal open={uploadOpen} onClose={closeUpload} className="max-w-2xl">
      {/* Mounted fresh every time the dialog opens, so the form always starts clean. */}
      <UploadForm />
    </Modal>
  );
}

function UploadForm() {
  const { uploadSubjectId, subjects, semesters, addFile, closeUpload, openPreview } = useStudyHub();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeSemesterId = semesters.find((semester) => semester.active)?.id;
  const fallbackSubject =
    subjects.find((subject) => subject.semesterId === activeSemesterId)?.id ?? subjects[0]?.id ?? '';

  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState(uploadSubjectId ?? fallbackSubject);
  const [kind, setKind] = useState<FileKind>('notes');
  const [tags, setTags] = useState('');
  const [description, setDescription] = useState('');
  const [conceptIdx, setConceptIdx] = useState<number[]>([]);
  const [showDetails, setShowDetails] = useState(false);
  const [fileInfo, setFileInfo] = useState<{ file: File; name: string; sizeKb: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedSubject = subjects.find((item) => item.id === subjectId);

  // Only show semesters that really hold a subject. Empty groups look like
  // rows you can pick, but the browser will not let you select them.
  const knownSemesterIds = new Set(semesters.map((semester) => semester.id));
  const subjectGroups = semesters
    .map((semester) => ({
      key: semester.id,
      label: `${semester.term} · ${semester.name}`,
      items: subjects.filter((subject) => subject.semesterId === semester.id),
    }))
    .filter((group) => group.items.length > 0);
  const looseSubjects = subjects.filter((subject) => !knownSemesterIds.has(subject.semesterId));
  if (looseSubjects.length > 0) {
    subjectGroups.push({ key: 'other', label: 'Other subjects', items: looseSubjects });
  }

  const handleFile = (file: File) => {
    const sizeKb = Math.max(1, Math.round(file.size / 1024));
    setFileInfo({ file, name: file.name, sizeKb });
    setKind(inferKind(file.name));
    setTitle((prev) => (prev.trim().length > 0 ? prev : cleanFileName(file.name)));
    setError(null);
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    const dropped = event.dataTransfer.files?.[0];
    if (dropped) handleFile(dropped);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('Give your upload a title so classmates can find it.');
      return;
    }
    const subject = subjects.find((item) => item.id === subjectId);
    if (!subject) {
      setError('Choose a subject for this file.');
      return;
    }

    const sizeKb = fileInfo?.sizeKb ?? 48;
    const pages = fileInfo ? Math.max(1, Math.ceil(sizeKb / 140)) : 3;

    const created = addFile({
      file: fileInfo?.file,
      title: cleanTitle,
      kind,
      subjectId: subject.id,
      sizeKb,
      pages,
      tags: tags
        .split(',')
        .map((tag) => tag.trim().replace(/^#/, ''))
        .filter(Boolean)
        .slice(0, 6),
      description:
        description.trim().length > 0
          ? description.trim()
          : `Uploaded ${KIND_META[kind].label.toLowerCase()} for ${subject.code} — ${subject.name}.`,
      conceptIdx,
    });

    closeUpload();
    openPreview(created.id);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex max-h-[92vh] flex-col overflow-hidden rounded-t-3xl border border-line bg-surface shadow-2xl sm:max-h-[88vh] sm:rounded-3xl"
    >
      <div className="flex shrink-0 items-start gap-3 border-b border-line px-5 py-4 sm:px-6">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[linear-gradient(135deg,#6366f1,#38bdf8)] text-white shadow-lg shadow-indigo-500/30">
          <UploadCloud size={19} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-[18px] font-bold tracking-tight text-ink">Upload study material</h2>
          <p className="mt-0.5 text-[12.5px] text-muted">Share notes, slides, papers or recordings with your semester.</p>
        </div>
        <button type="button" onClick={closeUpload} className="icon-btn -mr-1 -mt-1 shrink-0" aria-label="Close upload dialog">
          <X size={18} />
        </button>
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cn(
            'rounded-2xl border-2 border-dashed p-5 text-center transition',
            dragging ? 'border-accent bg-accent/10' : 'border-line-strong bg-surface-2/50 hover:border-accent/50',
          )}
        >
          {fileInfo ? (
            <div className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3 text-left">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent/10 text-accent">
                <FileUp size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-ink">{fileInfo.name}</p>
                <p className="text-[11.5px] text-muted">{formatKb(fileInfo.sizeKb)} · ready to upload</p>
              </div>
              <button
                type="button"
                onClick={() => setFileInfo(null)}
                className="icon-btn shrink-0"
                aria-label="Remove selected file"
              >
                <X size={16} />
              </button>
            </div>
          ) : (
            <>
              <span className="mx-auto grid h-11 w-11 place-items-center rounded-2xl bg-accent/10 text-accent">
                <UploadCloud size={21} />
              </span>
              <p className="mt-3 text-[13.5px] font-semibold text-ink">Drag &amp; drop a file here</p>
              <p className="mt-1 text-[12px] text-muted">PDF, slides, docs, notes, code, or video</p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="btn-soft mt-3 h-9 px-3 text-[12.5px]"
              >
                Browse files
              </button>
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={(event) => {
                  const picked = event.target.files?.[0];
                  if (picked) handleFile(picked);
                  event.target.value = '';
                }}
              />
            </>
          )}
        </div>

        <div>
          <label htmlFor="upload-title" className={LABEL_CLASS}>
            Title
          </label>
          <input
            id="upload-title"
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
              setError(null);
            }}
            placeholder="e.g. Graph Algorithms — Week 9 notes"
            className={FIELD_CLASS}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="upload-subject" className={LABEL_CLASS}>
              Subject
            </label>
            <select
              id="upload-subject"
              value={subjectId}
              onChange={(event) => {
                setSubjectId(event.target.value);
                setConceptIdx([]);
              }}
              className={FIELD_CLASS}
            >
              {subjectGroups.length === 0 && (
                <option value="">No subjects yet</option>
              )}
              {subjectGroups.map((group) => (
                <optgroup key={group.key} label={group.label}>
                  {group.items.map((subject) => (
                    <option key={subject.id} value={subject.id}>
                      {subject.code} · {subject.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="upload-kind" className={LABEL_CLASS}>
              Material type
            </label>
            <select
              id="upload-kind"
              value={kind}
              onChange={(event) => setKind(event.target.value as FileKind)}
              className={FIELD_CLASS}
            >
              {FILE_KINDS.map((item) => (
                <option key={item} value={item}>
                  {KIND_META[item].label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {selectedSubject && (
          <div role="group" aria-label="Key concepts covered">
            <span className={LABEL_CLASS}>
              Key concepts covered <span className="font-normal text-muted">(optional)</span>
            </span>
            <div className="flex flex-wrap gap-1.5">
              {selectedSubject.concepts.map((concept, index) => {
                const active = conceptIdx.includes(index);
                return (
                  <button
                    key={concept.term}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setConceptIdx((prev) =>
                        active ? prev.filter((item) => item !== index) : [...prev, index],
                      )
                    }
                    className={cn(
                      'rounded-full border px-2.5 py-1.5 text-[11.5px] font-medium transition',
                      active
                        ? 'border-accent/50 bg-accent/12 text-accent'
                        : 'border-line bg-surface-2/60 text-muted hover:border-line-strong hover:text-ink',
                    )}
                  >
                    {concept.term}
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
              Tag what this file covers — it counts toward syllabus coverage once published.
            </p>
          </div>
        )}

        <div className="space-y-4">
          <button
            type="button"
            onClick={() => setShowDetails((prev) => !prev)}
            aria-expanded={showDetails}
            className="flex w-full items-center gap-2 rounded-xl border border-line bg-surface-2/50 px-3 py-2.5 text-left text-[12.5px] font-medium text-ink-2 transition hover:border-accent/40"
          >
            <span className="flex-1">
              Add tags &amp; description <span className="font-normal text-muted">· optional</span>
            </span>
            <ChevronDown size={15} className={cn('shrink-0 text-muted transition-transform', showDetails && 'rotate-180')} />
          </button>
          {showDetails && (
            <div className="space-y-4">
              <div>
                <label htmlFor="upload-tags" className={LABEL_CLASS}>
                  Tags <span className="font-normal text-muted">(comma separated)</span>
                </label>
                <input
                  id="upload-tags"
                  value={tags}
                  onChange={(event) => setTags(event.target.value)}
                  placeholder="graphs, revision, week 9"
                  className={FIELD_CLASS}
                />
              </div>
              <div>
                <label htmlFor="upload-description" className={LABEL_CLASS}>
                  Description
                </label>
                <textarea
                  id="upload-description"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  rows={3}
                  placeholder="What does this cover? A sentence or two helps classmates find it."
                  className="w-full resize-none rounded-xl border border-line bg-surface-2/60 px-3 py-2.5 text-[13px] leading-relaxed text-ink outline-none transition placeholder:text-muted focus:border-accent/60 focus:bg-surface"
                />
              </div>
            </div>
          )}
        </div>

        {error && (
          <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[12px] font-medium text-rose-600 dark:text-rose-400">
            {error}
          </p>
        )}
      </div>

      <div className="flex shrink-0 flex-col-reverse gap-3 border-t border-line bg-surface-2/50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="flex items-center gap-1.5 text-[11.5px] text-muted">
          <Info size={13} className="shrink-0" /> Visible instantly · moderators can review in Admin mode
        </p>
        <div className="flex items-center gap-2">
          <button type="button" onClick={closeUpload} className="btn-soft flex-1 sm:flex-none">
            Cancel
          </button>
          <button type="submit" className="btn-primary flex-1 sm:flex-none">
            <UploadCloud size={16} /> Upload
          </button>
        </div>
      </div>
    </form>
  );
}
