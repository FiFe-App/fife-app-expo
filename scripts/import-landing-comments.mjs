#!/usr/bin/env node
// Turns the old Firebase landing-page comments into SQL for public.landing_comments.
//
//   node scripts/import-landing-comments.mjs old-comments.json > import.sql
//
// The input is the Firebase export of the comments path: an object keyed by
// push id, e.g.
//   { "-NUcL2dtZnm6GOcvSfox": { "author": "Anikó", "text": "Te jó ég! …" } }
//
// The push id becomes the row id, so running the SQL twice adds nothing new
// (ON CONFLICT DO NOTHING). Push ids start with their creation time, which is
// decoded into created_at, so old comments keep their real dates.
//
// Run the output in the Supabase SQL editor, or locally:
//   docker exec -i supabase_db_fife-app-expo psql -U postgres < import.sql

import { readFileSync } from "node:fs";

const PUSH_CHARS = "-0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz";

/** Milliseconds since epoch encoded in the first 8 chars of a Firebase push id. */
function pushIdTime(id) {
  if (typeof id !== "string" || id.length < 8) return null;
  let ms = 0;
  for (const ch of id.slice(0, 8)) {
    const v = PUSH_CHARS.indexOf(ch);
    if (v < 0) return null;
    ms = ms * 64 + v;
  }
  // Sanity: between 2012 (Firebase push ids) and now.
  return ms > 1325376000000 && ms <= Date.now() ? new Date(ms) : null;
}

const sql = (s) => "'" + String(s).replace(/'/g, "''") + "'";
const clip = (s, max) => [...String(s ?? "").trim()].slice(0, max).join("");

const file = process.argv[2];
if (!file) {
  console.error("Usage: node scripts/import-landing-comments.mjs <export.json>");
  process.exit(1);
}

const data = JSON.parse(readFileSync(file, "utf8"));
const rows = [];
let skipped = 0;

for (const [id, c] of Object.entries(data)) {
  const author = clip(c?.author, 40);
  const text = clip(c?.text, 1000);
  if (!author || !text) {
    skipped++;
    continue;
  }
  const at = pushIdTime(id);
  rows.push(
    `  (${sql(id)}, ${sql(author)}, ${sql(text)}, ${at ? sql(at.toISOString()) : "now()"})`,
  );
}

if (!rows.length) {
  console.error("No comments with both an author and a text found.");
  process.exit(1);
}

console.log("INSERT INTO public.landing_comments (id, author, text, created_at) VALUES");
console.log(rows.join(",\n"));
console.log("ON CONFLICT (id) DO NOTHING;");
console.error(`${rows.length} comments written${skipped ? `, ${skipped} skipped (no author or text)` : ""}.`);
