import type { FileStatus, StudyFile } from '../types';

// All calls go to the Pages Function in /functions/api/files.js.
// When the site runs without that Function (for example `npm run dev`),
// every call returns null/false and the app keeps working on local data.
const FILES_URL = '/api/files';

async function readJson<T>(response: Response): Promise<T | null> {
  if (!response.ok) return null;
  try {
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export async function listFiles(): Promise<StudyFile[] | null> {
  try {
    const response = await fetch(FILES_URL, { headers: { accept: 'application/json' } });
    const data = await readJson<{ files?: StudyFile[] }>(response);
    return Array.isArray(data?.files) ? data.files : null;
  } catch {
    return null;
  }
}

export async function saveFile(file: StudyFile): Promise<boolean> {
  try {
    const response = await fetch(FILES_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(file),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function removeFile(id: string): Promise<boolean> {
  try {
    const response = await fetch(`${FILES_URL}?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    return response.ok;
  } catch {
    return false;
  }
}

export async function updateFileStatus(id: string, status: FileStatus): Promise<boolean> {
  try {
    const response = await fetch(FILES_URL, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id, status }),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function countDownload(id: string): Promise<boolean> {
  try {
    const response = await fetch(FILES_URL, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id, action: 'download' }),
    });
    return response.ok;
  } catch {
    return false;
  }
}
