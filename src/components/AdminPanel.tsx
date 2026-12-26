import {
  ArrowDownToLine,
  Bookmark,
  Check,
  CircleCheck,
  Clock3,
  Files,
  HardDrive,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useStudyHub } from '../lib/context';
import type { ActivityKind } from '../types';
import { KIND_META, cn, formatKb, timeAgo } from '../lib/utils';
import { Avatar, KindGlyph, StatusBadge } from './ui';

const ACTIVITY_META: Record<ActivityKind, { icon: LucideIcon; className: string }> = {
  upload: { icon: Upload, className: 'bg-accent/10 text-accent' },
  approve: { icon: CircleCheck, className: 'bg-emerald-500/12 text-emerald-500' },
  delete: { icon: Trash2, className: 'bg-rose-500/12 text-rose-500' },
  download: { icon: ArrowDownToLine, className: 'bg-accent-2/12 text-accent-2' },
  bookmark: { icon: Bookmark, className: 'bg-amber-500/12 text-amber-500' },
  system: { icon: ShieldCheck, className: 'bg-amber-500/12 text-amber-500' },
};

function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  tint,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  sub: string;
  tint: string;
}) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">{label}</p>
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg" style={{ backgroundColor: `${tint}1c`, color: tint }}>
          <Icon size={15} />
        </span>
      </div>
      <p className="mt-2 font-display text-[24px] font-extrabold leading-none tracking-tight text-ink">{value}</p>
      <p className="mt-1.5 text-[11.5px] text-muted">{sub}</p>
    </div>
  );
}

