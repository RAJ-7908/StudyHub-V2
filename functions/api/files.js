// Cloudflare Pages Function for /api/files
//
// It reads and writes the D1 database through the binding named "DB".
// It stores the real uploaded file in one of two free stores:
//   - KV namespace named FILES (optional, up to 25 MB per file), or
//   - D1 table "file_blobs" (always there, up to 1.5 MB per file).
//
// Bindings to set in the Cloudflare dashboard:
//   Workers & Pages > studyhub-new-ui > Settings > Bindings
//     - D1 database binding:   Variable name: DB     D1 database: studyhub-db   (required)
//     - KV namespace binding:  Variable name: FILES  KV namespace: studyhub-files (optional)
// D1 is free. KV is free too. R2 is not used.

const MAX_TITLE = 160;
const MAX_DESCRIPTION = 1000;
const MAX_TAGS = 6;
const MAX_KV_BYTES = 25 * 1024 * 1024; // 25 MB per file, with the KV store
const MAX_D1_BYTES = 1.5 * 1024 * 1024; // 1.5 MB per file, inside D1 alone
const KINDS = new Set(['pdf', 'slides', 'notes', 'doc', 'video', 'code', 'dataset', 'exam']);
const STATUSES = new Set(['published', 'pending']);

const MIME_BY_EXT = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  bmp: 'image/bmp',
  heic: 'image/heic',
  txt: 'text/plain; charset=utf-8',
  md: 'text/markdown; charset=utf-8',
  csv: 'text/csv; charset=utf-8',
  json: 'application/json; charset=utf-8',
  mp4: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
  mp3: 'audio/mpeg',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  zip: 'application/zip',
};

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}

function missingDb() {
  return json(
    { error: 'The database is not connected. Add the D1 binding named DB to this Pages project, then deploy again.' },
    503,
  );
}

function missingBlobTable() {
  return json(
    {
      error:
        'The database has no file table. Run schema-files.sql on the database, then try again.',
    },
    500,
  );
}

const CREATE_BLOBS = `CREATE TABLE IF NOT EXISTS file_blobs (
  id TEXT PRIMARY KEY,
  data BLOB NOT NULL,
  mime_type TEXT,
  file_name TEXT,
  size_bytes INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
)`;

const EXTRA_COLUMNS = [
  'r2_key TEXT',
  'mime_type TEXT',
  'file_name TEXT',
  'size_bytes INTEGER NOT NULL DEFAULT 0',
];

// Makes the two extra database parts itself, so one deploy is enough.
// It runs at most once for each running copy of the function.
let schemaReady = false;
async function ensureSchema(env) {
  if (schemaReady) return;
  try {
    await env.DB.prepare(CREATE_BLOBS).run();
    for (const column of EXTRA_COLUMNS) {
      try {
        await env.DB.prepare(`ALTER TABLE shared_files ADD COLUMN ${column}`).run();
      } catch {
        // The column is already there.
      }
    }
    schemaReady = true;
  } catch {
    // The normal error path still reports the problem.
  }
}

function needsSchema(error) {
  return /no such table|no column named|no such column|has no column/i.test(String(error));
}

// Runs a database call. If a table or a column is missing, it makes it, then tries once more.
async function withSchema(env, run) {
  try {
    return await run();
  } catch (error) {
    if (!needsSchema(error)) throw error;
    await ensureSchema(env);
    return run();
  }
}

function toText(value, max) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function toInt(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? Math.round(number) : fallback;
}

function parseList(value, fallback) {
  try {
    const data = JSON.parse(value);
    return Array.isArray(data) ? data : fallback;
  } catch {
    return fallback;
  }
}

function fileUrlFor(id) {
  return `/api/file?id=${encodeURIComponent(id)}`;
}

function toFile(row) {
  const stored = Boolean(row && row.r2_key);
  return {
    id: row.id,
    title: row.title,
    kind: row.kind,
    subjectId: row.subject_id,
    sizeKb: row.size_kb,
    pages: row.pages,
    uploadedBy: row.uploaded_by,
    uploadedAt: row.uploaded_at,
    downloads: row.downloads,
    tags: parseList(row.tags_json, []),
    description: row.description,
    status: row.status,
    week: row.week === null || row.week === undefined ? undefined : row.week,
    conceptIdx: parseList(row.concept_idx_json, []),
    fileUrl: stored ? fileUrlFor(row.id) : undefined,
    mimeType: row.mime_type || undefined,
    fileName: row.file_name || undefined,
    sizeBytes: row.size_bytes || 0,
  };
}

