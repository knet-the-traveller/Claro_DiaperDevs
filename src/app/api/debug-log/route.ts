import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function POST(req: Request) {
  try {
    const data = await req.json();
    const logPath = path.join(process.cwd(), 'debug_events.log');
    const logLine = `[${new Date().toISOString()}] ${JSON.stringify(data)}\n`;
    fs.appendFileSync(logPath, logLine);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ ok: false, error: String(err) });
  }
}
