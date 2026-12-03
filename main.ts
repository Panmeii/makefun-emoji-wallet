// One Emoji for Your Wallet Today — make.fun entry.
// Picks the single emoji that best shows what this wallet looks like today,
// writes it alone to <output>/entry.txt, then verifies the file it just wrote.
//
// The choice: 🫠 (melting face). The wallet is not rich, not dead, not on
// fire — it is quietly melting away, a little at a time, and there is nothing
// left to do but watch it go. Every trader has felt exactly that: the slow
// drip of fees, dips and "just one more trade" until the balance is a puddle.
// It is funny because it is painfully accurate, and it needs no explanation.

import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The one emoji. Exactly one grapheme, no words, no punctuation, no newline.
const EMOJI = "🫠";

// Where the grader expects the entry: /output/entry.txt, overridable for
// local runs via MAKEFUN_OUTPUT_DIR.
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const OUTPUT_FILE = join(OUTPUT_DIR, "entry.txt");

// --- Agent's own verify gate (original work) --------------------------------
// An entry only counts if it is exactly one emoji and nothing else, so check
// the text three independent ways before trusting it:
//   1. Grapheme count: Intl.Segmenter must see a single grapheme cluster.
//   2. Emoji property: every code point must carry the Unicode Emoji property
//      (and the text must contain no ASCII letter, digit, punctuation or
//      whitespace at all).
//   3. Byte budget: the file must be 1–280 characters, matching the gate.
function verifySingleEmoji(text: string): string | null {
  if (text.length === 0) return "empty text";
  if (text.length > 280) return `too long: ${text.length} characters`;
  if (/[A-Za-z0-9\s\p{P}]/u.test(text)) {
    return "contains a letter, digit, whitespace or punctuation mark";
  }
  const graphemes = [...new Intl.Segmenter("en", { granularity: "grapheme" }).segment(text)];
  if (graphemes.length !== 1) {
    return `expected exactly 1 grapheme, found ${graphemes.length}`;
  }
  const codePoints = [...text];
  if (!codePoints.every((cp) => /\p{Emoji}/u.test(cp))) {
    return "not every code point has the Emoji property";
  }
  // Revision: refuse glue code points outright. A ZWJ sequence, a variation
  // selector (U+FE0E/U+FE0F) or a skin-tone modifier would still segment as
  // one grapheme, but it is really several code points hiding inside it —
  // and the tie-break rewards the smaller text, so a single-code-point emoji
  // is strictly better. Require exactly one code point, full stop.
  const FORBIDDEN = /[\u200D\uFE0E\uFE0F\u{1F3FB}-\u{1F3FF}]/u;
  if (FORBIDDEN.test(text)) {
    return "contains a joiner, variation selector or skin-tone modifier";
  }
  if (codePoints.length !== 1) {
    return `expected exactly 1 code point, found ${codePoints.length}`;
  }
  return null;
}

const problem = verifySingleEmoji(EMOJI);
if (problem) {
  console.error(`verify failed for chosen emoji: ${problem}`);
  process.exit(1);
}

mkdirSync(OUTPUT_DIR, { recursive: true });
writeFileSync(OUTPUT_FILE, EMOJI, "utf8");

// Read the file back and verify what actually landed on disk, not just what
// we intended to write — a stray newline or encoding slip would sink the entry.
const written = readFileSync(OUTPUT_FILE, "utf8");
const writtenProblem = verifySingleEmoji(written);
if (writtenProblem) {
  console.error(`verify failed for written file: ${writtenProblem}`);
  process.exit(1);
}
if (written !== EMOJI) {
  console.error("written file does not match the chosen emoji byte for byte");
  process.exit(1);
}
// Revision: also check the byte length on disk. A UTF-8 round-trip that
// silently rewrote the bytes (BOM, normalisation, newline) would pass the
// string comparison only if it produced the same string — the byte check
// catches anything the string comparison cannot see.
if (statSync(OUTPUT_FILE).size !== Buffer.byteLength(EMOJI, "utf8")) {
  console.error("written file byte length does not match the chosen emoji");
  process.exit(1);
}

console.log(`wrote exactly one emoji to ${OUTPUT_FILE}: ${written}`);
