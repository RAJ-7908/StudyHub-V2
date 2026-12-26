export type FileKind = 'pdf' | 'slides' | 'notes' | 'doc' | 'video' | 'code' | 'dataset' | 'exam';
export type FileStatus = 'published' | 'pending';
export type Theme = 'dark' | 'light';
export type ActivityKind = 'upload' | 'approve' | 'delete' | 'download' | 'bookmark' | 'system';

export interface Concept {
  term: string;
  def: string;
}

export interface Semester {
  id: string;
  name: string;
  term: string;
  year: number;
  active: boolean;
  range: string;
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  semesterId: string;
  color: string;
  icon: string;
  credits: number;
  instructor: string;
  examInDays: number;
  concepts: Concept[];
}

export interface StudyFile {
  id: string;
  title: string;
  kind: FileKind;
  subjectId: string;
  sizeKb: number;
  pages: number;
  uploadedBy: string;
  uploadedAt: string;
  downloads: number;
  tags: string[];
  description: string;
  status: FileStatus;
  week?: number;
  conceptIdx: number[];
  snippet?: string;
  /** Where the real uploaded file lives, for example /api/file?id=f-123 */
  fileUrl?: string;
  /** Real file type, for example image/png or application/pdf */
  mimeType?: string;
  /** Real file name, for example photo.png */
  fileName?: string;
  /** Real file size in bytes */
  sizeBytes?: number;
}

export interface Member {
  id: string;
  name: string;
  role: 'Student' | 'Moderator' | 'Faculty';
  email: string;
  color: string;
  lastActive: string;
}

export interface ActivityEntry {
  id: string;
  text: string;
  kind: ActivityKind;
  at: string;
}

export interface Toast {
  id: string;
  message: string;
  tone: 'success' | 'info' | 'warn';
}

export interface DocPage {
  kicker?: string;
  heading: string;
  intro?: string;
  bullets?: string[];
  terms?: Concept[];
  callout?: string;
  code?: string;
}

export type View =
  | { type: 'home' }
  | { type: 'all' }
  | { type: 'bookmarks' }
  | { type: 'recent' }
  | { type: 'subject'; subjectId: string }
  | { type: 'semester'; semesterId: string }
  | { type: 'admin' };
