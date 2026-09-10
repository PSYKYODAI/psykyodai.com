// Dev server.
//
// One root, one deploy: apex/ -> psykyodai.com. Member pages live under
// /kyodai/<name>/ rather than on a subdomain of their own, because they need
// the runtime — a member page opens on the letter that member authored, and
// that letter is compiled by /mark.js against the registry in /letters/.

const PORT = Number(Bun.env.PORT ?? 3000);

const server = Bun.serve({
  port: PORT,
  async fetch(req) {
    const { pathname } = new URL(req.url);
    const rel = pathname.endsWith("/") ? `${pathname}index.html` : pathname;
    const file = Bun.file(`${import.meta.dir}/apex${rel}`);

    if (await file.exists()) {
      return new Response(file, { headers: { "cache-control": "no-store" } });
    }
    return new Response("404 — not found", {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  },
});

console.log(`  psykyodai.com   → http://localhost:${server.port}/\n`);