function readBody(request) {
  return request.json().catch(() => null);
}

function failed(error) {
  return json({ error: 'The database did not answer. Try again in a moment.', detail: String(error) }, 500);
}

function looksLikeMissingColumn(error) {
  return /no such column|no column named|has no column/i.test(String(error));
}

export async function onRequestGet({ env, request }) {
  if (!env.DB) return missingDb();
  const id = new URL(request.url).searchParams.get('id');
  try {
    if (id) {
      const row = await env.DB.prepare('SELECT * FROM shared_files WHERE id = ?').bind(id).first();
      if (!row) return json({ error: 'File not found.' }, 404);
      return json({ files: [toFile(row)] });
    }
    const { results } = await env.DB.prepare('SELECT * FROM shared_files ORDER BY uploaded_at DESC LIMIT 500').all();
    return json({ files: (results || []).map(toFile) });
  } catch (error) {
    return failed(error);
  }
}

function normaliseMeta(body) {
  const title = toText(body.title, MAX_TITLE);
  const subjectId = toText(body.subjectId, 64);
  if (!title) return { error: 'A title is required.' };
  if (!subjectId) return { error: 'A subject is required.' };

  const uploadedAt =
    typeof body.uploadedAt === 'string' && !Number.isNaN(Date.parse(body.uploadedAt))
      ? new Date(body.uploadedAt).toISOString()
      : new Date().toISOString();
  const weekNumber = Number(body.week);
  const week = Number.isFinite(weekNumber) && weekNumber > 0 ? Math.round(weekNumber) : null;
  const tags = Array.isArray(body.tags)
    ? body.tags.map((tag) => toText(tag, 40)).filter(Boolean).slice(0, MAX_TAGS)
    : [];
  const conceptIdx = Array.isArray(body.conceptIdx) ? body.conceptIdx.map((item) => toInt(item)).slice(0, 50) : [];

  return {
    file: {
      id: toText(body.id, 80) || crypto.randomUUID(),
      title,
      kind: KINDS.has(body.kind) ? body.kind : 'notes',
      subjectId,
      sizeKb: toInt(body.sizeKb),
      pages: toInt(body.pages),
      uploadedBy: toText(body.uploadedBy, 80) || 'Student',
      uploadedAt,
      downloads: 0,
      tags,
      description: toText(body.description, MAX_DESCRIPTION),
      status: STATUSES.has(body.status) ? body.status : 'published',
      week: week === null ? undefined : week,
      conceptIdx,
    },
  };
}

