import type { ActivityEntry, Member, Semester, StudyFile, Subject } from '../types';

// ─────────────────────────────────────────────────────────────────────────────
//  START HERE. This file holds all the content of the new UI.
//  All the demo content (Alex Rivera, CS301, 30 files) is now gone.
//
//  How to add your own data:
//   1. Change the 3 lines below to your own details.
//   2. Copy the example subject block into SUBJECTS and change the values.
//   3. Copy the example file block into FILES_SEED and change the values.
//   4. Save. Then run:  npm run build
//      Then run:        npx wrangler pages deploy dist --project-name studyhub-new-ui
// ─────────────────────────────────────────────────────────────────────────────

// These three lines show in the sidebar and in the home page greeting.
export const CURRENT_USER = 'Your Name';
export const PROGRAM = 'Your Course';
export const YEAR_LABEL = 'Year 1';

// Two semesters. "active: true" is the one the site opens on.
// Change "term" and "range" to your own dates.
export const SEMESTERS: Semester[] = [
  { id: 'sem-1', name: 'Semester 1', term: '2026–27', year: 2026, active: true, range: 'Aug – Dec 2026' },
  { id: 'sem-2', name: 'Semester 2', term: '2026–27', year: 2027, active: false, range: 'Jan – May 2027' },
];

// Your subjects. Empty start: no subjects yet.
//
// EXAMPLE — copy this block inside the [ ] below and change the values:
//
//   {
//     id: 'sub-1',              // short and unique, no spaces
//     name: 'Your Subject Name',
//     code: 'CODE101',
//     semesterId: 'sem-1',      // 'sem-1' or 'sem-2'
//     color: '#6366f1',         // any hex colour
//     icon: 'Binary',           // Binary | Sigma | Cpu | BrainCircuit | Database | Network
//                               // Globe | Boxes | Spline | CircuitBoard | Layers
//     credits: 4,
//     instructor: 'Prof. Name',
//     examInDays: 20,           // days until the exam, or 0 for no exam badge
//     concepts: [               // the key words of this subject
//       { term: 'Key word 1', def: 'What it means, in one sentence.' },
//       { term: 'Key word 2', def: 'What it means, in one sentence.' },
//     ],
//   },
export const SUBJECTS: Subject[] = [
  {
    id: 'sub-1',
    name: 'General',
    code: 'GEN101',
    semesterId: 'sem-1',
    color: '#6366f1',
    icon: 'Binary',
    credits: 3,
    instructor: 'Your Name',
    examInDays: 0,
    concepts: [],
  },
];

// Your files. Empty start: no files yet.
//
// EXAMPLE — copy this block inside the [ ] below and change the values:
//
//   {
//     id: 'file-1',
//     title: 'Unit 1 notes',
//     kind: 'notes',            // pdf | slides | notes | doc | video | code | dataset | exam
//     subjectId: 'sub-1',       // must match an id in SUBJECTS
//     sizeKb: 512,
//     pages: 12,
//     uploadedBy: CURRENT_USER,
//     uploadedAt: '2026-12-01T10:00:00.000Z',
//     downloads: 0,
//     tags: ['unit 1'],
//     description: 'Short description of this file.',
//     status: 'published',      // 'published' shows it, 'pending' sends it to review
//     week: 1,
//     conceptIdx: [0, 1],       // the concepts this file covers
//   },
export const FILES_SEED: StudyFile[] = [];

// People on the site. Empty start: no members yet.
export const MEMBERS: Member[] = [];

// Recent activity feed. Empty start: no activity yet.
export const ACTIVITY_SEED: ActivityEntry[] = [];

// Files saved on the bookmarks page. Empty start: no bookmarks yet.
export const DEFAULT_BOOKMARKS: string[] = [];
