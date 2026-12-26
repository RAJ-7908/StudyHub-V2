// Cloudflare Pages Function for /api/file?id=THE-FILE-ID
//
// Sends the real uploaded file back to the browser, with its own file type.
// Add ?download=1 to force a download instead of opening it in the page.
//
// The bytes live in one of two free stores:
//   1. KV namespace, through the binding named "FILES" (up to 25 MB per file).
//   2. D1 table "file_blobs", through the binding named "DB" (up to 2 MB per file).
// The function reads KV first. If KV is not connected, it reads D1.

const TWO_MB = 2 * 1024 * 1024;

function text(message, status = 400) {
  return new Response(message, {
    status,
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
  });
}

function safeAsciiName(name) {
  const clean = String(name || 'file').replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 100);
  return clean || 'file';
}

// D1 and KV can hand the bytes back in more than one shape. Make one byte array.
function toBytes(value) {
  if (!value) return null;
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  if (ArrayBuffer.isView(value)) return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
  if (Array.isArray(value)) return new Uint8Array(value);
  return null;
}

async function readFromKv(env, key) {
  if (!env.FILES || !key) return null;
  try {
    const result = await env.FILES.getWithMetadata(key, 'arrayBuffer');
    return toBytes(result && result.value);
  } catch {
    return null;
  }
}

async function readFromDb(env, id) {
  try {
    const row = await env.DB.prepare('SELECT data FROM file_blobs WHERE id = ?').bind(id).first();
    return row ? toBytes(row.data) : null;
  } catch {
    return null;
  }
}

// "bytes=100-200" -> { start: 100, end: 200 }
function parseRange(header, size) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(String(header || '').trim());
  if (!match) return null;
  const rawStart = match[1];
  const rawEnd = match[2];
  if (!rawStart && !rawEnd) return null;
  let start;
  let end;
  if (!rawStart) {
    const length = Number(rawEnd);
    if (!Number.isFinite(length) || length <= 0) return null;
    start = Math.max(0, size - length);
    end = size - 1;
  } else {
    start = Number(rawStart);
    end = rawEnd ? Number(rawEnd) : size - 1;
  }
  if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= size) return null;
  return { start, end: Math.min(end, size - 1) };
}

export async function onRequestGet({ env, request }) {
  if (!env.DB) return text('The database is not connected.', 503);

  const url = new URL(request.url);
  const id = url.searchParams.get('id');
  const download = url.searchParams.get('download') === '1';
  if (!id) return text('A file id is required.', 400);

  let row;
  try {
    row = await env.DB.prepare('SELECT r2_key, mime_type, file_name FROM shared_files WHERE id = ?')
      .bind(id)
      .first();
  } catch (error) {
    return text('The database did not answer: ' + String(error), 500);
  }

  if (!row) return text('This file is not in the library.', 404);
  if (!row.r2_key) return text('This entry has no stored file. Upload it again.', 404);

  const bytes = (await readFromKv(env, row.r2_key)) || (await readFromDb(env, id));
  if (!bytes) return text('The stored file is missing. Upload it again.', 404);

  const name = row.file_name || row.r2_key.split('/').pop() || 'file';
  const type = row.mime_type || 'application/octet-stream';
  const disposition = `${download ? 'attachment' : 'inline'}; filename="${safeAsciiName(name)}"; filename*=UTF-8''${encodeURIComponent(name)}`;

  const headers = new Headers();
  headers.set('content-type', type);
  headers.set('content-disposition', disposition);
  headers.set('cache-control', 'private, max-age=3600');
  headers.set('accept-ranges', 'bytes');

  const range = parseRange(request.headers.get('range'), bytes.byteLength);
  if (range) {
    const slice = bytes.subarray(range.start, range.end + 1);
    headers.set('content-range', `bytes ${range.start}-${range.end}/${bytes.byteLength}`);
    headers.set('content-length', String(slice.byteLength));
    return new Response(slice, { status: 206, headers });
  }

  headers.set('content-length', String(bytes.byteLength));
  return new Response(bytes, { status: 200, headers });
}

export async function onRequestHead({ env, request }) {
  const response = await onRequestGet({ env, request });
  return new Response(null, { status: response.status, headers: response.headers });
}

// Kept for the size check on the upload side.
export const maxD1Bytes = TWO_MB;
