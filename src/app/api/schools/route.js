import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { ensureSeeded } from '@/lib/seed';

export async function GET() {
  ensureSeeded();
  const schools = db.prepare('SELECT * FROM schools').all();
  return NextResponse.json(schools);
}
