/** Turns Textract blocks into text, keeping page breaks and marking headings found by LAYOUT analysis. */
export function blocksToText(blocks: any[]): string {
  const headingLines = new Set<string>();
  for (const b of blocks) {
    if (b.BlockType !== 'LAYOUT_TITLE' && b.BlockType !== 'LAYOUT_SECTION_HEADER') continue;
    for (const rel of b.Relationships ?? []) if (rel.Type === 'CHILD') for (const i of rel.Ids) headingLines.add(i);
  }
  const out: string[] = [];
  let page = 0;
  for (const b of blocks) {
    if (b.BlockType !== 'LINE') continue;
    if (b.Page !== page) { page = b.Page; out.push(`\n[Page ${page}]`); }
    out.push(headingLines.has(b.Id) ? `## ${b.Text}` : b.Text);
  }
  return out.join('\n').trim();
}

export function chunk(text: string, size = 30_000): string[] {
  const chunks: string[] = [];
  let current = '';
  for (const line of text.split('\n')) {
    if (current && current.length + line.length > size) { chunks.push(current); current = ''; }
    current += line + '\n';
  }
  if (current.trim()) chunks.push(current);
  return chunks;
}
