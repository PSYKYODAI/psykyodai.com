// Copies apex/ to dist/ as the deployable directory for psykyodai.com.

import { rm, mkdir, cp } from "node:fs/promises";

const out = `${import.meta.dir}/dist`;
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

// Letters keep their harness next to them so a member finds it, but a test is
// not part of the site and has no business being served from it.
const shipped = (src: string) => !src.endsWith(".test.mjs");

await cp(`${import.meta.dir}/apex`, out, { recursive: true, filter: shipped });
console.log("  built dist/");