export async function onRequestPost({ env, request }) {
  if (!env.DB) return missingDb();

  const type = request.headers.get('content-type') || '';
  let metaBody = null;
  let upload = null;

  if (type.includes('multipart/form-data')) {
    let form;
    try {
      form = await request.formData();
    } catch {
      return json({ error: 'The upload could not be read. Try again.' }, 400);
    }
    const rawMeta = form.get('meta');
    try {
      metaBody = typeof rawMeta === 'string' ? JSON.parse(rawMeta) : null;
    } catch {
      metaBody = null;
    }
    const candidate = form.get('file');
    if (candidate && typeof candidate !== 'string') upload = candidate;
  } else {
    metaBody = await readBody(request);
  }

  if (!metaBody || typeof metaBody !== 'object') return json({ error: 'Send the file details with the file.' }, 400);

  const parsed = normaliseMeta(metaBody);
  if (parsed.error) return json({ error: parsed.error }, 400);
  const file = parsed.file;

  if (!upload) {
    // No file part: keep the old behaviour and save the details only.
    try {
      await env.DB.prepare(
        `INSERT INTO shared_files
          (id, title, kind, subject_id, size_kb, pages, uploaded_by, uploaded_at, downloads, tags_json, description, status, week, concept_idx_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?)`,
      )
        .bind(
          file.id,
          file.title,
          file.kind,
          file.subjectId,
          file.sizeKb,
          file.pages,
          file.uploadedBy,
          file.uploadedAt,
          JSON.stringify(file.tags),
          file.description,
          file.status,
          file.week ?? null,
          JSON.stringify(file.conceptIdx),
        )
        .run();
      return json({ file }, 201);
    } catch (error) {
      return failed(error);
    }
  }

  const useKv = Boolean(env.FILES);
  const limit = useKv ? MAX_KV_BYTES : MAX_D1_BYTES;
  if (upload.size > limit) {
    return json(
      {
        error: useKv
          ? 'This file is larger than 25 MB. Use a smaller file or a link.'
          : 'This file is larger than 1.5 MB. Add the free KV binding named FILES to allow files up to 25 MB.',
      },
      413,
    );
  }

  const originalName = toText(upload.name, 180) || file.title;
  const ext = (originalName.split('.').pop() || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const mimeType =
    (upload.type && upload.type !== 'application/octet-stream' ? upload.type : '') ||
    MIME_BY_EXT[ext] ||
    'application/octet-stream';
  const key = `files/${file.id}${ext ? `.${ext}` : ''}`;

  const bytes = await upload.arrayBuffer();

  try {
    if (useKv) {
      await env.FILES.put(key, bytes, { metadata: { mimeType, fileName: originalName } });
    } else {
      await withSchema(env, () =>
        env.DB.prepare(
          'INSERT OR REPLACE INTO file_blobs (id, data, mime_type, file_name, size_bytes) VALUES (?, ?, ?, ?, ?)',
        )
          .bind(file.id, new Uint8Array(bytes), mimeType, originalName, bytes.byteLength)
          .run(),
      );
    }
  } catch (error) {
    if (/no such table/i.test(String(error))) return missingBlobTable();
    return json({ error: 'The file did not reach the file store. Try again.', detail: String(error) }, 502);
  }

  file.sizeKb = Math.max(1, Math.round(upload.size / 1024));
  file.pages = file.pages > 0 ? file.pages : Math.max(1, Math.ceil(file.sizeKb / 140));

  try {
    await withSchema(env, () =>
      env.DB.prepare(
        `INSERT OR REPLACE INTO shared_files
          (id, title, kind, subject_id, size_kb, pages, uploaded_by, uploaded_at, downloads, tags_json, description, status, week, concept_idx_json, r2_key, mime_type, file_name, size_bytes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
        .bind(
          file.id,
          file.title,
          file.kind,
          file.subjectId,
          file.sizeKb,
          file.pages,
          file.uploadedBy,
          file.uploadedAt,
          JSON.stringify(file.tags),
          file.description,
          file.status,
          file.week ?? null,
          JSON.stringify(file.conceptIdx),
          key,
          mimeType,
          originalName,
          upload.size,
        )
        .run(),
    );
  } catch (error) {
    if (useKv) {
      await env.FILES.delete(key).catch(() => {});
    } else {
      await env.DB.prepare('DELETE FROM file_blobs WHERE id = ?').bind(file.id).run().catch(() => {});
    }
    if (looksLikeMissingColumn(error) || needsSchema(error)) {
      return json(
        {
          error:
            'The database table is missing the file columns. Run schema-files.sql on the database, then try again.',
          detail: String(error),
        },
        500,
      );
    }
    return failed(error);
  }

  return json(
    {
      file: {
        ...file,
        fileUrl: fileUrlFor(file.id),
        mimeType,
        fileName: originalName,
        sizeBytes: upload.size,
      },
    },
    201,
  );
}

export async function onRequestPatch({ env, request }) {
  if (!env.DB) return missingDb();
  const body = await readBody(request);
  const id = toText(body && body.id, 80);
  if (!id) return json({ error: 'A file id is required.' }, 400);

  try {
    if (body.action === 'download') {
      await env.DB.prepare('UPDATE shared_files SET downloads = downloads + 1 WHERE id = ?').bind(id).run();
      return json({ ok: true });
    }
    if (STATUSES.has(body.status)) {
      await env.DB.prepare('UPDATE shared_files SET status = ? WHERE id = ?').bind(body.status, id).run();
      return json({ ok: true });
    }
    return json({ error: 'Nothing to update.' }, 400);
  } catch (error) {
    return failed(error);
  }
}

export async function onRequestDelete({ env, request }) {
  if (!env.DB) return missingDb();
  const id = new URL(request.url).searchParams.get('id') || '';
  if (!id) return json({ error: 'A file id is required.' }, 400);
  try {
    const row = await env.DB.prepare('SELECT r2_key FROM shared_files WHERE id = ?').bind(id).first();
    await env.DB.prepare('DELETE FROM shared_files WHERE id = ?').bind(id).run();
    if (row && row.r2_key && env.FILES) await env.FILES.delete(row.r2_key).catch(() => {});
    await env.DB.prepare('DELETE FROM file_blobs WHERE id = ?').bind(id).run().catch(() => {});
    return json({ ok: true });
  } catch (error) {
    return failed(error);
  }
}
