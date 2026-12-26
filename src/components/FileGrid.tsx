import { FileQuestion, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import type { StudyFile } from '../types';
import { EmptyState } from './ui';
import { FileCard } from './FileCard';

export function FileGrid({
  files,
  columns = 'auto',
  emptyTitle = 'Nothing here yet',
  emptyText = 'Files you add will show up here.',
  emptyIcon = FileQuestion,
  emptyAction,
}: {
  files: StudyFile[];
  columns?: 'auto' | 'two';
  emptyTitle?: string;
  emptyText?: string;
  emptyIcon?: LucideIcon;
  emptyAction?: ReactNode;
}) {
  if (files.length === 0) {
    return <EmptyState icon={emptyIcon} title={emptyTitle} text={emptyText} action={emptyAction} />;
  }
  return (
    <div
      className={
        columns === 'two'
          ? 'grid grid-cols-1 gap-4 sm:grid-cols-2'
          : 'grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4'
      }
    >
      {files.map((file, index) => (
        <FileCard key={file.id} file={file} index={index} />
      ))}
    </div>
  );
}
