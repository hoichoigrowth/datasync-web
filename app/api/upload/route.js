import { NextResponse } from 'next/server';
import { parseFileBuffer } from '../../../lib/parseFile';

export const runtime = 'nodejs';

// Increase body size limit for large files (Vercel serverless default is 4.5 MB)
export const config = { api: { bodyParser: false } };

export async function POST(request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file');

    if (!file || typeof file === 'string') {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const { rows, columns } = parseFileBuffer(buffer, file.name);

    return NextResponse.json({
      rows: rows.slice(0, 50),   // preview first 50
      totalRows: rows.length,
      columns,
    });
  } catch (err) {
    console.error('Upload error:', err);
    return NextResponse.json(
      { error: 'Failed to parse file: ' + err.message },
      { status: 500 }
    );
  }
}
