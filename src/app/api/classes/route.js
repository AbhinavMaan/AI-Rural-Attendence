import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { ensureSeeded } from '@/lib/seed';

export async function GET() {
  ensureSeeded();
  const classes = db.prepare(`
    SELECT c.*, COUNT(s.id) as enrolled_count
    FROM classes c
    LEFT JOIN students s ON s.class_id = c.id AND s.is_active = 1
    GROUP BY c.id
    ORDER BY c.name, c.section
  `).all();
  return NextResponse.json(classes);
}
