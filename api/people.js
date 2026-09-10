// Who is working on each area, served from Edge Config.
//
// The requirement is that adding a collaborator must not need a deploy. Edge
// Config is the store that already has an admin surface: the item is edited in
// the Vercel dashboard, by whoever is already signed in to the project, and the
// change is live at the edge in seconds. Nothing here holds a secret, and there
// is no admin page of ours to get authentication wrong in.
//
// Blob would also have worked and would have meant writing a token-guarded
// upload endpoint and a form to drive it — our own auth, our own secret, for a
// list of six names. This is the same outcome with none of that surface.
//
// Set-up, once:
//   1. Create an Edge Config store and connect it to this project. That sets
//      the EDGE_CONFIG env var; nothing else needs configuring.
//   2. Add an item with the key `areas`, whose value is the same shape as
//      /work/people.json — an object keyed by the area's directory name.
//
// Until then this returns the copy that shipped with the site, so the page is
// right on the first deploy and gains live editing when the store appears.

import { readFile } from "node:fs/promises";
import { get } from "@vercel/edge-config";

const FALLBACK = new URL("../apex/work/people.json", import.meta.url);

// Short enough that an edit shows up while the person who made it is still
// looking at the page, long enough that this is not read per visitor.
const CACHE = "public, s-maxage=60, stale-while-revalidate=600";

export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("allow", "GET, HEAD");
    return res.status(405).json({ error: "method not allowed" });
  }

  let areas = null;
  let source = "bundled";

  // An unconfigured store is the expected state before set-up, not an error —
  // `get` throws when EDGE_CONFIG is missing, and that must not take the page's
  // roster down with it.
  if (process.env.EDGE_CONFIG) {
    try {
      const value = await get("areas");
      if (value && typeof value === "object") { areas = value; source = "edge-config"; }
    } catch (err) {
      console.warn("people: edge config unreadable, falling back —", err.message);
    }
  }

  if (!areas) {
    try {
      const raw = await readFile(FALLBACK, "utf8");
      areas = JSON.parse(raw);
    } catch (err) {
      console.error("people: no source at all —", err.message);
      return res.status(500).json({ error: "no roster available" });
    }
  }

  res.setHeader("cache-control", CACHE);
  res.setHeader("x-people-source", source);
  return res.status(200).json(areas);
}
