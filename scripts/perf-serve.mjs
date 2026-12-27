// Serves .builds/perf to the measuring scripts, on this machine only.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { extname, join, normalize } from "node:path";

const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".png": "image/png", ".webmanifest": "application/json" };
export async function serve(port = 5790) {
  const server = createServer(async (request, response) => {
    const path = normalize(decodeURIComponent(request.url.split("?")[0]));
    if (path === "/") return response.writeHead(200, { "content-type": "text/html" }).end("<!doctype html><link rel=icon href=data:,><title>perf</title><body>");
    try {
      const body = await readFile(join(".builds/perf", path.endsWith("/") ? path + "index.html" : path));
      // Packed as on the real host.
      const packed = /js|css|html|manifest|\/$/.test(path);
      response.writeHead(200, { "content-type": types[extname(path)] ?? "text/html", "cache-control": "max-age=600", ...(packed && { "content-encoding": "gzip" }) }).end(packed ? gzipSync(body) : body);
    } catch { response.writeHead(404).end(); }
  });
  await new Promise(done => server.listen(port, "127.0.0.1", done));
  return { url: `http://127.0.0.1:${port}/`, close: () => server.close() };
}
