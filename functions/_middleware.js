export async function onRequest({ request, env, next }) {
  // Visitors can only read
  if (["GET", "HEAD", "OPTIONS"].includes(request.method)) return next();

  // Block requests coming from other websites
  const url = new URL(request.url);
  const origin = request.headers.get("Origin");
  if (origin && origin !== url.origin) {
    return new Response("Forbidden", { status: 403 });
  }

  // Let visitors add to the download count, and nothing else
  if (request.method === "PATCH" && url.pathname === "/api/files") {
    const body = await request.clone().json().catch(() => null);
    if (body && body.action === "download") return next();
  }

  const password = env.ADMIN_PASSWORD;
  if (password && request.headers.get("Authorization") === "Basic " + btoa("admin:" + password)) {
    return next();
  }

  return new Response("Admin login required", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Admin"' },
  });
}