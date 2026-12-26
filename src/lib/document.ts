import type { Concept, DocPage, StudyFile, Subject } from '../types';
import { KIND_META, formatDate, formatKb } from './utils';

export function fileConcepts(file: StudyFile, subject: Subject): Concept[] {
  const picked = file.conceptIdx
    .map((index) => subject.concepts[index])
    .filter((concept): concept is Concept => Boolean(concept));
  return picked.length > 0 ? picked : subject.concepts.slice(0, 3);
}

export function buildDocument(file: StudyFile, subject: Subject): DocPage[] {
  const concepts = fileConcepts(file, subject);
  if (concepts.length === 0) {
    // Subject has no key concepts yet. Use a safe placeholder so the export still works.
    concepts.push({ term: 'the main idea', def: 'Add key concepts to this subject to get a full document.' });
  }
  const first = concepts[0];
  const second = concepts[1] ?? concepts[0];
  const third = concepts[2] ?? concepts[0];
  const fourth = concepts[3] ?? concepts[1] ?? concepts[0];

  const overview: DocPage = {
    kicker: `${subject.code} · ${file.week ? `Week ${file.week}` : 'Study material'} · ${KIND_META[file.kind].label}`,
    heading: 'Overview',
    intro: file.description,
    bullets: concepts.map((concept) => `Define ${concept.term} and explain why it matters in ${subject.name}.`),
    callout: `Exam focus: be ready to define ${first.term} and explain how it connects to ${second.term}.`,
  };

  const core: DocPage = {
    kicker: 'Section 1',
    heading: 'Core concepts',
    intro: 'These are the ideas this material is built around. Read each definition, then close the page and try to restate it in your own words.',
    terms: concepts.map((concept) => ({ term: concept.term, def: concept.def })),
    callout: `Quick check: can you explain ${first.term} to someone who has never taken ${subject.code}?`,
  };

  const practice: DocPage = {
    kicker: 'Section 2',
    heading: 'Practice & review',
    intro: 'Use these prompts as active-recall exercises. Write your answers before checking your notes.',
    bullets: [
      `Explain ${first.term} in two sentences without looking at your notes.`,
      `Compare ${second.term} and ${third.term} — where do they overlap, and where do they differ?`,
      `Work through one past-paper question that uses ${fourth.term}.`,
      `Teach ${first.term} to a classmate and note the point where you get stuck.`,
    ],
    code: file.snippet,
    callout: 'Study tip: revisit this page after 24 hours, then again after 3 days. Spaced retrieval beats rereading.',
  };

  return [overview, core, practice];
}

export function documentToMarkdown(file: StudyFile, subject: Subject, pages: DocPage[]): string {
  const lines: string[] = [];
  lines.push(`# ${file.title}`, '');
  lines.push(`- **Subject:** ${subject.code} · ${subject.name}`);
  lines.push(`- **Type:** ${KIND_META[file.kind].label} · ${file.pages} ${file.pages === 1 ? 'page' : 'pages'} · ${formatKb(file.sizeKb)}`);
  lines.push(`- **Uploaded by:** ${file.uploadedBy} on ${formatDate(file.uploadedAt)}`);
  if (file.tags.length > 0) lines.push(`- **Tags:** ${file.tags.join(', ')}`);
  lines.push('', '---', '');

  pages.forEach((page) => {
    if (page.kicker) lines.push(`_${page.kicker}_`, '');
    lines.push(`## ${page.heading}`, '');
    if (page.intro) lines.push(page.intro, '');
    if (page.terms) {
      page.terms.forEach((term) => lines.push(`**${term.term}** — ${term.def}`, ''));
    }
    if (page.bullets) {
      page.bullets.forEach((bullet) => lines.push(`- ${bullet}`));
      lines.push('');
    }
    if (page.code) {
      lines.push('```', page.code, '```', '');
    }
    if (page.callout) lines.push(`> ${page.callout}`, '');
    lines.push('---', '');
  });

  lines.push(`_Exported from StudyHub · ${new Date().toLocaleDateString('en-GB')}_`);
  return lines.join('\n');
}
