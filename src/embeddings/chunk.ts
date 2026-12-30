export function chunk(text: string, size = 1000, overlap = 150): string[] {
  const clean = text.replace(/\r\n/g, '\n').trim();
  const chunks: string[] = [];
  let start = 0;
  while (start < clean.length) {
    let end = Math.min(start + size, clean.length);
    if (end < clean.length) {
      // Prefer to cut at a paragraph, then a line, sentence or word.
      for (const separator of ['\n\n', '\n', '. ', ' ']) {
        const cut = clean.lastIndexOf(separator, end);
        if (cut > start + size / 2) {
          end = cut + 1;
          break;
        }
      }
    }
    chunks.push(clean.slice(start, end).trim());
    if (end === clean.length) break;
    start = end - overlap;
  }
  return chunks.filter(Boolean);
}