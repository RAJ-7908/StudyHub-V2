import type { AiContext, Concept, StudyFile, Subject } from '../types';
import { fileConcepts } from './document';
import { conceptCoverage } from './metrics';
import { KIND_META } from './utils';

export type AiIntent = 'summary' | 'flashcards' | 'quiz' | 'explain' | 'plan' | 'general';

export interface Flashcard {
  term: string;
  def: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface PlanItem {
  slot: string;
  task: string;
  minutes: number;
}

export interface AiReply {
  text: string;
  bullets?: string[];
  flashcards?: Flashcard[];
  quiz?: QuizQuestion[];
  plan?: PlanItem[];
  followUps: string[];
}

export function detectIntent(prompt: string): AiIntent {
  const p = prompt.toLowerCase();
  if (/\b(flash ?cards?|flashcards?|cards|memori[sz]e|drill)\b/.test(p)) return 'flashcards';
  if (/\b(quiz|test me|practice questions?|mcqs?|exam questions?|questions)\b/.test(p)) return 'quiz';
  if (/\b(plan|schedule|routine|roadmap|revision|revise|what should i study|study today|timetable)\b/.test(p)) return 'plan';
  if (/\b(explain|simpler|simple|eli5|plain english|teach me|intuition|in plain)\b/.test(p)) return 'explain';
  if (/\b(summar\w*|overview|tl;?dr|key points?|recap|digest|bookmarks?)\b/.test(p)) return 'summary';
  return 'general';
}

function buildQuiz(concepts: Concept[], pool: Concept[]): QuizQuestion[] {
  return concepts.slice(0, 3).map((concept, index) => {
    const others = pool.filter((item) => item.term !== concept.term);
    const base = Math.max(pool.findIndex((item) => item.term === concept.term), 0);
    const firstDistractor = others.length > 0 ? others[(base + index) % others.length] : concept;
    const secondDistractor = others.length > 1 ? others[(base + index + 1) % others.length] : concept;
    const options = [firstDistractor.def, secondDistractor.def];
    const answer = (concept.term.length + index) % 3;
    options.splice(answer, 0, concept.def);
    return {
      id: `${index}-${concept.term}`,
      question: `Which statement best describes ${concept.term}?`,
      options,
      answer,
      explanation: `**${concept.term}** — ${concept.def}`,
    };
  });
}

function findConcept(prompt: string, concepts: Concept[]): Concept | undefined {
  const p = prompt.toLowerCase();
  return concepts.find((concept) => {
    const term = concept.term.toLowerCase();
    if (p.includes(term)) return true;
    const words = term.split(/[^a-z0-9]+/).filter((word) => word.length > 3);
    return words.length > 0 && words.every((word) => p.includes(word));
  });
}

interface BuildArgs {
  prompt: string;
  context: AiContext;
  files: StudyFile[];
  subjects: Subject[];
  bookmarks: string[];
}

export function buildReply({ prompt, context, files, subjects, bookmarks }: BuildArgs): AiReply {
  const intent = detectIntent(prompt);
  const lower = prompt.toLowerCase();
  const published = files.filter((file) => file.status === 'published');
  const contextFile = context.fileId ? files.find((file) => file.id === context.fileId) : undefined;
  const contextSubject = contextFile
    ? subjects.find((subject) => subject.id === contextFile.subjectId)
    : context.subjectId
      ? subjects.find((subject) => subject.id === context.subjectId)
      : undefined;

  // Library-level questions (no file or subject pinned as context)
  if (!contextFile && !contextSubject) {
    if (intent === 'summary' && /bookmark/.test(lower)) {
      const saved = bookmarks
        .map((id) => files.find((file) => file.id === id))
        .filter((file): file is StudyFile => Boolean(file));
      if (saved.length === 0) {
        return {
          text: "You haven't bookmarked anything yet. Tap the bookmark icon on any file card and I'll keep a reading list ready for you.",
          followUps: ['What should I study today?'],
        };
      }
      return {
        text: `You have ${saved.length} bookmarked ${saved.length === 1 ? 'file' : 'files'}. Here's a quick digest so you can decide what to open first:`,
        bullets: saved.slice(0, 5).map((file) => {
          const subject = subjects.find((item) => item.id === file.subjectId);
          return `**${file.title}** (${subject?.code ?? '—'}) — ${file.description}`;
        }),
        followUps: ['What should I study today?', 'Quiz me on my bookmarks'],
      };
    }

    if (intent === 'plan') {
      const savedIds = new Set(bookmarks);
      const picks = [...published]
        .sort(
          (a, b) =>
            Number(savedIds.has(b.id)) - Number(savedIds.has(a.id)) ||
            new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime(),
        )
        .slice(0, 3);
      if (picks.length === 0) {
        return { text: "Upload a few files first and I'll build a study plan around them.", followUps: [] };
      }
      return {
        text: "Here's a focused plan for today, built from your bookmarks and newest uploads. Three short blocks beat one long cram.",
        plan: picks.map((file, index) => {
          const subject = subjects.find((item) => item.id === file.subjectId);
          const tasks = [
            `Deep read “${file.title}” and write a 5-line summary.`,
            `Make flashcards from “${file.title}” and self-test twice.`,
            `Do a quick quiz on “${file.title}”, then review what you missed.`,
          ];
          return {
            slot: `Block ${index + 1} · ${subject?.code ?? 'Study'}`,
            task: tasks[index] ?? tasks[0],
            minutes: [30, 25, 20][index] ?? 25,
          };
        }),
        followUps: ['Summarize my bookmarks', 'Quiz me on my bookmarks'],
      };
    }
  }

  // Resolve the target file / subject
  let file = contextFile;
  let subject = contextSubject;
  let autoPicked = false;

  if (!file && !subject) {
    const wantsBookmarks = /bookmark/.test(lower);
    const saved = bookmarks
      .map((id) => files.find((item) => item.id === id))
      .filter((item): item is StudyFile => Boolean(item));
    const newest = [...published].sort(
      (a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime(),
    )[0];
    const candidate = wantsBookmarks ? saved[0] ?? newest : newest;
    if (candidate) {
      file = candidate;
      subject = subjects.find((item) => item.id === candidate.subjectId);
      autoPicked = true;
    }
  }

  if (!subject) {
    return {
      text: "I couldn't find any study material yet. Upload a file and I'll summarize it, quiz you, and build a revision plan.",
      followUps: ['What should I study today?'],
    };
  }

  const subjectFiles = published
    .filter((item) => item.subjectId === subject.id)
    .sort((a, b) => b.downloads - a.downloads);
  const concepts = file ? fileConcepts(file, subject) : subject.concepts.slice(0, 4);
  const pool = subject.concepts;
  const targetName = file ? file.title : `${subject.code} · ${subject.name}`;
  const untaggedNote =
    file && file.conceptIdx.length === 0
      ? `“${file.title}” isn't tagged with key concepts yet, so I'm using the core concepts of ${subject.code}. `
      : '';
  const lead = (autoPicked && file ? `Using **${file.title}** as context. ` : '') + untaggedNote;

  if (intent === 'flashcards') {
    return {
      text: `${lead}I turned the ${concepts.length} core concepts of **${targetName}** into flashcards. Tap a card to flip it, and mark the ones you already know.`,
      flashcards: concepts.map((concept) => ({ term: concept.term, def: concept.def })),
      followUps: ['Quiz me on these', 'Build a 3-day revision plan', file ? 'Summarize this file' : 'Summarize this subject'],
    };
  }

  if (intent === 'quiz') {
    const quiz = buildQuiz(concepts, pool);
    return {
      text: `${lead}Here's a ${quiz.length}-question practice quiz on **${targetName}**. Pick an answer for instant feedback.`,
      quiz,
      followUps: ['Explain the answers simply', 'Make flashcards instead', 'Give me a revision plan'],
    };
  }

  if (intent === 'explain') {
    const first = concepts[0];
    const second = concepts[1] ?? concepts[0];
    return {
      text: `${lead}Let's put **${targetName}** into plain language.`,
      bullets: [
        ...concepts.map((concept) => `**${concept.term}** — ${concept.def}`),
        `**Why it matters** — ${second.term} builds on ${first.term}; if you can explain both in your own words, you're ready for ${subject.code} questions.`,
      ],
      followUps: ['Quiz me to check my understanding', 'Make flashcards', file ? 'Summarize this file' : 'Summarize this subject'],
    };
  }

  if (intent === 'plan') {
    const first = concepts[0];
    const second = concepts[1] ?? concepts[0];
    const third = concepts[2] ?? concepts[0];
    return {
      text: `${lead}Here's a 3-day revision plan for **${targetName}** — about 25–30 minutes a day.`,
      plan: [
        { slot: 'Day 1 · Learn', task: `Read “${targetName}” and rewrite ${first.term} in your own words.`, minutes: 25 },
        { slot: 'Day 2 · Practice', task: `Run flashcards for ${second.term} and ${third.term}, then redo one past-paper question.`, minutes: 30 },
        { slot: 'Day 3 · Test', task: `Take a timed quiz on ${targetName} and review every miss.`, minutes: 25 },
      ],
      followUps: ['Quiz me now', 'Make flashcards', file ? 'Summarize this file' : 'Summarize this subject'],
    };
  }

  if (intent === 'general') {
    const asked = findConcept(prompt, concepts);
    if (asked) {
      const related = concepts
        .filter((concept) => concept.term !== asked.term)
        .slice(0, 2)
        .map((concept) => concept.term);
      return {
        text: `${lead}**${asked.term}** — ${asked.def}`,
        bullets: [
          `Found in: **${targetName}** (${subject.code}).`,
          related.length > 0
            ? `Related ideas to connect it with: ${related.join(', ')}.`
            : `Part of ${subject.name}.`,
          `Exam angle: expect a question that asks you to apply ${asked.term} to a new example, not just define it.`,
        ],
        followUps: ['Explain it more simply', 'Quiz me on this', 'Make flashcards'],
      };
    }
  }

  if (file) {
    return {
      text: `${lead}Here's a tight summary of **${file.title}** — ${file.pages} ${file.pages === 1 ? 'page' : 'pages'} of ${KIND_META[file.kind].label.toLowerCase()}, mapped to ${subject.code}.`,
      bullets: [
        file.description,
        ...concepts.map((concept) => `**${concept.term}** — ${concept.def}`),
        `Filed under ${file.tags.map((tag) => `#${tag}`).join(' ')}`,
      ],
      followUps: ['Make flashcards from this', 'Quiz me on this file', 'Build a 3-day revision plan'],
    };
  }

  const top = subjectFiles[0];
  const coverage = conceptCoverage(subject, files);
  return {
    text: `${lead}Here's an overview of **${subject.code} · ${subject.name}** — ${subjectFiles.length} ${subjectFiles.length === 1 ? 'file' : 'files'}, and ${coverage.covered.length} of ${coverage.total} key concepts have published material.`,
    bullets: [
      ...concepts.slice(0, 4).map((concept) => `**${concept.term}** — ${concept.def}`),
      top ? `Most downloaded: **${top.title}** (${top.downloads} downloads).` : 'No files uploaded yet.',
      'Coverage is counted from published files tagged with each concept — ask me to quiz you on them anytime.',
    ],
    followUps: ['Quiz me on this subject', 'Make flashcards', 'Build a 3-day revision plan'],
  };
}
