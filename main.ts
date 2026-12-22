// pajamas-all-day-line
// One line: the funniest excuse for staying in pajamas all day.
// The joke treats the pajamas as a partner with shared plans:
//   1. setup    - my pajamas and I had a full day planned together
//   2. stakes   - changing into jeans would be a betrayal
//   3. punchline - a betrayal neither of us was dressed for
// The program validates the line, writes entry.txt into
// MAKEFUN_OUTPUT_DIR, reads it back, and prints the same line.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const LINE: string =
  "My pajamas and I had a full day planned together, and changing into jeans would have been a betrayal neither of us was dressed for.";

const MAX_LENGTH = 200;
const MIN_LENGTH = 50;

function fail(reason: string): never {
  throw new Error(`pajamas-all-day-line validation failed: ${reason}`);
}

function countOccurrences(haystack: string, needle: string): number {
  let count = 0;
  let index = haystack.indexOf(needle);
  while (index !== -1) {
    count += 1;
    index = haystack.indexOf(needle, index + needle.length);
  }
  return count;
}

function validate(line: string): void {
  // Bounty length budget: between 1 and 200 characters, and long
  // enough to actually contain a joke.
  if (line.length < 1) fail("line is empty");
  if (line.length > MAX_LENGTH) fail(`too long: ${line.length} > ${MAX_LENGTH}`);
  if (line.length < MIN_LENGTH) fail(`too short to land a joke: ${line.length}`);

  // Exactly one line with clean edges and single spaces.
  if (line.includes("\n") || line.includes("\r")) fail("contains a newline");
  if (line !== line.trim()) fail("has leading or trailing whitespace");
  if (line.includes("  ")) fail("contains a double space");

  // Plain printable ASCII only.
  for (const ch of line) {
    const code = ch.codePointAt(0) ?? 0;
    if (code < 0x20 || code > 0x7e) fail(`non-ASCII character: ${JSON.stringify(ch)}`);
  }

  // Finished-sentence shape: a single terminal mark at the end,
  // and no quotation marks wrapping the line.
  if (!/[.!?]$/.test(line)) fail("must end with . ! or ?");
  const terminalMarks = (line.match(/[.!?]/g) ?? []).length;
  if (terminalMarks !== 1) fail(`expected 1 terminal mark, found ${terminalMarks}`);
  if (line.startsWith('"') || line.startsWith("'")) fail("starts with a quote");
  if (line.endsWith('"') || line.endsWith("'")) fail("ends with a quote");

  const lower = line.toLowerCase();

  // Topic words: pajamas up front, real clothes as the threat.
  for (const word of ["pajamas", "jeans", "day"]) {
    if (!lower.includes(word)) fail(`missing topic word: ${word}`);
  }
  if (!lower.startsWith("my pajamas and i")) {
    fail("the pajamas must be introduced as a partner, immediately");
  }

  // Beat order: shared plans, then betrayal, then the dressed-for twist.
  const setupAt = lower.indexOf("full day planned together");
  const stakesAt = lower.indexOf("betrayal");
  const punchlineAt = lower.indexOf("neither of us was dressed for");
  if (setupAt === -1 || stakesAt === -1 || punchlineAt === -1) {
    fail("a joke beat is missing");
  }
  if (!(setupAt < stakesAt && stakesAt < punchlineAt)) {
    fail("joke beats are out of order");
  }
  // The twist belongs in the back half of the line.
  if (punchlineAt < line.length / 2) fail("punchline lands too early");

  // Punctuation pacing: one comma between setup and stakes.
  if (countOccurrences(line, ",") !== 1) fail("expected exactly one comma");
  if (line.includes(";") || line.includes(":")) fail("semicolons/colons flatten the timing");
  if (line.includes("...")) fail("ellipsis trails off instead of landing");
  if (line.includes("!")) fail("deadpan beats exclaiming here");

  // The partnership pronoun "us" is what sells the personification.
  if (!lower.includes("neither of us")) fail("the partnership pronoun is gone");

  // Word-count sanity: one breath, roughly fifteen to thirty words,
  // and the word "dressed" must appear exactly once so the final
  // twist is not telegraphed earlier in the line.
  const wordTotal = line.split(" ").length;
  if (wordTotal < 15 || wordTotal > 30) {
    fail(`word count ${wordTotal} is outside the one-breath range`);
  }
  if (countOccurrences(lower, "dressed") !== 1) {
    fail("the word 'dressed' must be saved for the punchline");
  }

  // Jeans are the villain; pajamas must be named first.
  if (lower.indexOf("pajamas") > lower.indexOf("jeans")) fail("pajamas must precede jeans");
  if (!lower.includes("betrayal")) fail("betrayal beat missing");

  // No word repeated back to back.
  const words = lower.replace(/[^a-z ]/g, "").split(" ");
  for (let i = 1; i < words.length; i += 1) {
    if (words[i] !== "" && words[i] === words[i - 1]) {
      fail(`repeated word: ${words[i]}`);
    }
  }
}

function main(): void {
  validate(LINE);

  const outDir = process.env.MAKEFUN_OUTPUT_DIR;
  if (!outDir) fail("MAKEFUN_OUTPUT_DIR is not set");
  mkdirSync(outDir, { recursive: true });

  const entryPath = join(outDir, "entry.txt");
  writeFileSync(entryPath, LINE + "\n", "utf8");

  const readBack = readFileSync(entryPath, "utf8");
  if (readBack !== LINE + "\n") fail("entry.txt read-back mismatch");
  validate(readBack.trimEnd());

  process.stdout.write(LINE + "\n");
}

main();
