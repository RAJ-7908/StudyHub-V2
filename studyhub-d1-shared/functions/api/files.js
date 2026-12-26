// Cloudflare Pages Function for /api/files
// It reads and writes the D1 database through the binding named "DB".
// Set that binding in the Cloudflare dashboard:
//   Workers & Pages > studyhub-new-ui > Settings > Bindings > Add > D1 database bindings
//   Variable name: DB   D1 database: studyhub-db
// Then deploy again for the binding to take effect.

const MAX_TITLE = 160;
const MAX_DESCRIPTION = 1000;
const MAX_TAGS = 6;
const KINDS = new Set(['pdf', 'slides', 'notes', 'doc', 'video', 'code', 'dataset', 'exam']);
const STATUSES = new Set(['published', 'pending']);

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

function toFile(row) {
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
  };
}

function readBody(request) {
  return request.json().catch(() => null);
}

function failed(error) {
  return json({ error: 'The database did not answer. Try again in a moment.', detail: String(error) }, 500);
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

export async function onRequestPost({ env, request }) {
  if (!env.DB) return missingDb();
  const body = await readBody(request);
  if (!body || typeof body !== 'object') return json({ error: 'Send the file details as JSON.' }, 400);

  const title = toText(body.title, MAX_TITLE);
  const subjectId = toText(body.subjectId, 64);
  if (!title) return json({ error: 'A title is required.' }, 400);
  if (!subjectId) return json({ error: 'A subject is required.' }, 400);

  const uploadedAt =
    typeof body.uploadedAt === 'string' && !Number.isNaN(Date.parse(body.uploadedAt))
      ? new Date(body.uploadedAt).toISOString()
      : new Date().toISOString();
  const weekNumber = Number(body.week);
  const week = Number.isFinite(weekNumber) && weekNumber > 0 ? Math.round(weekNumber) : null;
  const tags = Array.isArray(body.tags)
    ? body.tags.map((tag) => toText(tag, 40)).filter(Boolean).slice(0, MAX_TAGS)
    : [];
  const conceptIdx = Array.isArray(body.conceptIdx)
    ? body.conceptIdx.map((item) => toInt(item)).slice(0, 50)
    : [];

  const file = {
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
  };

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
        week,
        JSON.stringify(file.conceptIdx),
      )
      .run();
    return json({ file }, 201);
  } catch (error) {
    return failed(error);
  }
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
    await env.DB.prepare('DELETE FROM shared_files WHERE id = ?').bind(id).run();
    return json({ ok: true });
  } catch (error) {
    return failed(error);
  }
}