export function AdminPanel() {
  const { files, subjects, members, activity, toggleAdmin, setFileStatus, deleteFile, navigate } = useStudyHub();

  const pending = files.filter((file) => file.status === 'pending');
  const publishedCount = files.length - pending.length;
  const totalDownloads = files.reduce((sum, file) => sum + file.downloads, 0);
  const storageKb = files.reduce((sum, file) => sum + file.sizeKb, 0);
  const sortedFiles = [...files].sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-amber-500/12 text-amber-500">
            <ShieldCheck size={21} />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-[24px] font-extrabold tracking-tight text-ink sm:text-[28px]">Admin console</h1>
              <span className="chip bg-amber-500/12 text-amber-600 dark:text-amber-400">Admin mode</span>
            </div>
            <p className="mt-1 max-w-xl text-[13px] leading-relaxed text-muted">
              Review submissions, manage the library, and keep an eye on how your semester is using StudyHub. Changes
              apply instantly.
            </p>
          </div>
        </div>
        <button type="button" onClick={toggleAdmin} className="btn-soft">
          <X size={15} /> Exit admin mode
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          icon={Files}
          label="Total files"
          value={String(files.length)}
          sub={`${publishedCount} published · ${pending.length} pending`}
          tint="#6366f1"
        />
        <StatCard
          icon={Clock3}
          label="Pending review"
          value={String(pending.length)}
          sub={pending.length === 0 ? 'Queue is clear' : 'Waiting for a moderator'}
          tint="#f59e0b"
        />
        <StatCard
          icon={ArrowDownToLine}
          label="Downloads"
          value={totalDownloads.toLocaleString()}
          sub="All-time across the library"
          tint="#38bdf8"
        />
        <StatCard icon={HardDrive} label="Storage used" value={formatKb(storageKb)} sub="Across all uploads" tint="#14b8a6" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          {/* Review queue */}
          <section className="rounded-3xl border border-line bg-surface p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-[16px] font-bold tracking-tight text-ink">Review queue</h2>
                <p className="mt-0.5 text-[12px] text-muted">Approve submissions to publish them to the library, or reject them.</p>
              </div>
              <span className="chip bg-amber-500/12 text-amber-600 dark:text-amber-400">
                <Clock3 size={11} /> {pending.length} waiting
              </span>
            </div>

            {pending.length === 0 ? (
              <div className="mt-4 flex items-center gap-3 rounded-2xl border border-dashed border-line-strong bg-surface-2/50 p-4">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-500/12 text-emerald-500">
                  <CircleCheck size={17} />
                </span>
                <div>
                  <p className="text-[13px] font-semibold text-ink">All caught up</p>
                  <p className="text-[12px] text-muted">Every submission has been reviewed. New uploads will appear here.</p>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-2.5">
                {pending.map((file) => {
                  const subject = subjects.find((item) => item.id === file.subjectId);
                  return (
                    <div
                      key={file.id}
                      className="flex flex-col gap-3 rounded-2xl border border-line bg-surface-2/50 p-3.5 sm:flex-row sm:items-center"
                    >
                      <KindGlyph kind={file.kind} />
                      <div className="min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => navigate({ type: 'subject', subjectId: file.subjectId })}
                          className="block max-w-full truncate text-left text-[13.5px] font-semibold text-ink transition hover:text-accent"
                        >
                          {file.title}
                        </button>
                        <p className="mt-0.5 text-[11.5px] text-muted">
                          {subject?.code} · {file.uploadedBy} · {timeAgo(file.uploadedAt)} · {formatKb(file.sizeKb)}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setFileStatus(file.id, 'published')}
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-500/15 px-3 text-[12.5px] font-semibold text-emerald-600 transition hover:bg-emerald-500/25 dark:text-emerald-400"
                        >
                          <Check size={14} /> Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteFile(file.id)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-rose-500/30 px-3 text-[12.5px] font-semibold text-rose-500 transition hover:bg-rose-500/10"
                        >
                          <Trash2 size={14} /> Reject
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Manage files */}
          <section className="rounded-3xl border border-line bg-surface">
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 pb-3 pt-5">
              <div>
                <h2 className="font-display text-[16px] font-bold tracking-tight text-ink">Manage files</h2>
                <p className="mt-0.5 text-[12px] text-muted">Every file in the library, newest first.</p>
              </div>
              <span className="chip bg-surface-2 text-muted">{files.length} files</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left">
                <thead>
                  <tr className="border-y border-line bg-surface-2/50 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted">
                    <th className="px-5 py-2.5">File</th>
                    <th className="px-3 py-2.5">Subject</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5 text-right">Downloads</th>
                    <th className="px-3 py-2.5">Uploaded</th>
                    <th className="px-5 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedFiles.map((file) => {
                    const subject = subjects.find((item) => item.id === file.subjectId);
                    const meta = KIND_META[file.kind];
                    return (
                      <tr key={file.id} className="border-b border-line last:border-b-0 hover:bg-surface-2/40">
                        <td className="max-w-[280px] px-5 py-3">
                          <div className="flex items-center gap-2.5">
                            <KindGlyph kind={file.kind} size="sm" />
                            <div className="min-w-0">
                              <p className="truncate text-[12.5px] font-semibold text-ink">{file.title}</p>
                              <p className="text-[11px] text-muted">
                                {meta.label} · {file.uploadedBy}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-[12px]">
                          <span className="font-semibold" style={{ color: subject?.color }}>
                            {subject?.code ?? '—'}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3">
                          <StatusBadge status={file.status} />
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-right text-[12px] tabular-nums text-ink-2">
                          {file.downloads.toLocaleString()}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-[12px] text-muted">{timeAgo(file.uploadedAt)}</td>
                        <td className="whitespace-nowrap px-5 py-3">
                          <div className="flex items-center justify-end gap-1">
                            {file.status === 'pending' && (
                              <button
                                type="button"
                                onClick={() => setFileStatus(file.id, 'published')}
                                className="grid h-8 w-8 place-items-center rounded-lg text-emerald-600 transition hover:bg-emerald-500/12 dark:text-emerald-400"
                                aria-label={`Approve ${file.title}`}
                                title="Approve"
                              >
                                <Check size={15} />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => deleteFile(file.id)}
                              className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-rose-500/12 hover:text-rose-500"
                              aria-label={`Delete ${file.title}`}
                              title="Delete file"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Side column */}
        <aside className="space-y-6">
          <section className="rounded-3xl border border-line bg-surface p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-[16px] font-bold tracking-tight text-ink">Members</h2>
              <span className="chip bg-surface-2 text-muted">
                <Users size={11} /> {members.length}
              </span>
            </div>
            <div className="mt-3 space-y-1">
              {members.map((member) => {
                const uploads = files.filter((file) => file.uploadedBy === member.name).length;
                return (
                  <div key={member.id} className="flex items-center gap-2.5 rounded-xl px-1.5 py-2 transition hover:bg-surface-2">
                    <Avatar name={member.name} size="md" color={member.color} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-semibold text-ink">{member.name}</p>
                      <p className="truncate text-[11px] text-muted">
                        {member.role} · {uploads} {uploads === 1 ? 'upload' : 'uploads'} · {member.lastActive}
                      </p>
                    </div>
                    <span
                      className={cn(
                        'chip shrink-0 text-[10px]',
                        member.role === 'Faculty'
                          ? 'bg-accent/10 text-accent'
                          : member.role === 'Moderator'
                            ? 'bg-amber-500/12 text-amber-600 dark:text-amber-400'
                            : 'bg-surface-2 text-muted',
                      )}
                    >
                      {member.role}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-3xl border border-line bg-surface p-5">
            <h2 className="font-display text-[16px] font-bold tracking-tight text-ink">Activity log</h2>
            <p className="mt-0.5 text-[12px] text-muted">Live feed of uploads, approvals and downloads.</p>
            <div className="mt-4 space-y-3">
              {activity.slice(0, 12).map((entry) => {
                const meta = ACTIVITY_META[entry.kind];
                const Icon = meta.icon;
                return (
                  <div key={entry.id} className="flex gap-2.5">
                    <span className={cn('grid h-7 w-7 shrink-0 place-items-center rounded-lg', meta.className)}>
                      <Icon size={13} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[12px] leading-relaxed text-ink-2">{entry.text}</p>
                      <p className="mt-0.5 text-[10.5px] text-muted">{timeAgo(entry.at)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
