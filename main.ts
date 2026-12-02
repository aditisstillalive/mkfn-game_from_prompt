// Entry program for the make.fun bounty "The agent builds a game from one prompt" (Node 22, standard library only).
//
// The entry is a post on X: a vertical video of an AI agent building "Ojol Nyelip" (a tiny browser game about an
// online-motorbike-taxi rider weaving through Jakarta traffic) from one short prompt, ending on the game running and
// make.fun's referral end card. The house reads the post's counts itself; this program only hands the post's address
// to the grader. It checks that POST.json names a real X status address, then copies the file unchanged to the output
// directory. No network, no clock: two runs write the same bytes.
//
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const MAX_BYTES = 16384;

// https://x.com/<handle>/status/<id>, the same on twitter.com, with www. or mobile. allowed, or /i/web/status/<id>;
// a query or fragment after the id is allowed and ignored.
const STATUS_URL =
  /^https:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/(?:[A-Za-z0-9_]{1,15}|i\/web)\/status\/(\d{1,25})(?:[/?#].*)?$/;

function fail(message: string): never {
  console.error(`POST.json: ${message}`);
  process.exit(1);
}

let raw: Buffer;
try {
  raw = readFileSync(join(BOT_DIR, 'POST.json'));
} catch (err) {
  fail(`could not be read from ${BOT_DIR}: ${(err as Error).message}`);
}
if (raw.length > MAX_BYTES) fail(`is ${raw.length} bytes, over the ${MAX_BYTES}-byte limit`);

let post: unknown;
try {
  post = JSON.parse(raw.toString('utf8'));
} catch (err) {
  fail(`is not valid JSON: ${(err as Error).message}`);
}
if (typeof post !== 'object' || post === null || Array.isArray(post)) fail('must be a JSON object');

const url = (post as Record<string, unknown>).url;
if (typeof url !== 'string') fail('has no "url" string');
if (!STATUS_URL.test(url)) fail(`"${url}" is not an X post address (https://x.com/<handle>/status/<id>)`);

mkdirSync(OUTPUT_DIR, { recursive: true });
writeFileSync(join(OUTPUT_DIR, 'POST.json'), raw);
