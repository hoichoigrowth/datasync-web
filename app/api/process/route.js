import { NextResponse } from 'next/server';
import { parseFileBuffer } from '../../../lib/parseFile';
import { processData } from '../../../lib/processData';

export const runtime = 'nodejs';

export async function POST(request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file');
    const marketsStr = formData.get('markets') || 'INR,BDT,USD';
    const lowercaseStr = formData.get('lowercaseEmails') || 'true';

    if (!file || typeof file === 'string') {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const { rows } = parseFileBuffer(buffer, file.name);

    const markets = marketsStr
      .split(',')
      .map((m) => m.trim())
      .filter(Boolean);
    const lowercaseEmails = lowercaseStr.toLowerCase() === 'true';

    const result = processData(rows, markets, { lowercaseEmails });

    return NextResponse.json(result);
  } catch (err) {
    console.error('Process error:', err);
    return NextResponse.json(
      { error: 'Processing failed: ' + err.message },
      { status: 500 }
    );
  }
}
