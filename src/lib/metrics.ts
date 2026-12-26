import type { Concept, StudyFile, Subject } from '../types';

export interface Coverage {
  covered: Concept[];
  missing: Concept[];
  total: number;
  percent: number;
}

/**
 * Real, countable "syllabus coverage": a key concept counts as covered when at least
 * one PUBLISHED file in the subject is tagged with it (file.conceptIdx). Pending
 * uploads don't count until they are approved, and deleting a file can lower coverage.
 */
export function conceptCoverage(subject: Subject, files: StudyFile[]): Coverage {
  const published = files.filter((file) => file.subjectId === subject.id && file.status === 'published');
  const coveredIdx = new Set<number>();
  published.forEach((file) => {
    file.conceptIdx.forEach((index) => {
      if (subject.concepts[index]) coveredIdx.add(index);
    });
  });
  const covered = subject.concepts.filter((_, index) => coveredIdx.has(index));
  const missing = subject.concepts.filter((_, index) => !coveredIdx.has(index));
  const total = subject.concepts.length;
  return {
    covered,
    missing,
    total,
    percent: total === 0 ? 0 : Math.round((covered.length / total) * 100),
  };
}
