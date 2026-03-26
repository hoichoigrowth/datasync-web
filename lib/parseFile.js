/**
 * Server-side file parser.
 * 1. Reads CSV / XLSX from a Buffer
 * 2. Auto-detects the header row (looks for "Email" column)
 *    - If row 0 has "Email" → use row 0 as headers, data starts at row 1
 *    - If row 1 has "Email" → skip row 0 (junk), use row 1, data starts at row 2
 *    - Searches up to the first 5 rows
 * 3. Converts Phone column to whole-number strings (0 decimals)
 */
import * as XLSX from 'xlsx';

// Known header names we expect to find (case-insensitive check)
const EXPECTED_HEADERS = ['email', 'phone'];

function findHeaderRow(rawRows) {
  const limit = Math.min(rawRows.length, 5);
  for (let i = 0; i < limit; i++) {
    const cells = (rawRows[i] || []).map((c) => String(c ?? '').trim().toLowerCase());
    // If this row contains "email" it's the header row
    if (cells.some((c) => EXPECTED_HEADERS.includes(c))) {
      return i;
    }
  }
  // Fallback: if row 1 exists and has more non-empty cells than row 0, use row 1
  // Otherwise just use row 0
  return 0;
}

export function parseFileBuffer(buffer, fileName) {
  const ext = (fileName || '').split('.').pop().toLowerCase();

  let rawRows; // array of arrays
  const wb = XLSX.read(buffer, { type: 'buffer', raw: ext === 'csv' });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  rawRows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

  if (!rawRows || rawRows.length < 1) {
    return { rows: [], columns: [] };
  }

  // Auto-detect which row is the header
  const headerIdx = findHeaderRow(rawRows);

  // Map headers — preserve original casing but trim whitespace
  const headers = rawRows[headerIdx].map((h) => String(h ?? '').trim());
  const dataRows = rawRows.slice(headerIdx + 1);

  const rows = [];
  for (const row of dataRows) {
    // Skip completely empty rows
    const hasData = row.some(
      (cell) => cell != null && String(cell).trim() !== ''
    );
    if (!hasData) continue;

    const obj = {};
    for (let i = 0; i < headers.length; i++) {
      obj[headers[i]] = row[i] ?? '';
    }

    // Convert Phone to integer string (handles scientific notation like 9.19E+11)
    if (obj.Phone != null) {
      const raw = String(obj.Phone).trim();
      if (raw !== '') {
        const num = Number(raw);
        if (!isNaN(num) && isFinite(num)) {
          obj.Phone = String(Math.round(num));
        }
      }
    }

    rows.push(obj);
  }

  return { rows, columns: headers.filter((h) => h !== '') };
}
