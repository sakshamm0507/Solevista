/* A minimal RFC 4180 reader. No dependency, because a spreadsheet export is a
   solved problem and pulling in a parser for it is not worth the install. */

export type Row = Record<string, string>;

export function parseCsv(text: string): Row[] {
  const rows: string[][] = [];
  let field = '';
  let record: string[] = [];
  let quoted = false;

  const body = text.replace(/^﻿/, ''); // Excel writes a BOM

  for (let i = 0; i < body.length; i++) {
    const ch = body[i];

    if (quoted) {
      if (ch === '"') {
        if (body[i + 1] === '"') { field += '"'; i++; }
        else quoted = false;
      } else field += ch;
      continue;
    }

    if (ch === '"') { quoted = true; continue; }
    if (ch === ',') { record.push(field); field = ''; continue; }
    if (ch === '\r') continue;
    if (ch === '\n') { record.push(field); rows.push(record); record = []; field = ''; continue; }
    field += ch;
  }
  if (field.length || record.length) { record.push(field); rows.push(record); }

  const cleaned = rows.filter((r) => r.some((c) => c.trim() !== ''));
  if (!cleaned.length) return [];

  const header = cleaned[0].map((h) => h.trim().toLowerCase().replace(/\s+/g, '_'));
  return cleaned.slice(1)
    // '#' in the first column marks a comment row, so guidance can live in the file
    .filter((r) => !r[0].trim().startsWith('#'))
    .map((r) => {
      const row: Row = {};
      header.forEach((key, idx) => { row[key] = (r[idx] ?? '').trim(); });
      return row;
    });
}
