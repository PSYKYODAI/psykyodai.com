// Who is working on an area.
//
// Read at runtime, never at build time. People join and leave a problem far
// more often than the page they are named on changes, and cutting a release to
// add a collaborator means the list is always slightly out of date — so the
// list is fetched, and editing it is editing one file that nothing has to
// rebuild.
//
// SOURCES is tried in order. /api/people is the live one — it reads the Edge
// Config item an admin edits in the Vercel dashboard, so adding a collaborator
// is an edit in a form, not a release. The static file behind it is what the
// dev server has and what answers before the store is connected.
//
// The page must already be right with the network off, so every area names its
// people in the HTML and this only ever *replaces* that list once it has a
// good answer. A fetch that fails, times out or returns something malformed
// leaves the built-in list standing and says nothing: a stale name is a much
// smaller problem than an area that looks abandoned because a CDN blinked.

const SOURCES = ["/api/people", "/work/people.json"];
const TIMEOUT = 4000;

// A member holds a letter in the word; an outside collaborator does not, and
// the difference is drawn rather than labelled — the letter cell is simply
// empty, the same way an open seat on the front page carries no letter. Nobody
// is described as external in words.
function row(p) {
  const li = document.createElement("li");
  li.className = "person";

  const ch = document.createElement("span");
  ch.className = "person-ch";
  if (p.seat) ch.textContent = p.seat;
  else ch.setAttribute("aria-hidden", "true");

  const body = document.createElement("span");
  body.className = "person-body";

  const name = document.createElement("span");
  name.className = "person-name";
  if (p.url) {
    const a = document.createElement("a");
    a.href = p.url;
    a.textContent = p.name;
    if (/^https?:/.test(p.url)) { a.rel = "noopener"; a.target = "_blank"; }
    name.append(a);
  } else {
    name.textContent = p.name;
  }

  const role = document.createElement("span");
  role.className = "person-role";
  role.textContent = p.role ?? "";

  body.append(name, role);
  li.append(ch, body);
  return li;
}

// One shape, checked before it is allowed to replace anything. An admin edits
// this by hand, so the failure to plan for is a typo rather than an attack.
const clean = (list) => (Array.isArray(list) ? list : [])
  .filter((p) => p && typeof p.name === "string" && p.name.trim())
  .map((p) => ({
    name: String(p.name).trim(),
    role: p.role ? String(p.role).trim() : "",
    seat: p.seat ? String(p.seat).trim().slice(0, 1) : "",
    // Only http(s) and site-relative links. A name in a file somebody else can
    // edit must not be able to put javascript: into the page.
    url: typeof p.url === "string" && /^(https?:\/\/|\/)/.test(p.url) ? p.url : null,
  }));

async function load(url) {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), TIMEOUT);
  try {
    const res = await fetch(url, { signal: ac.signal, cache: "no-cache" });
    if (!res.ok) throw new Error(`${url} → ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

// Fetched once for the page rather than once per area, so a page carrying
// three areas still makes one request.
async function roster() {
  for (const url of SOURCES) {
    try { return await load(url); }
    catch (err) { console.warn("people:", err.message); }
  }
  return null;
}

const hosts = [...document.querySelectorAll("[data-people]")];
if (hosts.length) {
  const data = await roster();
  for (const host of hosts) {
    const area = host.dataset.people;
    const list = host.querySelector("ul");
    if (!area || !list) continue;
    const people = clean(data?.[area]);
    // An empty list is an answer, but it is not one worth acting on: it is far
    // more likely the area key was renamed than that everybody left.
    if (people.length) list.replaceChildren(...people.map(row));
  }
}
