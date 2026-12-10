import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { ensureSeeded } from '@/lib/seed';

export async function PUT(request, { params }) {
  ensureSeeded();
  const { id } = await params;
  const body = await request.json();
  const {
    roll_no, first_name, last_name, gender, date_of_birth,
    guardian_name, guardian_contact, address, photo_url, face_descriptor
  } = body;

  const descriptorStr = face_descriptor
    ? (typeof face_descriptor === 'string' ? face_descriptor : JSON.stringify(face_descriptor))
    : null;

  try {
    const existing = db.prepare('SELECT * FROM students WHERE id = ?').get(id);
    if (!existing) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 });
    }

    db.prepare(`
      UPDATE students SET
        roll_no = COALESCE(?, roll_no),
        first_name = COALESCE(?, first_name),
        last_name = COALESCE(?, last_name),
        gender = COALESCE(?, gender),
        date_of_birth = COALESCE(?, date_of_birth),
        guardian_name = COALESCE(?, guardian_name),
        guardian_contact = COALESCE(?, guardian_contact),
        address = COALESCE(?, address),
        photo_url = COALESCE(?, photo_url),
        face_descriptor = COALESCE(?, face_descriptor),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      roll_no ?? null, first_name ?? null, last_name ?? null, gender ?? null, date_of_birth ?? null,
      guardian_name ?? null, guardian_contact ?? null, address ?? null, photo_url ?? null, descriptorStr ?? null,
      id
    );

    const updated = db.prepare('SELECT * FROM students WHERE id = ?').get(id);
    return NextResponse.json({ success: true, student: updated });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
