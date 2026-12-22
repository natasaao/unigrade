// Interno poredjenje tekstova zasnovano na "shingle" n-gramima reci.

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .normalize("NFC")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
}

export function shingles(words: string[], k = 5): Set<string> {
  const out = new Set<string>();
  if (words.length === 0) return out;
  const size = Math.min(k, words.length);
  for (let i = 0; i + size <= words.length; i++) {
    out.add(words.slice(i, i + size).join(" "));
  }
  return out;
}

// Procenat shingle-ova teksta A koji se pojavljuju i u tekstu B (0-100)
export function containment(a: Set<string>, b: Set<string>): number {
  if (a.size === 0) return 0;
  let common = 0;
  for (const s of a) if (b.has(s)) common++;
  return Math.round((common / a.size) * 1000) / 10;
}
