import type { FileStatus, StudyFile } from '../types';

// All calls go to the Pages Function in /functions/api/files.js.
// When the site runs without that Function (for example `npm run dev`),
// every call returns null/false and the app keeps working on local data.
const FILES_URL = '/api/files';

// Reads the answer body. It also reads the body of an error answer, so the
// reason from the server can reach the person who uploads.
async function readJson<T>(response: Response): Promise<T | null> {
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

// Sends the real file bytes and the details together. The Function saves the
// bytes in R2 and the details in D1, then answers with the stored file.
export async function uploadFile(
  file: File,
  meta: StudyFile,
): Promise<{ file?: StudyFile; error?: string }> {
  try {
    const form = new FormData();
    form.append('file', file, file.name);
    form.append('meta', JSON.stringify(meta));
    const response = await fetch(FILES_URL, { method: 'POST', body: form });
    const data = await readJson<{ file?: StudyFile; error?: string }>(response);
    if (response.ok && data?.file) return { file: data.file };
    return {
      error: data?.error ?? `The upload did not answer (code ${response.status}). Try again.`,
    };
  } catch {
    return { error: 'No internet answer from the file store. Try again.' };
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
